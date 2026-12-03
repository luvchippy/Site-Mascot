import type { Env, SiteConfig } from './env';
import type { ChatTurn } from './prompt';

export interface Completion {
  text: string;
  model: string;
}

export class ProviderError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

/**
 * One function, three back ends:
 *  - workers-ai : binding provided by wrangler.jsonc (free daily quota)
 *  - openai     : any OpenAI-compatible endpoint (Zhipu, DeepSeek, Groq, Ollama…)
 *  - demo       : offline stand-in for `SITEMASCOT_MOCK=1`, used by the smoke test
 *
 * 一个函数，三种后端：
 *  - workers-ai ：走 wrangler.jsonc 里的 binding，有免费日额度
 *  - openai     ：任何 OpenAI 兼容端点（智谱、DeepSeek、Groq、Ollama…）
 *  - demo       ：`SITEMASCOT_MOCK=1` 时的离线替身，冒烟测试用它
 */
export async function complete(
  env: Env,
  cfg: SiteConfig,
  system: string,
  turns: ChatTurn[],
): Promise<Completion> {
  const model = cfg.model.model;
  // Clamp what the operator typed: a typo in a number field must not become a 5000-token call.
  // 把运营者填的数字夹到安全区间：打错一位也不至于变成 5000 token 的请求。
  const maxTokens = Math.min(Math.max(cfg.model.maxTokens || 512, 64), 2048);
  const temperature = Math.min(Math.max(cfg.model.temperature ?? 0.3, 0), 1.5);

  if (cfg.model.provider === 'demo' || env.SITEMASCOT_MOCK === '1') {
    const material = system.split('SOURCE MATERIAL')[1]?.replace(/"""/g, '') ?? '';
    const excerpt = material.replace(/\s+/g, ' ').trim().slice(0, 260);
    return {
      model: 'demo',
      text: excerpt
        ? `(demo answer) Here is what the indexed pages say: ${excerpt}`
        : '(demo answer) Nothing is indexed for this site yet.',
    };
  }

  if (cfg.model.provider === 'workers-ai') {
    if (!env.AI) throw new ProviderError('Workers AI binding is missing. Add `"ai": { "binding": "AI" }` to wrangler.jsonc or switch the model provider to OpenAI-compatible.', 500);
    try {
      const res = (await env.AI.run(model as never, {
        messages: [{ role: 'system', content: system }, ...turns],
        max_tokens: maxTokens,
        temperature,
      })) as { response?: string };
      const text = (res?.response ?? '').trim();
      if (!text) throw new ProviderError('The model returned an empty answer.');
      return { text, model };
    } catch (err) {
      throw new ProviderError(`Workers AI call failed: ${(err as Error).message}`);
    }
  }

  // OpenAI-compatible / OpenAI 兼容端点
  const base = (cfg.model.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  if (!cfg.model.apiKey) throw new ProviderError('No API key saved for this model provider.', 400);

  let res: Response;
  try {
    res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${cfg.model.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: system }, ...turns],
        temperature,
        max_tokens: maxTokens,
        stream: false,
      }),
    });
  } catch (err) {
    throw new ProviderError(`Could not reach ${base}: ${(err as Error).message}`);
  }

  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    throw new ProviderError(`Provider returned ${res.status}: ${body}`, res.status === 401 ? 401 : 502);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = (data?.choices?.[0]?.message?.content ?? '').trim();
  if (!text) throw new ProviderError('The model returned an empty answer.');
  return { text, model };
}