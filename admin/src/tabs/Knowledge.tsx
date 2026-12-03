import { useState } from 'react';
import type { TabProps } from '../SiteView';
import { api, ApiError } from '../api';
import { Area, Btn, Card, Check, Field, Slider, Text } from '../ui';
import { useI18n } from '../i18n';

export default function KnowledgeTab({ site, bundle, reload, notify }: TabProps) {
  const { t } = useI18n();
  // Two ingest paths share one `busy` slot so only the button the operator
  // pressed shows a spinner; the other one just gets disabled.
  // 两条入库路径共用一个 `busy` 槽位：只有刚点的那个按钮转圈，另一个只是变灰。
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('');
  const [crawl, setCrawl] = useState(true);
  const [max, setMax] = useState(10);
  const [busy, setBusy] = useState<'text' | 'url' | null>(null);

  const docs = bundle.docs;
  // Header hint: how much text is indexed, not how many chunks - the operator
  // thinks in pages, not in 900-character slices.
  // 标题里的提示给的是已索引的字符总量而不是块数——运营者关心的是「收了多少内容」，
  // 不是被切成多少块 900 字的片段。
  const total = docs.reduce((a, d) => a + (d.chars || 0), 0);

  async function addText() {
    if (!body.trim()) return;
    setBusy('text');
    try {
      const res = await api.addText(site.id, title.trim() || t('Pasted text'), body);
      setTitle('');
      setBody('');
      await reload();
      // `{n}` is filled in after the lookup, so the sentence can be translated as a whole.
      // 先查整句译文，再把 `{n}` 填进去，这样整句都能翻。
      notify(
        res.doc
          ? t('Indexed {n} chunks').replace('{n}', String(res.doc.chunks))
          : t('Nothing to index'),
      );
    } catch (err) {
      notify(err instanceof ApiError ? err.message : t('Indexing failed'), true);
    } finally {
      setBusy(null);
    }
  }

  async function addUrl() {
    if (!/^https?:\/\//i.test(url)) {
      notify(t('Enter a full URL, including https://'), true);
      return;
    }
    setBusy('url');
    try {
      const res = await api.addUrl(site.id, url.trim(), crawl, max);
      await reload();
      const failed = res.failed.length;
      // Pick the singular/plural key first, then fill the number in. / 先按单复数挑 key，再把数字填进去。
      const indexed = t(res.pages === 1 ? 'Indexed {n} page' : 'Indexed {n} pages').replace(
        '{n}',
        String(res.pages),
      );
      notify(failed ? `${indexed} · ${failed} ${t('skipped')}` : indexed);
      if (!failed) setUrl('');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : t('Crawl failed'), true);
    } finally {
      setBusy(null);
    }
  }

  async function remove(docId: string) {
    try {
      await api.deleteDoc(site.id, docId);
      await reload();
      notify(t('Document removed'));
    } catch {
      notify(t('Could not remove it'), true);
    }
  }

  return (
    <>
      <Card
        title="Sources"
        hint={`${docs.length} ${t(docs.length === 1 ? 'document' : 'documents')} · ${total.toLocaleString()} ${t(
          'characters',
        )}`}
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
                    {(d.chars || 0).toLocaleString()} {t('chars')}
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
                <Slider value={max} min={1} max={20} suffix={' ' + t('pages')} onChange={setMax} />
              </div>
            ) : null}
          </div>
          <div>
            <Btn kind="primary" onClick={addUrl} disabled={busy === 'url'}>
              {/* Interpolated labels are assembled here; Btn only auto-translates plain strings. */}
              {/* 带插值的文案在这里拼好，Btn 只自动翻译纯字符串。 */}
              {busy === 'url'
                ? 'Crawling…'
                : crawl
                  ? `${t('Index up to')} ${max} ${t('pages')}`
                  : 'Index this page'}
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