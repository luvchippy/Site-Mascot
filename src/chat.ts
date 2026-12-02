import type { Env, SiteConfig } from './env';
import type { SiteRow } from './db';
import { getProvider, listFaqs, saveMessage } from './db';
import { buildSystem, normalizeTurns, type ChatTurn } from './prompt';
import { packContext, search } from './retrieval';
import { complete, ProviderError } from './providers';
import { mergeConfig } from './env';
import { newId } from './id';

export interface AnswerResult {
  reply: string;
  model: string;
  sources: { title: string; score: number }[];
  handoff: boolean;
  provider: string;
}

/**
 * Which model answers this mascot. A mascot can point at a shared provider row
 * (one key, many mascots) or keep its own inline model block.
 */
export async function resolveModel(env: Env, site: SiteRow, cfg: SiteConfig): Promise<SiteConfig['model']> {
  if (site.provider_id) {
    const p = await getProvider(env, site.provider_id);
    if (p) {
      return {
        provider: p.kind === 'workers-ai' ? 'workers-ai' : 'openai',
        baseUrl: p.base_url,
        apiKey: p.api_key,
        model: p.model,
        temperature: p.temperature,
        maxTokens: p.max_tokens,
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
  const system = buildSystem(cfg, site.name, packContext(hits), faqs);
  const out = await complete(env, { ...cfg, model }, system, turns.slice(-8));

  const docIds = [...new Set(hits.map((h) => h.docId))].slice(0, 3);
  let sources: { title: string; score: number }[] = [];
  if (docIds.length) {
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

  return {
    reply: out.text,
    model: out.model,
    provider: model.provider,
    sources: cfg.panel.sources ? sources : [],
    handoff,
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