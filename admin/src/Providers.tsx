import { useEffect, useState } from 'react';
import { api, ApiError } from './api';
import type { Provider } from './types';
import { Btn, Card, Field, Select, Slider, Text } from './ui';
import { useI18n } from './i18n';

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
    <Card title={editing === 'new' ? 'New provider' : 'Edit provider'} hint="one key can serve many mascots">
      <div className="grid two">
        <Field label="Name">
          <Text value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Zhipu GLM-4-Flash" />
        </Field>
        <Field label="Kind">
          <Select
            value={form.kind}
            onChange={(v) => setForm({ ...form, kind: v })}
            options={[
              { value: 'openai', label: 'OpenAI-compatible endpoint' },
              { value: 'workers-ai', label: 'Cloudflare Workers AI binding' },
            ]}
          />
        </Field>

        {form.kind === 'openai' ? (
          <>
            <Field label="Base URL" help="Zhipu: https://open.bigmodel.cn/api/paas/v4 · DeepSeek: https://api.deepseek.com/v1">
              <Text value={form.baseUrl} onChange={(v) => setForm({ ...form, baseUrl: v })} />
            </Field>
            <Field label="API key" help={editing === 'new' ? 'Stored in your D1 database.' : 'Leave empty to keep the current key.'}>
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

        <Field label="Model id" help="e.g. glm-4-flash, deepseek-chat, @cf/qwen/qwen2.5-7b-instruct">
          <Text value={form.model} onChange={(v) => setForm({ ...form, model: v })} />
        </Field>
        <Field label="Temperature">
          <Slider value={form.temperature} min={0} max={1} step={0.05} onChange={(v) => setForm({ ...form, temperature: v })} />
        </Field>
        <Field label="Max answer tokens">
          <Slider value={form.maxTokens} min={128} max={1200} step={32} onChange={(v) => setForm({ ...form, maxTokens: v })} />
        </Field>
        <div style={{ gridColumn: '1 / -1' }} className="row">
          <Btn kind="primary" onClick={save} disabled={busy || !form.name.trim()}>
            {busy ? 'Saving…' : 'Save provider'}
          </Btn>
          <Btn kind="ghost" onClick={() => setEditing(null)}>
            Cancel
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
        <button className="theme-toggle" onClick={props.onToggleTheme} title="Toggle light / dark">
          {props.theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) 360px', alignItems: 'start' }}>
        <div className="stack">
          {list === null ? (
            <div className="empty">Loading…</div>
          ) : list.length === 0 ? (
            <div className="card empty">
              {t(
                'No providers yet. Add one on the right - Workers AI needs no key at all, Zhipu’s glm-4-flash is free with a key.',
              )}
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
                    Test
                  </Btn>
                  <Btn size="sm" onClick={() => startEdit(p)}>
                    Edit
                  </Btn>
                  <Btn size="sm" onClick={props.onOpenMascots}>
                    Assign to a mascot
                  </Btn>
                  <Btn size="sm" kind="danger" onClick={() => remove(p)}>
                    Delete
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
            <Card title="Add a provider" hint="start here">
              <div className="grid" style={{ gap: 10 }}>
                <Btn kind="primary" onClick={startNew}>
                  New provider
                </Btn>
                <div className="help">
                  Workers AI: pick it and use a <code>@cf/…</code> model id - the binding is free and needs no key.
                </div>
                <div className="help">
                  OpenAI-compatible: any base URL that speaks <code>/chat/completions</code> - Zhipu, DeepSeek, Groq,
                  OpenRouter, Ollama.
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}