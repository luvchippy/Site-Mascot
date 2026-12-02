import { useMemo, useState } from 'react';
import type { TabProps } from '../SiteView';
import { api, ApiError } from '../api';
import { Btn, Card, Field, Text } from '../ui';

export default function EmbedTab({ site, meta, reload, notify, onDeleted }: TabProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const origin = useMemo(() => location.origin, []);
  const file = `${origin}/e/${site.public_key}.js`;

  function copy(text: string, tag: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(tag);
        window.setTimeout(() => setCopied(null), 1500);
      })
      .catch(() => notify('Clipboard blocked by the browser', true));
  }

  const basic = `<script src="${file}" async></script>`;

  const custom = `<script>
  window.siteMascot = {
    side: 'left',        // 'left' | 'right'
    accent: '#0ea5e9',   // any CSS colour
    bottom: 28,
    size: 60,
    peek: true,          // hide half the bubble until hover
    animation: 'slide',  // 'slide' | 'scale' | 'fade'
    avatar: '🤖',
    theme: 'auto'        // 'auto' | 'light' | 'dark'
  };
</script>
<script src="${file}" async></script>`;

  async function saveMeta() {
    setBusy(true);
    try {
      await api.saveSite(site.id, { name: meta.name, origin: meta.origin });
      await reload();
      notify('Saved');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Save failed', true);
    } finally {
      setBusy(false);
    }
  }

  async function rotate() {
    if (!confirm('Rotate the public key? The old embed code stops working immediately.')) return;
    try {
      await api.saveSite(site.id, { rotate: true });
      await reload();
      notify('Key rotated - update your embed code');
    } catch {
      notify('Could not rotate', true);
    }
  }

  async function removeSite() {
    if (!confirm(`Delete “${meta.name}” with all documents and history?`)) return;
    try {
      await api.deleteSite(site.id);
      onDeleted?.();
    } catch {
      notify('Could not delete', true);
    }
  }

  return (
    <>
      <Card title="Site settings">
        <div className="grid two">
          <Field label="Display name">
            <Text value={meta.name} onChange={meta.setName} />
          </Field>
          <Field label="Allowed origin" help="Comma separated. Empty accepts any site - fine for testing, tighten it before launch.">
            <Text value={meta.origin} onChange={meta.setOrigin} placeholder="https://acme.com, https://www.acme.com" />
          </Field>
          <div style={{ gridColumn: '1 / -1' }}>
            <Btn onClick={saveMeta} disabled={busy}>
              Save settings
            </Btn>
          </div>
        </div>
      </Card>

      <Card title="Embed code" hint="paste before </body>">
        <div className="grid" style={{ gap: 10 }}>
          <pre className="code">{basic}</pre>
          <div>
            <Btn size="sm" onClick={() => copy(basic, 'basic')}>
              {copied === 'basic' ? 'Copied' : 'Copy snippet'}
            </Btn>
          </div>
        </div>
      </Card>

      <Card title="Per-page overrides" hint="same Worker, different look - no rebuild">
        <div className="grid" style={{ gap: 10 }}>
          <pre className="code">{custom}</pre>
          <div className="row">
            <Btn size="sm" onClick={() => copy(custom, 'custom')}>
              {copied === 'custom' ? 'Copied' : 'Copy customized snippet'}
            </Btn>
            <span className="help">window.siteMascot wins over what is saved here.</span>
          </div>
        </div>
      </Card>

      <Card title="Danger zone">
        <div className="row wrap">
          <Btn kind="danger" onClick={rotate}>
            Rotate public key
          </Btn>
          <Btn kind="danger" onClick={removeSite}>
            Delete this website
          </Btn>
        </div>
      </Card>
    </>
  );
}