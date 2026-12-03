import { useState } from 'react';
import type { TabProps } from '../SiteView';
import { api, ApiError } from '../api';
import { Area, Btn, Card, Check, Field, Slider, Text } from '../ui';
import { useI18n } from '../i18n';

export default function KnowledgeTab({ site, bundle, reload, notify }: TabProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('');
  const [crawl, setCrawl] = useState(true);
  const [max, setMax] = useState(10);
  const [busy, setBusy] = useState<'text' | 'url' | null>(null);

  const docs = bundle.docs;
  const total = docs.reduce((a, d) => a + (d.chars || 0), 0);

  async function addText() {
    if (!body.trim()) return;
    setBusy('text');
    try {
      const res = await api.addText(site.id, title.trim() || 'Pasted text', body);
      setTitle('');
      setBody('');
      await reload();
      notify(res.doc ? `Indexed ${res.doc.chunks} chunks` : 'Nothing to index');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Indexing failed', true);
    } finally {
      setBusy(null);
    }
  }

  async function addUrl() {
    if (!/^https?:\/\//i.test(url)) {
      notify('Enter a full URL, including https://', true);
      return;
    }
    setBusy('url');
    try {
      const res = await api.addUrl(site.id, url.trim(), crawl, max);
      await reload();
      const failed = res.failed.length;
      notify(`Indexed ${res.pages} page${res.pages === 1 ? '' : 's'}${failed ? `, ${failed} skipped` : ''}`);
      if (!failed) setUrl('');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Crawl failed', true);
    } finally {
      setBusy(null);
    }
  }

  async function remove(docId: string) {
    try {
      await api.deleteDoc(site.id, docId);
      await reload();
      notify('Document removed');
    } catch {
      notify('Could not remove it', true);
    }
  }

  return (
    <>
      <Card
        title="Sources"
        hint={`${docs.length} document${docs.length === 1 ? '' : 's'} · ${total.toLocaleString()} characters`}
      >
        {docs.length === 0 ? (
          <div className="empty">
            {t(
              'Nothing indexed yet. Paste your FAQ below, or point the clerk at a page - it only answers from what is here.',
            )}
          </div>
        ) : (
          <div className="list">
            {docs.map((d) => (
              <div className="list-item" key={d.id}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="t">{d.title}</div>
                  <div className="m">
                    {d.source ? `${d.source} · ` : ''}
                    {(d.chars || 0).toLocaleString()} chars
                  </div>
                </div>
                <Btn size="sm" kind="danger" onClick={() => remove(d.id)}>
                  Remove
                </Btn>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Add a page (or a whole site)" hint="crawls same-origin links, one level deep">
        <div className="grid" style={{ gap: 12 }}>
          <Field label="URL" help="The clerk strips navigation and scripts, keeps the readable text.">
            <Text value={url} onChange={setUrl} placeholder="https://acme.com/faq" />
          </Field>
          <div className="row wrap">
            <Check checked={crawl} onChange={setCrawl} label="Follow same-site links" />
            {crawl ? (
              <div style={{ maxWidth: 260, flex: 1 }}>
                <Slider value={max} min={1} max={20} suffix=" pages" onChange={setMax} />
              </div>
            ) : null}
          </div>
          <div>
            <Btn kind="primary" onClick={addUrl} disabled={busy === 'url'}>
              {busy === 'url' ? 'Crawling…' : crawl ? `Index up to ${max} pages` : 'Index this page'}
            </Btn>
          </div>
        </div>
      </Card>

      <Card title="Paste text" hint="FAQ, policies, price list - plain text or markdown">
        <div className="grid" style={{ gap: 12 }}>
          <Field label="Title">
            <Text value={title} onChange={setTitle} placeholder="Shipping & returns" />
          </Field>
          <Field label="Content">
            <Area rows={8} value={body} onChange={setBody} placeholder={'Shipping takes 3–5 business days within the EU.\nReturns accepted within 30 days, unused, with the original packaging.'} />
          </Field>
          <div>
            <Btn kind="primary" onClick={addText} disabled={busy === 'text' || !body.trim()}>
              {busy === 'text' ? 'Indexing…' : 'Index this text'}
            </Btn>
          </div>
        </div>
      </Card>
    </>
  );
}