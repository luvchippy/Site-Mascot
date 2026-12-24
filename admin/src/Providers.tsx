import { useEffect, useState } from 'react';
import { api, ApiError } from './api';
import type { Provider, ProviderCap, ProviderKind } from './types';
import { Btn, Card, Check, Field, Select, Slider, Text } from './ui';
import { useI18n } from './i18n';

/**
 * Well-known endpoints, one click away.
 *
 * 常见端点，一键预填。
 *
 * A first-time user should not have to know a base URL, a model id and a wire
 * format before their mascot can say a word. A preset fills all three in; the
 * key still has to come from that platform's own console, and the form links
 * straight to it.
 *
 * 第一次用的人不该在自家客服娘开口之前先背下 base URL、模型 id 和协议。
 * 预设把这三样都填好；Key 仍然要去那家平台自己拿，表单里直接给链接。
 */
interface Preset {
  label: string;
  name: string;
  kind: ProviderKind;
  baseUrl: string;
  model: string;
  caps: ProviderCap[];
  keyUrl: string;
  note: string;
  /** A local runtime needs no key; the key field is optional then. */
  /** 本地运行时不需要 Key，这种情况下 Key 字段是可选的。 */
  allowEmptyKey?: boolean;
  /** Custom header carrying the API key, e.g. "api-key" for Dots. / 携带 API Key 的自定义请求头。 */
  authHeader?: string;
}

const PRESETS: Preset[] = [
  {
    label: 'Cloudflare Workers AI',
    name: 'Cloudflare Workers AI',
    kind: 'workers-ai',
    baseUrl: '',
    model: '@cf/zai-org/glm-4.7-flash',
    caps: ['text'],
    keyUrl: 'https://developers.cloudflare.com/workers-ai/models/',
    note: 'built-in, free daily allowance, no key needed',
  },
  {
    label: 'Zhipu GLM-4-Flash',
    name: 'Zhipu GLM-4-Flash',
    kind: 'openai',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4-flash',
    caps: ['text'],
    keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    note: 'has a free tier',
  },
  {
    label: 'DeepSeek',
    name: 'DeepSeek',
    kind: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    caps: ['text'],
    keyUrl: 'https://platform.deepseek.com/api_keys',
    note: 'cheap, strong Chinese',
  },
  {
    label: 'OpenAI',
    name: 'OpenAI',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    caps: ['text'],
    keyUrl: 'https://platform.openai.com/api-keys',
    note: 'widest compatibility',
  },
  {
    label: 'Anthropic Claude',
    name: 'Anthropic Claude',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-5-haiku-latest',
    caps: ['text', 'image'],
    keyUrl: 'https://console.anthropic.com/settings/keys',
    note: 'messages endpoint',
  },
  {
    label: 'Groq',
    name: 'Groq',
    kind: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    caps: ['text'],
    keyUrl: 'https://console.groq.com/keys',
    note: 'fast and free-tier',
  },
  {
    label: 'Dots (dots3-note-prev)',
    name: 'Dots',
    kind: 'openai',
    baseUrl: 'https://note3-prev-api.askdiandian.com/v1',
    model: 'dots3-note-prev',
    caps: ['text', 'image'],
    keyUrl: 'https://dots.ai/platform',
    note: 'OpenAI-compatible · api-key header',
    authHeader: 'api-key',
  },
  {
    label: 'Ollama (local)',
    name: 'Ollama (local)',
    kind: 'openai',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
    caps: ['text'],
    keyUrl: 'https://ollama.com/download',
    note: 'no key, runs on your machine',
    allowEmptyKey: true,
  },
];

/**
 * Wire format -> how to describe it, and what an example base URL looks like.
 * Adding another dialect here plus a branch in src/providers.ts is the whole job.
 *
 * 协议 -> 展示文案与示例 base URL。新增一种协议只要在这里加一条、
 * 再在 src/providers.ts 加一个分支。
 */
const KIND_META: Record<ProviderKind, { label: string; path: string; baseHint: string; modelHint: string }> = {
  openai: {
    label: 'chat/completions compatible',
    path: '/chat/completions',
    baseHint: 'https://api.deepseek.com/v1',
    modelHint: 'glm-4-flash · deepseek-chat · llama-3.3-70b-versatile',
  },
  anthropic: {
    label: 'Anthropic messages',
    path: '/messages',
    baseHint: 'https://api.anthropic.com/v1',
    modelHint: 'claude-3-5-haiku-latest',
  },
  responses: {
    label: 'OpenAI responses',
    path: '/responses',
    baseHint: 'https://api.openai.com/v1',
    modelHint: 'gpt-4.1-mini',
  },
  'workers-ai': {
    label: 'Cloudflare Workers AI',
    path: 'binding',
    baseHint: '',
    modelHint: '@cf/zai-org/glm-4.7-flash',
  },
};

const CAPS: { key: ProviderCap; label: string; help: string }[] = [
  { key: 'text', label: 'Text', help: 'always on - a provider that cannot write is useless here' },
  { key: 'image', label: 'Image input', help: 'the model accepts screenshots or pictures' },
];

interface FormState {
  name: string;
  kind: ProviderKind;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  /** Off by default: many reasoning models reject a temperature parameter. / 默认关闭：很多推理模型不接受温度参数。 */
  temperatureEnabled: boolean;
  maxTokens: number;
  caps: ProviderCap[];
  /** Custom chat path, '' = wire-format default. / 自定义对话路径，空=按协议默认。 */
  routePath: string;
  /** Path used by "Fetch models", '' = automatic (/v1/models or /models when base ends with /v1). / 「获取模型」的路径。 */
  modelsPath: string;
  /** Custom header carrying the API key ('' = Authorization: Bearer / x-api-key). / 携带 API Key 的自定义请求头。 */
  authHeader: string;
  /** Key page of the chosen preset; '' for a custom endpoint. / 预设对应的 Key 页面。 */
  keyUrl: string;
}

const BLANK: FormState = {
  name: '',
  kind: 'openai',
  // A custom endpoint starts empty on purpose: prefilling one vendor's URL and
  // model id made everyone else's endpoint look "wrong" even after editing.
  // 自定义端点刻意留空：以前预填某家的 URL 和模型 ID，导致别人家的端点怎么看都不对。
  baseUrl: '',
  apiKey: '',
  model: '',
  temperature: 0.3,
  temperatureEnabled: false,
  maxTokens: 512,
  caps: ['text'],
  routePath: '',
  modelsPath: '',
  authHeader: '',
  keyUrl: '',
};

export default function Providers(props: { notify: (m: string, err?: boolean) => void; onOpenMascots: () => void }) {
  const [list, setList] = useState<Provider[] | null>(null);
  const { t } = useI18n();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<FormState>({ ...BLANK });
  const [busy, setBusy] = useState(false);
  // Per-provider test result line, keyed by provider id: "testing…", then either
  // "ok · <latency> · <sample>" or "failed · <reason>".
  // 每个提供商的测试结果行，按 id 存在一个 map 里：先是 "testing…"，
  // 成功后显示「耗时 + 一小段样例」，失败则显示原因。
  const [tested, setTested] = useState<Record<string, string>>({});
  // Advanced settings are folded away by default: a first-time user only needs
  // name, URL, key and model.
  // 高级设置默认折叠：第一次用的人只需要名称、地址、Key 和模型。
  const [advanced, setAdvanced] = useState(false);
  // Models returned by "Fetch models", and the URL that answered.
  // 「获取模型」返回的模型列表，以及实际请求的地址。
  const [models, setModels] = useState<string[]>([]);
  const [modelsUrl, setModelsUrl] = useState('');
  const [fetchingModels, setFetchingModels] = useState(false);

  // Whether the Worker has an AI binding, so the Workers AI form can show the
  // real state instead of a warning that is always on.
  // 当前 Worker 是否有 AI 绑定：Workers AI 表单据此显示真实状态，而不是永远亮着警告。
  const [aiBinding, setAiBinding] = useState<boolean | null>(null);

  async function load() {
    try {
      const res = await api.providers();
      setList(res.providers);
    } catch {
      props.notify(t('Could not load providers'), true);
    }
  }

  useEffect(() => {
    void load();
    api
      .me()
      .then((me) => setAiBinding(me.ai))
      .catch(() => setAiBinding(null));
  }, []);

  function resetModels() {
    setModels([]);
    setModelsUrl('');
  }

  function startNew() {
    setForm({ ...BLANK });
    resetModels();
    setEditing('new');
  }

  function startPreset(preset: Preset) {
    setForm({
      ...BLANK,
      name: preset.name,
      kind: preset.kind,
      baseUrl: preset.baseUrl,
      model: preset.model,
      caps: preset.caps,
      authHeader: preset.authHeader || '',
      keyUrl: preset.keyUrl,
    });
    resetModels();
    setEditing('new');
  }

  function startEdit(p: Provider) {
    setForm({
      name: p.name,
      kind: p.kind,
      baseUrl: p.base_url,
      apiKey: '',
      model: p.model,
      temperature: p.temperature,
      temperatureEnabled: !!p.temperature_enabled,
      maxTokens: p.max_tokens,
      caps: p.caps && p.caps.length ? p.caps : ['text'],
      routePath: p.route_path || '',
      modelsPath: p.models_path || '',
      authHeader: p.auth_header || '',
      keyUrl: '',
    });
    resetModels();
    setEditing(p.id);
  }

  /**
   * Ask the endpoint for its model list. Uses the form values for a new
   * provider, or the saved provider (and its stored key) when editing.
   *
   * 向端点询问模型列表：新建时用表单里的值，编辑时用已保存的提供商（含库里的 Key）。
   */
  async function discoverModels() {
    // Workers AI has no URL to query; the Worker returns its built-in catalogue.
    // Workers AI 没有可请求的 URL，Worker 直接返回内置模型清单。
    if (form.kind !== 'workers-ai' && !/^https?:\/\//i.test(form.baseUrl.trim())) {
      props.notify(t('Enter a Base URL first, e.g. https://api.deepseek.com/v1'), true);
      return;
    }
    setFetchingModels(true);
    resetModels();
    try {
      const res = await api.discoverModels({
        id: editing && editing !== 'new' ? editing : undefined,
        baseUrl: form.baseUrl.trim(),
        apiKey: form.apiKey.trim(),
        modelsPath: form.modelsPath.trim(),
        kind: form.kind,
        authHeader: form.authHeader.trim(),
      });
      setModels(res.models);
      setModelsUrl(res.url);
      if (!res.models.length) props.notify(t('The endpoint returned no models.'), true);
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Could not fetch the model list.'), true);
    } finally {
      setFetchingModels(false);
    }
  }

  function toggleCap(cap: ProviderCap) {
    // "text" is not optional: everything in this app is text in, text out.
    // 「text」不可取消：这个应用本身就是文本进、文本出。
    if (cap === 'text') return;
    setForm((f) => ({
      ...f,
      caps: f.caps.includes(cap) ? f.caps.filter((c) => c !== cap) : [...f.caps, cap],
    }));
  }

  async function save() {
    if (!form.name.trim()) return;
    setBusy(true);
    try {
      const payload = {
        name: form.name,
        kind: form.kind,
        baseUrl: form.baseUrl,
        apiKey: form.apiKey,
        model: form.model,
        temperature: form.temperature,
        temperatureEnabled: form.temperatureEnabled,
        maxTokens: form.maxTokens,
        caps: form.caps,
        routePath: form.routePath,
        modelsPath: form.modelsPath,
        authHeader: form.authHeader,
      };
      if (editing === 'new') {
        await api.createProvider(payload);
      } else if (editing) {
        await api.updateProvider(editing, payload);
      }
      setEditing(null);
      await load();
      props.notify(t('Provider saved'));
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Save failed'), true);
    } finally {
      setBusy(false);
    }
  }

  async function test(id: string) {
    setTested((prev) => ({ ...prev, [id]: t('testing…') }));
    try {
      const res = await api.testProvider(id);
      setTested((prev) => ({
        ...prev,
        [id]: res.ok ? `${t('ok')} · ${res.ms}ms · ${String(res.sample || '').slice(0, 40)}` : `${t('failed')} · ${res.error}`,
      }));
    } catch (err) {
      setTested((prev) => ({ ...prev, [id]: err instanceof ApiError ? err.message : t('failed') }));
    }
  }

  async function remove(p: Provider) {
    const warn = p.in_use ? `\n\n${t('mascots use it and will fall back to their inline settings')}` : '';
    if (!confirm(`${t('Delete provider?')} “${p.name}”${warn}`)) return;
    try {
      await api.deleteProvider(p.id);
      await load();
      props.notify(t('Provider deleted'));
    } catch {
      props.notify(t('Could not delete'), true);
    }
  }

  const meta = KIND_META[form.kind];
  const isBinding = form.kind === 'workers-ai';
  // A local runtime (Ollama, LM Studio) can be keyless, so the field says so.
  // 本地运行时（Ollama、LM Studio）可以不带 Key，字段说明会据此变化。
  const localEndpoint = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(
    (form.baseUrl || '').trim(),
  );

  // The effective chat path shown under Base URL: custom route wins, otherwise
  // the wire format default. / Base URL 下显示的最终路径：自定义路由优先，否则按协议默认。
  const effectivePath = form.routePath.trim()
    ? `/${form.routePath.trim().replace(/^\/+/, '')}`
    : meta.path;

  const formCard = (
    <Card title={editing === 'new' ? t('New provider') : t('Edit provider')} hint={t('one key can serve many mascots')}>
      <div className="grid two">
        <Field label={t('Name')}>
          <Text value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="" />
        </Field>
        <Field label={t('Kind')} help={isBinding ? t('no URL, no key - the binding is enough') : t('what the endpoint speaks')}>
          <Select
            value={form.kind}
            onChange={(v) => setForm({ ...form, kind: v as ProviderKind })}
            options={(Object.keys(KIND_META) as ProviderKind[]).map((kind) => ({
              value: kind,
              label: KIND_META[kind].label,
            }))}
          />
        </Field>

        {!isBinding ? (
          <>
            <Field
              label={t('Base URL')}
              help={`${t('requests go to')} ${form.baseUrl.replace(/\/+$/, '') || meta.baseHint}${effectivePath.startsWith('/') ? effectivePath : ''}`}
            >
              {/* No placeholder: a grey example inside the box looks like a
                * prefilled value and users tried to edit it. The hint under the
                * field already shows the exact request path.
                * 不加 placeholder：框里的灰色示例会被当成已填好的值，反而让人去改它。
                * 字段下方的提示已经把最终请求路径写清楚了。 */}
              <Text value={form.baseUrl} onChange={(v) => setForm({ ...form, baseUrl: v })} placeholder="" />
            </Field>
            <Field
              label={t('API key')}
              help={
                localEndpoint
                  ? t('Optional for a local runtime - Ollama and LM Studio need no key.')
                  : editing === 'new'
                    ? t('Stored in your D1 database.')
                    : t('Leave empty to keep the current key.')
              }
            >
              <Text type="password" value={form.apiKey} onChange={(v) => setForm({ ...form, apiKey: v })} />
            </Field>
          </>
        ) : aiBinding === false ? (
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <span className="pill warn">
              {t('Needs')} <code>"ai": {'{ "binding": "AI" }'}</code>{' '}
              {t('in wrangler.jsonc - uncomment it and redeploy.')}
            </span>
          </div>
        ) : aiBinding === true ? (
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <span className="pill ok">{t('Workers AI binding is active')}</span>
          </div>
        ) : null}

        <Field label={t('Model id')} help={meta.modelHint} wide>
          <div className="row" style={{ gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text value={form.model} onChange={(v) => setForm({ ...form, model: v })} placeholder="" />
            </div>
            <Btn size="sm" onClick={discoverModels} disabled={fetchingModels}>
              {fetchingModels ? t('Fetching…') : t('Fetch models')}
            </Btn>
          </div>
        </Field>

        {models.length ? (
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>
              {t('Models from the endpoint')} <span className="help">({models.length})</span>
            </label>
            <div className="model-picks">
              {models.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={'model-pick' + (form.model === m ? ' on' : '')}
                  onClick={() => setForm({ ...form, model: m })}
                  title={m}
                >
                  {m}
                </button>
              ))}
            </div>
            {modelsUrl ? (
              <div className="help">
                {t('Fetched from')} <span className="mono">{modelsUrl}</span>
              </div>
            ) : null}
          </div>
        ) : null}

        <div style={{ gridColumn: '1 / -1' }} className="adv-toggle">
          <Btn size="sm" onClick={() => setAdvanced((v) => !v)}>
            {advanced ? t('Hide advanced settings') : t('Advanced settings')}
          </Btn>
          <span className="help">
            {t('Temperature, max tokens, model capabilities, routing, auth header and model list path.')}
          </span>
        </div>

        {advanced ? (
          <>
            <Field
              label={t('Temperature')}
              help={t('Off by default - many reasoning models reject the temperature parameter.')}
              wide
            >
              <div className="row wrap" style={{ gap: 12 }}>
                <Check
                  checked={form.temperatureEnabled}
                  onChange={(v) => setForm({ ...form, temperatureEnabled: v })}
                  label={t('Send temperature')}
                />
                {form.temperatureEnabled ? (
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <Slider
                      value={form.temperature}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={(v) => setForm({ ...form, temperature: v })}
                    />
                  </div>
                ) : null}
              </div>
            </Field>
            <Field label={t('Max answer tokens')} wide>
              <Slider
                value={form.maxTokens}
                min={128}
                max={1200}
                step={32}
                onChange={(v) => setForm({ ...form, maxTokens: v })}
              />
            </Field>

            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>{t('What can this model handle?')}</label>
              <div className="caps">
                {CAPS.map((cap) => (
                  <Check
                    key={cap.key}
                    checked={form.caps.includes(cap.key)}
                    onChange={() => toggleCap(cap.key)}
                    label={cap.label}
                    help={cap.help}
                  />
                ))}
              </div>
            </div>

            {!isBinding ? (
              <>
                <Field
                  label={t('Route path')}
                  help={t('Optional. Appended to the Base URL instead of the default path, e.g. /chat/completions or /v1/chat/completions.')}
                >
                  <Text
                    value={form.routePath}
                    onChange={(v) => setForm({ ...form, routePath: v })}
                    placeholder={meta.path}
                  />
                </Field>
                <Field
                  label={t('Model list path')}
                  help={t('Optional. Used by Fetch models. Empty = /v1/models, or /models when the Base URL already ends in /v1 or /v4 (Zhipu: /v4/models).')}
                >
                  <Text
                    value={form.modelsPath}
                    onChange={(v) => setForm({ ...form, modelsPath: v })}
                    placeholder="/v1/models"
                  />
                </Field>
                <Field
                  label={t('Auth header')}
                  help={t('Optional. Header that carries the API key. Empty = Authorization: Bearer (x-api-key for Anthropic). Dots uses api-key.')}
                >
                  <Text
                    value={form.authHeader}
                    onChange={(v) => setForm({ ...form, authHeader: v })}
                    placeholder=""
                  />
                </Field>
              </>
            ) : null}
          </>
        ) : null}

        {form.keyUrl ? (
          <div style={{ gridColumn: '1 / -1' }} className="help">
            {isBinding ? t('Browse the Workers AI models here:') : t('Get a key here:')}{' '}
            <a href={form.keyUrl} target="_blank" rel="noreferrer">
              {form.keyUrl.replace(/^https?:\/\//, '')} ↗
            </a>
          </div>
        ) : null}

        <div style={{ gridColumn: '1 / -1' }} className="row">
          <Btn kind="primary" onClick={save} disabled={busy || !form.name.trim()}>
            {busy ? t('Saving…') : t('Save provider')}
          </Btn>
          <Btn kind="ghost" onClick={() => setEditing(null)}>
            {t('Cancel')}
          </Btn>
        </div>
      </div>
    </Card>
  );

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{t('AI providers')}</h1>
          <div className="sub">
            {t('Where the words come from. Assign one per mascot - or share one key across several.')}
          </div>
        </div>
      </div>

      <div className="grid split split-340">
        <div className="stack">
          {list === null ? (
            <div className="empty">{t('Loading…')}</div>
          ) : list.length === 0 ? (
            <div className="card empty">
              <div style={{ display: 'grid', gap: 8, maxWidth: '62ch', margin: '0 auto', textAlign: 'left' }}>
                <strong>{t('No AI key connected yet')}</strong>
                <span>
                  {t(
                    'Your mascot needs one model to talk. Pick a provider on the right: the base URL and model are filled in for you, you only paste the key.',
                  )}
                </span>
                <span className="help">
                  {t('No card needed to start - Zhipu GLM-4-Flash and Groq both have free tiers.')}
                </span>
              </div>
            </div>
          ) : (
            list.map((p) => (
              <article key={p.id} className="card mascot-card">
                <div className="mascot-top">
                  <div className="mascot-avatar">🧠</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="mascot-name">{p.name}</div>
                    <div className="mascot-sub mono">{p.model}</div>
                  </div>
                  <div className="right row" style={{ gap: 6 }}>
                    <span className="pill">{KIND_META[p.kind]?.label ?? p.kind}</span>
                    {(p.caps ?? ['text']).includes('image') ? <span className="pill">🖼</span> : null}
                    {p.in_use ? <span className="pill ok">{p.in_use} mascot{p.in_use > 1 ? 's' : ''}</span> : null}
                  </div>
                </div>

                <dl className="kv">
                  <dt>{t('Base')}</dt>
                  <dd className="mono">{p.base_url || t('binding, no URL')}</dd>
                  <dt>{t('Key')}</dt>
                  <dd className="mono">{p.api_key || '(none)'}</dd>
                  {p.auth_header ? (
                    <>
                      <dt>{t('Auth header')}</dt>
                      <dd className="mono">{p.auth_header}</dd>
                    </>
                  ) : null}
                  <dt>{t('Params')}</dt>
                  <dd className="mono">
                    {p.temperature_enabled ? `temp ${p.temperature}` : t('temp off')} · max {p.max_tokens}
                  </dd>
                </dl>

                {tested[p.id] ? (
                  <div className="snippet">
                    <span>{tested[p.id]}</span>
                  </div>
                ) : null}

                <div className="row wrap" style={{ gap: 8 }}>
                  <Btn size="sm" kind="primary" onClick={() => test(p.id)}>
                    {t('Test')}
                  </Btn>
                  <Btn size="sm" onClick={() => startEdit(p)}>
                    {t('Edit')}
                  </Btn>
                  <Btn size="sm" onClick={props.onOpenMascots}>
                    {t('Assign to a mascot')}
                  </Btn>
                  <Btn size="sm" kind="danger" onClick={() => remove(p)}>
                    {t('Delete')}
                  </Btn>
                </div>
              </article>
            ))
          )}
        </div>

        <div className="stack">
          {editing ? (
            formCard
          ) : (
            <Card title={t('Add a provider')} hint={t('start here')}>
              <div className="grid" style={{ gap: 10 }}>
                <p className="help" style={{ margin: 0 }}>
                  {t('Pick a provider, paste the key it gives you, save. Two fields - the URL and model id are filled in.')}
                </p>
                <div className="preset-list">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      className="preset"
                      onClick={() => startPreset(preset)}
                      title={preset.keyUrl}
                    >
                      <span className="preset-name">{preset.label}</span>
                      <span className="preset-note">{t(preset.note)}</span>
                      <span className="preset-go">→</span>
                    </button>
                  ))}
                </div>
                <Btn kind="ghost" className="hug" onClick={startNew}>
                  ＋ {t('Other / custom endpoint')}
                </Btn>
                <div className="help">
                  {t('Workers AI: pick it and use a')} <code>@cf/…</code>{' '}
                  {t('model id - the free binding is enabled by default and needs no key.')}
                </div>
                <div className="help">
                  {t('Where do I get a key?')} {t('Open the provider preset above - each one links to its key page in the form.')}
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
