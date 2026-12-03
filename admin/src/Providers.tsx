import { useEffect, useState } from 'react';
import { api, ApiError } from './api';
import type { Provider } from './types';
import { Btn, Card, Field, Select, Slider, Text } from './ui';
import { useI18n } from './i18n';

/**
 * Well-known OpenAI-compatible endpoints.
 *
 * 常见 OpenAI 兼容端点。
 *
 * A first-time user should not have to know a base URL and an exact model id
 * before their mascot can say a word. One click on a preset fills both in; the
 * key still has to come from that provider's own console, and each preset links
 * straight there.
 *
 * 第一次用的人不该在自家客服娘开口之前先背下 base URL 和模型 id。点一下就填好，
 * Key 仍然要去那家平台自己拿，每个预设都直接链到对应的 Key 页面。
 */
const PRESETS: { label: string; name: string; baseUrl: string; model: string; keyUrl: string; note: string }[] = [
  {
    label: 'Zhipu GLM-4-Flash',
    name: 'Zhipu GLM-4-Flash',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4-flash',
    keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    note: 'has a free tier',
  },
  {
    label: 'DeepSeek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    note: 'cheap, strong Chinese',
  },
  {
    label: 'OpenAI',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    keyUrl: 'https://platform.openai.com/api-keys',
    note: 'widest compatibility',
  },
  {
    label: 'Groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    keyUrl: 'https://console.groq.com/keys',
    note: 'fast and free-tier',
  },
  {
    label: 'Ollama (local)',
    name: 'Ollama (local)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
    keyUrl: 'https://ollama.com/download',
    note: 'no key, runs on your machine',
  },
];

const BLANK = {
  name: '',
  kind: 'openai' as 'openai' | 'workers-ai',
  baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
  apiKey: '',
  model: 'glm-4-flash',
  temperature: 0.3,
  maxTokens: 512,
};

export default function Providers(props: {
  notify: (m: string, err?: boolean) => void;
  onOpenMascots: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const [list, setList] = useState<Provider[] | null>(null);
  const { t } = useI18n();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState({ ...BLANK });
  const [busy, setBusy] = useState(false);
  // Per-provider test result line, keyed by provider id: "testing…", then either
  // "ok · <latency> · <sample>" or "failed · <reason>".
  // 每个提供商的测试结果行，按 id 存在一个 map 里：先是 "testing…"，
  // 成功后显示「耗时 + 一小段样例」，失败则显示原因。
  const [tested, setTested] = useState<Record<string, string>>({});

  async function load() {
    try {
      const res = await api.providers();
      setList(res.providers);
    } catch {
      props.notify('Could not load providers', true);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function startNew() {
    setForm({ ...BLANK });
    setEditing('new');
  }

  function startPreset(preset: (typeof PRESETS)[number]) {
    setForm({
      ...BLANK,
      name: preset.name,
      kind: 'openai',
      baseUrl: preset.baseUrl,
      model: preset.model,
    });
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
      maxTokens: p.max_tokens,
    });
    setEditing(p.id);
  }

  async function save() {
    if (!form.name.trim()) return;
    setBusy(true);
    try {
      if (editing === 'new') {
        await api.createProvider(form);
      } else if (editing) {
        await api.updateProvider(editing, form);
      }
      setEditing(null);
      await load();
      props.notify('Provider saved');
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : 'Save failed', true);
    } finally {
      setBusy(false);
    }
  }

  async function test(id: string) {
    setTested((t) => ({ ...t, [id]: 'testing…' }));
    try {
      const res = await api.testProvider(id);
      setTested((t) => ({
        ...t,
        [id]: res.ok ? `ok · ${res.ms}ms · ${String(res.sample || '').slice(0, 40)}` : `failed · ${res.error}`,
      }));
    } catch (err) {
      setTested((t) => ({ ...t, [id]: err instanceof ApiError ? err.message : 'failed' }));
    }
  }

  async function remove(p: Provider) {
    const warn = p.in_use ? `\n\n${p.in_use} mascot(s) use it and will fall back to their inline model settings.` : '';
    if (!confirm(`Delete provider “${p.name}”?${warn}`)) return;
    try {
      await api.deleteProvider(p.id);
      await load();
      props.notify('Provider deleted');
    } catch {
      props.notify('Could not delete', true);
    }
  }

  const formCard = (
    <Card title={editing === 'new' ? t('New provider') : t('Edit provider')} hint={t('one key can serve many mascots')}>
      <div className="grid two">
        <Field label={t('Name')}>
          <Text value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Zhipu GLM-4-Flash" />
        </Field>
        <Field label={t('Kind')}>
          <Select
            value={form.kind}
            onChange={(v) => setForm({ ...form, kind: v })}
            options={[
              { value: 'openai', label: t('OpenAI-compatible endpoint') },
              { value: 'workers-ai', label: t('Cloudflare Workers AI binding') },
            ]}
          />
        </Field>

        {form.kind === 'openai' ? (
          <>
            <Field label={t('Base URL')} help={t('Zhipu: https://open.bigmodel.cn/api/paas/v4 · DeepSeek: https://api.deepseek.com/v1')}>
              <Text value={form.baseUrl} onChange={(v) => setForm({ ...form, baseUrl: v })} />
            </Field>
            <Field label={t('API key')} help={editing === 'new' ? t('Stored in your D1 database.') : t('Leave empty to keep the current key.')}>
              <Text type="password" value={form.apiKey} onChange={(v) => setForm({ ...form, apiKey: v })} />
            </Field>
          </>
        ) : (
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <span className="pill warn">
              Needs `"ai": {'{ "binding": "AI" }'}` in wrangler.jsonc - uncomment it and redeploy.
            </span>
          </div>
        )}

        <Field label={t('Model id')} help={t('e.g. glm-4-flash, deepseek-chat, @cf/qwen/qwen2.5-7b-instruct')}>
          <Text value={form.model} onChange={(v) => setForm({ ...form, model: v })} />
        </Field>
        <Field label={t('Temperature')}>
          <Slider value={form.temperature} min={0} max={1} step={0.05} onChange={(v) => setForm({ ...form, temperature: v })} />
        </Field>
        <Field label={t('Max answer tokens')}>
          <Slider value={form.maxTokens} min={128} max={1200} step={32} onChange={(v) => setForm({ ...form, maxTokens: v })} />
        </Field>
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
        <div className="spacer" />
        <button className="theme-toggle" onClick={props.onToggleTheme} title={t('Toggle light / dark')}>
          {props.theme === 'dark' ? `☀️ ${t('Light')}` : `🌙 ${t('Dark')}`}
        </button>
      </div>

      <div className="grid split split-340">
        <div className="stack">
          {list === null ? (
            <div className="empty">Loading…</div>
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
                    <span className="pill">{p.kind === 'workers-ai' ? 'Workers AI' : 'OpenAI-compatible'}</span>
                    {p.in_use ? <span className="pill ok">{p.in_use} mascot{p.in_use > 1 ? 's' : ''}</span> : null}
                  </div>
                </div>

                <dl className="kv">
                  <dt>{t('Base')}</dt>
                  <dd className="mono">{p.base_url || t('binding, no URL')}</dd>
                  <dt>{t('Key')}</dt>
                  <dd className="mono">{p.api_key || '(none)'}</dd>
                  <dt>{t('Params')}</dt>
                  <dd className="mono">
                    temp {p.temperature} · max {p.max_tokens}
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
                    <button key={preset.label} type="button" className="preset" onClick={() => startPreset(preset)} title={preset.keyUrl}>
                      <span className="preset-name">{preset.label}</span>
                      <span className="preset-note">{t(preset.note)}</span>
                      <span className="preset-go">→</span>
                    </button>
                  ))}
                </div>
                <Btn kind="ghost" onClick={startNew}>
                  {t('Other / custom endpoint')}
                </Btn>
                <div className="help">
                  {t('Workers AI: pick it and use a')} <code>@cf/…</code>{' '}
                  {t('model id - the binding is free and needs no key. Enable it in wrangler.jsonc first.')}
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