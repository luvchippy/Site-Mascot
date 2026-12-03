import { useEffect, useState } from 'react';
import { api } from './api';
import type { Site } from './types';
import { Btn, Card, Field, Text } from './ui';
import { useI18n } from './i18n';

type Row = Omit<Site, 'config'> & {
  provider_name?: string;
  provider_model?: string;
  provider_kind?: string;
};

export default function Mascots(props: {
  onOpen: (id: string) => void;
  notify: (m: string, err?: boolean) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [origin, setOrigin] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function load() {
    try {
      const res = await api.sites();
      setRows(res.sites as Row[]);
    } catch {
      props.notify('Could not load mascots', true);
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
      props.notify('Could not create the mascot', true);
    } finally {
      setBusy(false);
    }
  }

  function copy(text: string, id: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(id);
        window.setTimeout(() => setCopied(null), 1400);
      })
      .catch(() => props.notify('Clipboard blocked by the browser', true));
  }

  const embedFor = (key: string) => `<script src="${location.origin}/e/${key}.js" async></script>`;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{t('Mascots')}</h1>
          <div className="sub">{t('One mascot per website. Each has its own knowledge, look and provider.')}</div>
        </div>
        <div className="spacer" />
        <button className="theme-toggle" onClick={props.onToggleTheme} title="Toggle light / dark">
          {props.theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) 320px', alignItems: 'start' }}>
        <div className="stack">
          {rows === null ? (
            <div className="empty">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="card empty">
              {t('No mascots yet. Create the first one on the right - ten seconds, no build step.')}
            </div>
          ) : (
            rows.map((s) => (
              <article key={s.id} className="card mascot-card">
                <div className="mascot-top">
                  <div className="mascot-avatar">🎀</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="mascot-name">{s.name}</div>
                    <div className="mascot-sub">
                      {s.origin ? s.origin.replace(/^https?:\/\//, '') : t('any origin (tighten before launch)')}
                    </div>
                  </div>
                  <div className="right row" style={{ gap: 8 }}>
                    <span className="pill ok">{t('live')}</span>
                  </div>
                </div>

                <dl className="kv">
                  <dt>{t('Brain')}</dt>
                  <dd>
                    {s.provider_id ? (
                      <>
                        <span className="pill">{s.provider_name}</span>{' '}
                        <span className="mono" style={{ color: 'var(--muted)' }}>{s.provider_model}</span>
                      </>
                    ) : (
                      <span className="pill warn">{t('no provider assigned')}</span>
                    )}
                  </dd>
                  <dt>{t('Key')}</dt>
                  <dd className="mono">{s.public_key}</dd>
                </dl>

                <div className="snippet">
                  <span>{embedFor(s.public_key)}</span>
                </div>

                <div className="row wrap" style={{ gap: 8 }}>
                  <Btn kind="primary" size="sm" onClick={() => props.onOpen(s.id)}>
                    Configure
                  </Btn>
                  <Btn size="sm" onClick={() => copy(embedFor(s.public_key), s.id)}>
                    {copied === s.id ? 'Copied' : 'Copy embed'}
                  </Btn>
                  <Btn size="sm" onClick={() => window.open(`/preview?key=${s.public_key}`, '_blank')}>
                    Preview
                  </Btn>
                </div>
              </article>
            ))
          )}
        </div>

        <Card title="New mascot" hint="name it, then teach it">
          <div className="grid" style={{ gap: 12 }}>
            <Field label="Who is she">
              <Text value={name} onChange={setName} placeholder="Acme's mascot" />
            </Field>
            <Field label="Website origin" help="Optional. Leave empty to accept any site while testing.">
              <Text value={origin} onChange={setOrigin} placeholder="https://acme.com" />
            </Field>
            <Btn kind="primary" onClick={create} disabled={busy || !name.trim()}>
              {busy ? 'Creating…' : 'Create mascot'}
            </Btn>
            <div className="help">
              {t(
                'You can add knowledge, pick a provider and restyle her afterwards. Nothing is published until you paste the embed code.',
              )}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}