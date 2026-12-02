import { useEffect, useState } from 'react';
import type { TabProps } from '../SiteView';
import { api, ApiError } from '../api';
import { Btn, Card, Field, Text } from '../ui';
import type { Stats } from '../types';

export default function ApiTab({ site, bundle, reload, notify }: TabProps) {
  const [name, setName] = useState('');
  const [fresh, setFresh] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .stats(site.id)
      .then(setStats)
      .catch(() => setStats(null));
  }, [site.id]);

  async function create() {
    setBusy(true);
    try {
      const res = await api.createKey(site.id, name.trim() || 'Plugin key');
      setFresh(res.key);
      setName('');
      await reload();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Could not create a key', true);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    try {
      await api.deleteKey(site.id, id);
      await reload();
      notify('Key revoked');
    } catch {
      notify('Could not revoke', true);
    }
  }

  const curl = `curl -s ${location.origin}/v1/chat \\
  -H 'content-type: application/json' \\
  -H 'authorization: Bearer ${fresh || 'sm_xxxxxxxxxxxx'}' \\
  -d '{"messages":[{"role":"user","content":"Do you ship to Canada?"}]}'`;

  const daily = stats?.daily ?? [];
  const peak = Math.max(1, ...daily.map((d) => d.chats));

  return (
    <>
      <Card title="Usage" hint="last 7 days, per visitor per day">
        <div className="row wrap" style={{ gap: 18, marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 650 }}>{stats?.totalAnswers ?? 0}</div>
            <div className="help">answers generated</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 650 }}>{daily.reduce((a, d) => a + d.chats, 0)}</div>
            <div className="help">questions this week</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 650 }}>{bundle.docs.length}</div>
            <div className="help">indexed documents</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 70 }}>
          {daily.length === 0 ? (
            <div className="help">No traffic recorded yet.</div>
          ) : (
            daily.map((d) => (
              <div key={d.day} style={{ flex: 1, textAlign: 'center' }}>
                <div
                  title={`${d.chats} questions`}
                  style={{
                    height: Math.max(3, (d.chats / peak) * 58),
                    background: 'var(--accent)',
                    borderRadius: 4,
                    opacity: 0.85,
                  }}
                />
                <div className="help" style={{ fontSize: 10 }}>
                  {d.day.slice(5)}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card
        title="API keys"
        hint="for plugins, bots and your own scripts"
        actions={
          <div className="row">
            <div style={{ width: 150 }}>
              <Text value={name} onChange={setName} placeholder="Key name" />
            </div>
            <Btn size="sm" kind="primary" onClick={create} disabled={busy}>
              Create
            </Btn>
          </div>
        }
      >
        {fresh ? (
          <div className="card" style={{ boxShadow: 'none', marginBottom: 12, borderColor: 'var(--accent)' }}>
            <div className="card-body grid" style={{ gap: 6 }}>
              <strong style={{ fontSize: 13 }}>Copy it now - it is not shown again</strong>
              <pre className="code">{fresh}</pre>
            </div>
          </div>
        ) : null}

        {bundle.keys.length === 0 ? (
          <div className="empty">No keys yet. The widget does not need one - keys are only for server-side calls.</div>
        ) : (
          <div className="list">
            {bundle.keys.map((k) => (
              <div className="list-item" key={k.id}>
                <div style={{ flex: 1 }}>
                  <div className="t">{k.name}</div>
                  <div className="m">
                    {k.prefix}… · {k.last_used ? `last used ${new Date(k.last_used).toLocaleString()}` : 'never used'}
                  </div>
                </div>
                <Btn size="sm" kind="danger" onClick={() => remove(k.id)}>
                  Revoke
                </Btn>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Call it from anywhere" hint="POST /v1/chat, OpenAI-shaped JSON in, plain JSON out">
        <pre className="code">{curl}</pre>
        <div className="help" style={{ marginTop: 8 }}>
          Response: <code>{'{ "reply": "…", "sources": [...], "handoff": false }'}</code>. Keys are rate-limited per visitor per
          day, same as the widget.
        </div>
      </Card>

      <Card title="For plugin authors">
        <div className="grid" style={{ gap: 6 }}>
          <div className="help">
            The widget exposes a small runtime: <code>SiteMascot.open()</code>, <code>SiteMascot.close()</code>,{' '}
            <code>SiteMascot.ask(text)</code>, <code>SiteMascot.reset()</code>, <code>SiteMascot.config()</code>.
          </div>
          <div className="help">
            Events: <code>Site-Mascot:open</code>, <code>Site-Mascot:close</code>, <code>Site-Mascot:message</code>,{' '}
            <code>Site-Mascot:reply</code>, <code>Site-Mascot:error</code> on <code>window</code>.
          </div>
        </div>
      </Card>
    </>
  );
}