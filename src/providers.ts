import type { Env, SiteConfig } from './env';
import type { ChatTurn } from './prompt';

export interface Completion {
  text: string;
  model: string;
  /** Provider-reported token counts when the wire format includes them. / 协议返回了 token 用量时填入。 */
  usage?: { prompt: number; completion: number; total: number };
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
  // Temperature is opt-in: a number of reasoning models reject it with a 400.
  // 温度是可选开关：不少推理模型会直接 400 拒绝 temperature 参数。
  const temperatureEnabled = cfg.model.temperatureEnabled === true;
  const temperature = Math.min(Math.max(cfg.model.temperature ?? 0.3, 0), 1.5);
  const routePath = (cfg.model.routePath || '').trim();
  /**
   * Build a request path: a custom route wins; otherwise the wire format default.
   * 拼接请求路径：自定义路由优先，否则用协议默认路径。
   */
  const path = (fallback: string) => (routePath ? routePath.replace(/^\/+/, '') : fallback);

  // A visitor can attach one picture. Only a provider that declares the image
  // capability may receive it: guessing is how you get a 400 from a text-only
  // model halfway through a conversation.
  // 访客可以带一张图。只有声明了 image 能力的提供商才会收到它——靠猜的下场
  // 就是对话进行到一半被纯文本模型 400。
  const attached = turns.find((turn) => turn.image)?.image;
  if (attached && !(cfg.model.caps ?? ['text']).includes('image')) {
    throw new ProviderError(
      'This mascot cannot look at pictures: its model is not declared image-capable. Use a vision model in AI providers, or send text only.',
      400,
    );
  }

  if (cfg.model.provider === 'demo' || env.SITEMASCOT_MOCK === '1') {
    const material = system.split('SOURCE MATERIAL')[1]?.replace(/"""/g, '') ?? '';
    const excerpt = material.replace(/\s+/g, ' ').trim().slice(0, 260);
    const demoTurnsText = turns.map((t) => t.content).join(' ');
    const promptGuess = Math.max(1, Math.round((system.length + demoTurnsText.length) / 4));
    const completionGuess = Math.max(1, Math.round((excerpt.length + 40) / 4));
    return {
      model: 'demo',
      text: excerpt
        ? `(demo answer) Here is what the indexed pages say: ${excerpt}`
        : '(demo answer) Nothing is indexed for this site yet.',
      usage: { prompt: promptGuess, completion: completionGuess, total: promptGuess + completionGuess },
    };
  }

  if (cfg.model.provider === 'workers-ai') {
    if (attached) {
      throw new ProviderError(
        'The Workers AI binding is text-only in this app. Pick an HTTP vision model (OpenAI, Claude, Gemini-compatible) to accept pictures.',
        400,
      );
    }
    if (!env.AI) throw new ProviderError('Workers AI binding is missing. Add `"ai": { "binding": "AI" }` to wrangler.jsonc or switch the model provider to OpenAI-compatible.', 500);
    try {
      const res = (await env.AI.run(model as never, {
        messages: [{ role: 'system', content: system }, ...turns],
        max_tokens: maxTokens,
        ...(temperatureEnabled ? { temperature } : {}),
      })) as {
        // Older text-generation models return a single `response` string; newer
        // ones return OpenAI-shaped `choices[0].message.content`. Accept both.
        // 旧的文本生成模型返回单个 `response`；新模型返回 OpenAI 形状的
        // `choices[0].message.content`。两种都认。
        response?: string;
        choices?: { message?: { content?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
      };
      const text = ((res?.response ?? res?.choices?.[0]?.message?.content) ?? '').trim();
      if (!text) throw new ProviderError('The model returned an empty answer.');
      const usage = res?.usage
        ? {
            prompt: res.usage.prompt_tokens ?? 0,
            completion: res.usage.completion_tokens ?? 0,
            total: res.usage.total_tokens ?? 0,
          }
        : undefined;
      return { text, model, usage };
    } catch (err) {
      throw new ProviderError(`Workers AI call failed: ${(err as Error).message}`);
    }
  }

  // The three HTTP dialects share the error handling below. / 三种 HTTP 协议共用下面的错误处理。
  //
  // A key is mandatory unless the endpoint is a local runtime: Ollama, LM Studio
  // and vLLM all accept any string (or nothing) and people run them on a laptop
  // at http://localhost:11434/v1 - asking them for a key that cannot exist would
  // make the "no card needed" promise a lie.
  //
  // 除非是本地运行时，否则必须填 Key：Ollama、LM Studio、vLLM 都接受任意字符串
  // （甚至不填），而且很多人就在本机 http://localhost:11434/v1 上跑——非要他们填一个
  // 根本不存在的 Key，「不用绑卡」这句承诺就成了空话。
  const base = (cfg.model.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const isLocalEndpoint = /\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(base);
  if (!cfg.model.apiKey && !isLocalEndpoint) {
    throw new ProviderError('No API key saved for this model provider.', 400);
  }
  // Local runtimes are also the only place a blank key is legal for Anthropic /
  // Responses shapes. / 只有本地运行时才允许 Anthropic / Responses 协议用空 Key。
  const apiKey = cfg.model.apiKey || 'local'

  if (cfg.model.provider === 'anthropic') {
    return await callAnthropic(base, apiKey, model, system, turns, temperature, maxTokens, temperatureEnabled, path('/messages'));
  }
  if (cfg.model.provider === 'responses') {
    return await callResponses(base, apiKey, model, system, turns, temperature, maxTokens, temperatureEnabled, path('/responses'));
  }

  let res: Response;
  try {
    res = await fetch(`${base}/${path('/chat/completions')}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: openAiMessages(system, turns),
        ...(temperatureEnabled ? { temperature } : {}),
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

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };
  const text = (data?.choices?.[0]?.message?.content ?? '').trim();
  if (!text) throw new ProviderError('The model returned an empty answer.');
  const usage = data?.usage
    ? {
        prompt: data.usage.prompt_tokens ?? 0,
        completion: data.usage.completion_tokens ?? 0,
        total: data.usage.total_tokens ?? 0,
      }
    : undefined;
  return { text, model, usage };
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
  temperatureEnabled: boolean,
  path: string,
): Promise<Completion> {
  let res: Response;
  try {
    res = await fetch(`${base}/${path}`, {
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
        messages: anthropicMessages(turns),
        ...(temperatureEnabled ? { temperature } : {}),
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
  const data = (await res.json()) as {
    content?: { type?: string; text?: string }[];
    usage?: { input_tokens?: number; output_tokens?: number };
  };
  const text = (data?.content ?? [])
    .filter((block) => block?.type === 'text')
    .map((block) => block.text ?? '')
    .join('')
    .trim();
  if (!text) throw new ProviderError('The model returned an empty answer.');
  const usage = data?.usage
    ? {
        prompt: data.usage.input_tokens ?? 0,
        completion: data.usage.output_tokens ?? 0,
        total: (data.usage.input_tokens ?? 0) + (data.usage.output_tokens ?? 0),
      }
    : undefined;
  return { text, model, usage };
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
  temperatureEnabled: boolean,
  path: string,
): Promise<Completion> {
  let res: Response;
  try {
    res = await fetch(`${base}/${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        instructions: system,
        input: responsesInput(turns),
        ...(temperatureEnabled ? { temperature } : {}),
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
    usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number };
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
  const usage = data?.usage
    ? {
        prompt: data.usage.input_tokens ?? 0,
        completion: data.usage.output_tokens ?? 0,
        total: data.usage.total_tokens ?? (data.usage.input_tokens ?? 0) + (data.usage.output_tokens ?? 0),
      }
    : undefined;
  return { text: trimmed, model, usage };
}

/**
 * Message shapes for the three HTTP dialects.
 *
 * 三种 HTTP 协议的报文形状。
 *
 * Text-only turns stay exactly as before (a plain string), so a provider that
 * does not understand content arrays never sees one. Only a turn that actually
 * carries a picture switches to the array form.
 *
 * 纯文本轮次保持原样（就是字符串），不认识 content 数组的服务商永远收不到数组；
 * 只有真的带了图片的那一轮才切到数组形式。
 */
function openAiMessages(system: string, turns: ChatTurn[]) {
  return [
    { role: 'system', content: system },
    ...turns.map((turn) =>
      turn.image
        ? {
            role: turn.role,
            content: [
              { type: 'text', text: turn.content },
              { type: 'image_url', image_url: { url: `data:${turn.image.mime};base64,${turn.image.data}` } },
            ],
          }
        : { role: turn.role, content: turn.content },
    ),
  ];
}

function anthropicMessages(turns: ChatTurn[]) {
  return turns.map((turn) =>
    turn.image
      ? {
          role: turn.role,
          content: [
            { type: 'image', source: { type: 'base64', media_type: turn.image.mime, data: turn.image.data } },
            { type: 'text', text: turn.content },
          ],
        }
      : { role: turn.role, content: turn.content },
  );
}

function responsesInput(turns: ChatTurn[]) {
  return turns.map((turn) =>
    turn.image
      ? {
          role: turn.role,
          content: [
            { type: 'input_text', text: turn.content },
            { type: 'input_image', image_url: `data:${turn.image.mime};base64,${turn.image.data}` },
          ],
        }
      : { role: turn.role, content: turn.content },
  );
}
