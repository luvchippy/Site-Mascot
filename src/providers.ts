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
 * One function, four wire formats plus the offline stand-in:
 *  - workers-ai : binding provided by wrangler.jsonc (free daily quota)
 *  - openai     : POST {base}/chat/completions  - Zhipu, DeepSeek, Groq, Ollama…
 *  - anthropic  : POST {base}/messages          - Claude and Claude-compatible
 *  - responses  : POST {base}/responses         - OpenAI Responses API
 *  - demo       : offline stand-in for `SITEMASCOT_MOCK=1`, used by the smoke test
 *
 * 一个函数、四种线上协议，外加一个离线替身：
 *  - workers-ai ：走 wrangler.jsonc 里的 binding，有免费日额度
 *  - openai     ：POST {base}/chat/completions —— 智谱、DeepSeek、Groq、Ollama……
 *  - anthropic  ：POST {base}/messages —— Claude 及兼容实现
 *  - responses  ：POST {base}/responses —— OpenAI Responses API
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

  // The three HTTP dialects share the error handling below. / 三种 HTTP 协议共用下面的错误处理。
  if (!cfg.model.apiKey) throw new ProviderError('No API key saved for this model provider.', 400);
  const base = (cfg.model.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');

  if (cfg.model.provider === 'anthropic') {
    return await callAnthropic(base, cfg.model.apiKey, model, system, turns, temperature, maxTokens);
  }
  if (cfg.model.provider === 'responses') {
    return await callResponses(base, cfg.model.apiKey, model, system, turns, temperature, maxTokens);
  }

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

/**
 * Anthropic Messages API. Same conversation, different envelope: the system
 * prompt is a top-level `system` field and the answer arrives as an array of
 * content blocks instead of `choices[0].message.content`.
 *
 * Anthropic Messages 协议。同一个对话，信封不同：system 提示是顶层字段，
 * 答案是一组 content 块，而不是 `choices[0].message.content`。
 */
async function callAnthropic(
  base: string,
  apiKey: string,
  model: string,
  system: string,
  turns: ChatTurn[],
  temperature: number,
  maxTokens: number,
): Promise<Completion> {
  let res: Response;
  try {
    res = await fetch(`${base}/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        // Anthropic ignores `authorization`; x-api-key is the documented one.
        // Anthropic 不认 authorization，文档要求 x-api-key。
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        system,
        messages: turns.map((turn) => ({ role: turn.role, content: turn.content })),
        temperature,
        max_tokens: maxTokens,
      }),
    });
  } catch (err) {
    throw new ProviderError(`Could not reach ${base}: ${(err as Error).message}`);
  }
  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    throw new ProviderError(`Provider returned ${res.status}: ${body}`, res.status === 401 ? 401 : 502);
  }
  const data = (await res.json()) as { content?: { type?: string; text?: string }[] };
  const text = (data?.content ?? [])
    .filter((block) => block?.type === 'text')
    .map((block) => block.text ?? '')
    .join('')
    .trim();
  if (!text) throw new ProviderError('The model returned an empty answer.');
  return { text, model };
}

/**
 * OpenAI Responses API. `instructions` replaces the system message and the text
 * comes back as `output_text` (or, on raw JSON, as the text parts of `output`).
 *
 * OpenAI Responses 协议：用 `instructions` 代替 system 消息，文本在
 * `output_text` 里（原始 JSON 里是 `output` 各段的 text）。
 */
async function callResponses(
  base: string,
  apiKey: string,
  model: string,
  system: string,
  turns: ChatTurn[],
  temperature: number,
  maxTokens: number,
): Promise<Completion> {
  let res: Response;
  try {
    res = await fetch(`${base}/responses`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        instructions: system,
        input: turns.map((turn) => ({ role: turn.role, content: turn.content })),
        temperature,
        max_output_tokens: maxTokens,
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
  const data = (await res.json()) as {
    output_text?: string;
    output?: { content?: { type?: string; text?: string }[] }[];
  };
  const text =
    (data?.output_text ??
      (data?.output ?? [])
        .flatMap((item) => item?.content ?? [])
        .filter((part) => part?.type === 'output_text' || part?.type === 'text' || !part?.type)
        .map((part) => part?.text ?? '')
        .join('')) ||
    '';
  const trimmed = text.trim();
  if (!trimmed) throw new ProviderError('The model returned an empty answer.');
  return { text: trimmed, model };
}
