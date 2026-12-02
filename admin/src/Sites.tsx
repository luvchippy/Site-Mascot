import { useEffect, useState } from 'react';
import { api } from './api';
import type { Site } from './types';
import { Btn, Card, Field, Text } from './ui';

export default function Sites(props: { onOpen: (id: string) => void; notify: (m: string, err?: boolean) => void }) {
  const [sites, setSites] = useState<Omit<Site, 'config'>[] | null>(null);
  const [name, setName] = useState('');
  const [origin, setOrigin] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await api.sites();
      setSites(res.sites);
    } catch {
      props.notify('Could not load sites', true);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function create() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const res = await api.createSite(name.trim(), origin.trim());
      setName('');
      setOrigin('');
      await load();
      props.onOpen(res.site.id);
    } catch {
      props.notify('Could not create the site', true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Websites</h1>
          <div className="sub">One widget per site. Each has its own knowledge, prompt and look.</div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) 320px', alignItems: 'start' }}>
        <div className="grid" style={{ gap: 12 }}>
          {sites === null ? (
            <div className="empty">Loading…</div>
          ) : sites.length === 0 ? (
            <div className="card empty">
              No sites yet. Create one on the right - it takes ten seconds and needs no build step.
            </div>
          ) : (
            sites.map((s) => (
              <div key={s.id} className="card site-card" onClick={() => props.onOpen(s.id)}>
                <div className="row">
                  <div className="name">{s.name}</div>
                  <div className="right">
                    <span className="pill ok">live</span>
                  </div>
                </div>
                <div className="key">{s.public_key}</div>
                <div className="m" style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {s.origin ? `allowed on ${s.origin}` : 'open to any origin'}
                </div>
              </div>
            ))
          )}
        </div>

        <Card title="New website" hint="name it, then index pages">
          <div className="grid" style={{ gap: 12 }}>
            <Field label="Display name">
              <Text value={name} onChange={setName} placeholder="Acme Studio" />
            </Field>
            <Field label="Allowed origin" help="Optional. Leave empty to accept any site while testing.">
              <Text value={origin} onChange={setOrigin} placeholder="https://acme.com" />
            </Field>
            <Btn kind="primary" onClick={create} disabled={busy || !name.trim()}>
              {busy ? 'Creating…' : 'Create website'}
            </Btn>
          </div>
        </Card>
      </div>
    </>
  );
}