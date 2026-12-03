import { useEffect, useState } from 'react';
import type { TabProps } from '../SiteView';
import { api, ApiError } from '../api';
import type { Provider } from '../types';
import { Area, Btn, Card, Select } from '../ui';

export default function ProviderTab({ site, reload, notify }: TabProps) {
  const [list, setList] = useState<Provider[] | null>(null);
  const [selected, setSelected] = useState(site.provider_id || '');
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState('What can you help me with?');
  const [log, setLog] = useState<{ role: 'user' | 'bot'; text: string }[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .providers()
      .then((r) => setList(r.providers))
      .catch(() => setList([]));
  }, []);

  const current = list?.find((p) => p.id === selected) || null;
  // Only the assignment itself is dirty here; the provider's own fields are
  // edited on the "AI providers" page.
  // 这里只管「分配关系」脏没脏；提供商自身的字段要去「AI 提供商」页改。
  const dirty = selected !== (site.provider_id || '');

  async function save() {
    setSaving(true);
    try {
      await api.saveSite(site.id, { providerId: selected });
      await reload();
      notify(selected ? 'Provider assigned' : 'Fell back to the inline model settings');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Save failed', true);
    } finally {
      setSaving(false);
    }
  }

  async function run() {
    if (!q.trim()) return;
    setBusy(true);
    setLog((p) => [...p, { role: 'user', text: q }]);
    try {
      const res = await api.test(site.id, [{ role: 'user', content: q }]);
      setLog((p) => [...p, { role: 'bot', text: res.reply || res.error || '(empty)' }]);
    } catch (err) {
      setLog((p) => [...p, { role: 'bot', text: err instanceof ApiError ? err.message : 'Test failed' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card title="Which brain answers" hint="shared across mascots, assigned per mascot">
        <div className="grid" style={{ gap: 12 }}>
          <Select
            value={selected}
            onChange={setSelected}
            options={[
              { value: '', label: '— none (use this mascot’s inline model block) —' },
              ...(list ?? []).map((p) => ({ value: p.id, label: `${p.name} · ${p.model}` })),
            ]}
          />

          {current ? (
            <dl className="kv" style={{ marginTop: 4 }}>
              <dt>Kind</dt>
              <dd>{current.kind === 'workers-ai' ? 'Workers AI binding' : 'OpenAI-compatible'}</dd>
              <dt>Model</dt>
              <dd className="mono">{current.model}</dd>
              <dt>Base</dt>
              <dd className="mono">{current.base_url || '(binding)'}</dd>
              <dt>Params</dt>
              <dd className="mono">
                temp {current.temperature} · max {current.max_tokens} tokens
              </dd>
            </dl>
          ) : (
            <div className="help">
              No shared provider selected. This mascot falls back to its own model fields, which you can still edit in
              the config JSON. Providers are managed on the <b>AI providers</b> page.
            </div>
          )}

          <div className="row">
            <Btn kind="primary" onClick={save} disabled={saving || !dirty}>
              {saving ? 'Saving…' : 'Assign provider'}
            </Btn>
            <a className="btn" href="#/providers">
              Manage providers
            </a>
          </div>
        </div>
      </Card>

      <Card title="Test bench" hint="runs against the knowledge you indexed">
        <div className="chatbox">
          <div className="chatlog">
            {log.length === 0 ? (
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                Ask something a visitor would ask. Uses whatever is saved for this mascot.
              </div>
            ) : (
              log.map((m, i) => (
                <div key={i} className={'msg ' + (m.role === 'user' ? 'user' : 'bot')}>
                  {m.text}
                </div>
              ))
            )}
          </div>
          <Area rows={2} value={q} onChange={setQ} placeholder="Do you ship to Canada?" />
          <div className="row">
            <Btn kind="primary" onClick={run} disabled={busy}>
              {busy ? 'Thinking…' : 'Ask the mascot'}
            </Btn>
            <Btn kind="ghost" onClick={() => setLog([])}>
              Clear
            </Btn>
          </div>
        </div>
      </Card>
    </>
  );
}