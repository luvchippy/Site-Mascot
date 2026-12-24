import type { Env, SiteConfig } from './env';
import type { SiteRow } from './db';
import { getProvider, listFaqs, saveMessage } from './db';
import { buildSystem, normalizeTurns, type ChatTurn } from './prompt';
import { packContext, search } from './retrieval';
import { complete, ProviderError } from './providers';
import { mergeConfig } from './env';
import { newId } from './id';
import { recordModelUsage, recordQuestion } from './insights';

export interface AnswerResult {
  reply: string;
  model: string;
  sources: { title: string; score: number }[];
  handoff: boolean;
  provider: string;
  /** Token counts reported by the provider (or estimated for the demo model). / 提供方回报的 token 数。 */
  usage?: { prompt: number; completion: number; total: number };
}

/**
 * Which model answers this mascot. A mascot can point at a shared provider row
 * (one key, many mascots) or keep its own inline model block.
 *
 * 这个客服娘用哪个模型回答。她既可以指向一条共享的 provider 记录（一个 key 服务多位），
 * 也可以只用自己内联的模型配置。
 */
export async function resolveModel(env: Env, site: SiteRow, cfg: SiteConfig): Promise<SiteConfig['model']> {
  if (site.provider_id) {
    const p = await getProvider(env, site.provider_id);
    if (p) {
      return {
        // Pass the dialect straight through: providers.ts knows how to speak
        // chat/completions, messages and responses.
        // 原样传协议类型：providers.ts 认识 chat/completions、messages、responses 三种。
        provider:
          p.kind === 'workers-ai'
            ? 'workers-ai'
            : p.kind === 'anthropic' || p.kind === 'responses'
              ? p.kind
              : 'openai',
        baseUrl: p.base_url,
        apiKey: p.api_key,
        model: p.model,
        temperature: p.temperature,
        temperatureEnabled: !!p.temperature_enabled,
        maxTokens: p.max_tokens,
        routePath: p.route_path || '',
        modelsPath: p.models_path || '',
        authHeader: p.auth_header || '',
        // Capabilities travel with the resolved model so providers.ts can refuse
        // an image before the vendor does.
        // 能力跟着解析出的模型走，providers.ts 就能在厂商之前先拒绝图片。
        caps: (p.caps || 'text').split(',').map((s) => s.trim()),
      };
    }
  }
  return cfg.model;
}

export async function answer(
  env: Env,
  site: SiteRow,
  cfg: SiteConfig,
  turns: ChatTurn[],
  session: string,
): Promise<AnswerResult> {
  const lastUser = [...turns].reverse().find((t) => t.role === 'user')?.content ?? '';
  const hits = lastUser ? await search(env, site.id, lastUser, 6) : [];
  const faqs = await listFaqs(env, site.id);

  const model = await resolveModel(env, site, cfg);
  const system = buildSystem(cfg, site.name, packContext(hits), faqs, lastUser);

  // Model calls are metered from 0.3 on: every call (success or failure) writes
  // one model_usage row so the console can show spend per model/provider/site.
  // 0.3 起每次模型调用都记账（成功或失败各一行 model_usage），控制台可按模型、
  // 提供商、站点看用量。
  const providerId = site.provider_id || '';
  const started = Date.now();
  let out;
  try {
    out = await complete(env, { ...cfg, model }, system, turns.slice(-8));
  } catch (err) {
    await recordModelUsage(env, {
      siteId: site.id,
      providerId,
      providerKind: model.provider,
      model: model.model || '',
      ok: false,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      ms: Date.now() - started,
    }).catch(() => {});
    throw err;
  }
  const ms = Date.now() - started;
  const usage = out.usage ?? { prompt: 0, completion: 0, total: 0 };
  await recordModelUsage(env, {
    siteId: site.id,
    providerId,
    providerKind: model.provider,
    model: out.model || model.model || '',
    ok: true,
    promptTokens: usage.prompt,
    completionTokens: usage.completion,
    totalTokens: usage.total,
    ms,
  }).catch(() => {});

  const docIds = [...new Set(hits.map((h) => h.docId))].slice(0, 3);
  let sources: { title: string; score: number }[] = [];
  if (docIds.length) {
    // One batched lookup for the titles, so the UI can show "answered from" chips.
    // 一次性把这几个文档的标题查回来，前端好显示「答案来源」标签。
    const marks = docIds.map(() => '?').join(',');
    const rows = await env.DB.prepare(`SELECT id, title FROM docs WHERE id IN (${marks})`)
      .bind(...docIds)
      .all<{ id: string; title: string }>();
    const titleById = new Map((rows.results ?? []).map((r) => [r.id, r.title]));
    sources = hits
      .map((h) => ({ title: titleById.get(h.docId) ?? '', score: Math.round(h.score * 100) / 100 }))
      .filter((s) => s.title)
      .slice(0, 3);
  }

  // Cheap heuristic for "hand this to a human": either the visitor asks for one
  // (or mentions money/refunds/legal), or retrieval found nothing at all.
  // 转人工的粗略判据：访客点名要真人（或提到钱、退款、法务），
  // 或者检索一条都没命中。宁可多转，也别硬编。
  const handoff =
    /human|person|agent|真人|人工|客服|投诉|退款|refund|lawyer|律师/i.test(lastUser) || hits.length === 0;

  await saveMessage(env, {
    id: newId('m'),
    siteId: site.id,
    session,
    role: 'assistant',
    body: out.text,
    sources: JSON.stringify(sources),
  });

  // Questions that missed the knowledge base or need a human are the ones the
  // operator actually cares about: fold them into the "questions" feed.
  // 没命中知识库或需要转人工的问题才是运营者真正关心的：折进「问题」列表。
  if (lastUser && (handoff || hits.length === 0)) {
    await recordQuestion(env, {
      siteId: site.id,
      session,
      text: lastUser,
      answer: out.text,
      source: hits.length === 0 ? 'fallback' : 'handoff',
      hits: hits.length,
      handoff,
    }).catch(() => {});
  }

  return {
    reply: out.text,
    model: out.model,
    provider: model.provider,
    sources: cfg.panel.sources ? sources : [],
    handoff,
    usage,
  };
}

export function configOf(site: SiteRow): SiteConfig {
  try {
    return mergeConfig(JSON.parse(site.config || '{}'));
  } catch {
    return mergeConfig({});
  }
}

export { ProviderError };
