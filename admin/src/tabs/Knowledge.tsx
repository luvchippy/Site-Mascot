import { useEffect, useRef, useState } from 'react';
import type { TabProps } from '../SiteView';
import { api, ApiError } from '../api';
import { Area, Btn, Card, Check, Field, Select, Slider, Text } from '../ui';
import { useI18n } from '../i18n';
import type { EmbeddingSearchHit, EmbeddingStatus } from '../types';

/**
 * File types we can index client-side as plain text. "Tables" are CSV/TSV rows:
 * each row is flattened into "column: value" lines so the model reads them as
 * sentences instead of a wall of commas.
 *
 * 可以在浏览器端按纯文本索引的文件类型。CSV/TSV「表格」的每一行会被整理成
 * 「列名: 值」的句子，模型读起来比一墙逗号清楚得多。
 */
const TEXT_EXT = new Set(['txt', 'md', 'markdown', 'json', 'html', 'htm', 'xml', 'yaml', 'yml', 'log', 'rst', 'ini']);
const TABLE_EXT = new Set(['csv', 'tsv']);

function fileExt(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : '';
}

/**
 * Turn a CSV/TSV text into readable lines. The first row is treated as the
 * header; every data row becomes "Header: value" pairs joined with " · ".
 *
 * 把 CSV/TSV 文本整理成可读的行：第一行当表头，每个数据行变成
 * 「列名: 值」并用「 · 」连接。
 */
function tableToText(text: string, delimiter: string): string {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  if (cell.trim() || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  const nonEmpty = rows.filter((r) => r.some((c) => c.length > 0));
  if (nonEmpty.length < 2) return nonEmpty.map((r) => r.join(' ')).join('\n');
  const header = nonEmpty[0];
  return nonEmpty
    .slice(1)
    .map((r) =>
      r
        .map((value, i) => `${header[i] || `Column ${i + 1}`}: ${value}`)
        .filter((line) => !line.endsWith(': '))
        .join(' · '),
    )
    .filter(Boolean)
    .join('\n');
}

/**
 * Embedding backend + vector index controls for one mascot.
 * Choose Workers AI (free, @cf/baai/bge-m3 by default) or your own
 * OpenAI-compatible embeddings endpoint, save, test, (re)build vectors for
 * all chunks, and try the hybrid retrieval without spending model tokens.
 *
 * 某个客服娘的向量嵌入后端与向量索引控制：
 * 选择 Workers AI（免费，默认 @cf/baai/bge-m3）或自己的 OpenAI 兼容嵌入端点，
 * 保存、测试、为全部知识块生成向量，并能不花模型 Token 地试一次混合检索。
 */
function embeddingsPathPreview(baseUrl: string, path: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '');
  if (!base) return '';
  if (path.trim()) {
    if (/^https?:\/\//i.test(path.trim())) return path.trim();
    return base + '/' + path.trim().replace(/^\/+/, '');
  }
  let suffix = '/v1/embeddings';
  try {
    if (/\/v\d+$/.test(new URL(base).pathname.replace(/\/+$/, ''))) suffix = '/embeddings';
  } catch {
    // Malformed URL: the server reports it on save.
    // 畸形地址在保存时由服务端报错。
  }
  return base + suffix;
}

function RagCard({ siteId, notify, refreshKey }: { siteId: string; notify: (m: string, err?: boolean) => void; refreshKey: number }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<EmbeddingStatus | null>(null);
  const [mode, setMode] = useState<'workers-ai' | 'custom' | 'off'>('workers-ai');
  const [model, setModel] = useState('@cf/baai/bge-m3');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [authHeader, setAuthHeader] = useState('');
  const [path, setPath] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<'save' | 'build' | 'test' | 'search' | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<EmbeddingSearchHit[] | null>(null);

  function applyStatus(s: EmbeddingStatus, resetDraft: boolean) {
    setStatus(s);
    if (resetDraft) {
      setMode(s.mode);
      setModel(s.model);
      setBaseUrl(s.baseUrl);
      setAuthHeader(s.authHeader);
      setPath(s.path);
      setApiKey('');
      setDirty(false);
    }
  }

  async function loadStatus(resetDraft = true) {
    try {
      applyStatus(await api.getEmbeddings(siteId), resetDraft);
    } catch {
      setStatus(null);
    }
  }

  useEffect(() => {
    void loadStatus(true);
    // refreshKey changes after documents are added/removed so the counts stay current.
    // refreshKey 在增删文档后变化，保证计数是最新的。
  }, [siteId, refreshKey]);

  // Save the draft backend. Returns false when the server rejected it.
  // 保存当前草稿配置；服务端拒绝时返回 false。
  async function save(quiet = false): Promise<boolean> {
    setBusy('save');
    try {
      const s = await api.saveEmbeddings(siteId, {
        mode,
        model: model.trim(),
        baseUrl: baseUrl.trim(),
        apiKey: apiKey.trim(),
        authHeader: authHeader.trim(),
        path: path.trim(),
      });
      applyStatus(s, true);
      if (!quiet) notify(t('Embedding settings saved'));
      return true;
    } catch (err) {
      notify(err instanceof ApiError ? err.message : t('Save failed'), true);
      return false;
    } finally {
      setBusy(null);
    }
  }

  // Build (or rebuild) vectors for every chunk; saves pending edits first so the
  // button always uses what is on screen.
  // 生成（或重建）全部知识块的向量；设置还没保存时先自动保存，保证用的是界面上的配置。
  async function build() {
    if (dirty && !(await save(true))) return;
    setBusy('build');
    try {
      const res = await api.buildEmbeddings(siteId);
      notify(t('Embedded {n} chunks').replace('{n}', String(res.embedded)));
      await loadStatus(true);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : t('Could not build embeddings'), true);
    } finally {
      setBusy(null);
    }
  }

  async function test() {
    if (dirty && !(await save(true))) return;
    setBusy('test');
    try {
      const res = await api.testEmbeddings(siteId);
      notify(`${t('Embedding model ok')} · ${res.dims} ${t('dims')} · ${res.ms}ms`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : t('The embedding model did not answer.'), true);
    } finally {
      setBusy(null);
    }
  }

  async function runSearch() {
    if (!query.trim()) return;
    setBusy('search');
    try {
      const res = await api.searchEmbeddings(siteId, query.trim());
      setHits(res.hits);
      if (!res.hits.length) notify(t('No matching chunks found.'), true);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : t('Search failed'), true);
    } finally {
      setBusy(null);
    }
  }

  const models = status?.models?.length ? status.models : [{ id: '@cf/baai/bge-m3', label: '@cf/baai/bge-m3' }];
  const pathPreview = mode === 'custom' ? embeddingsPathPreview(baseUrl, path) : '';

  return (
    <Card title={t('Semantic search (RAG)')} hint={status ? `${status.embedded} / ${status.total}` : undefined}>
      <div className="grid" style={{ gap: 12 }}>
        <div className="grid two">
          <Field
            label={t('Embedding model')}
            help={t('Workers AI (free) or your own OpenAI-compatible embeddings endpoint.')}
          >
            <Select
              value={mode}
              onChange={(v) => {
                setMode(v as 'workers-ai' | 'custom' | 'off');
                setDirty(true);
              }}
              options={[
                { value: 'workers-ai', label: 'Workers AI (free)' },
                { value: 'custom', label: 'Custom (OpenAI-compatible)' },
                { value: 'off', label: 'Off - keyword search only' },
              ]}
            />
          </Field>
          <Field
            label={t('Model id')}
            help={
              mode === 'workers-ai'
                ? t('Built-in embedding models on Workers AI.')
                : t('The embedding model id your endpoint expects, e.g. text-embedding-3-small.')
            }
          >
            {mode === 'workers-ai' ? (
              <Select
                value={model}
                onChange={(v) => {
                  setModel(v);
                  setDirty(true);
                }}
                options={models.map((m) => ({ value: m.id, label: m.label }))}
              />
            ) : (
              <Text
                value={model}
                onChange={(v) => {
                  setModel(v);
                  setDirty(true);
                }}
              />
            )}
          </Field>
          {mode === 'custom' ? (
            <>
              <Field
                label={t('Base URL')}
                help={
                  pathPreview
                    ? `${t('requests go to')} ${pathPreview}`
                    : t('A Base URL such as https://api.openai.com/v1')
                }
              >
                <Text
                  value={baseUrl}
                  onChange={(v) => {
                    setBaseUrl(v);
                    setDirty(true);
                  }}
                />
              </Field>
              <Field
                label={t('API key')}
                help={
                  status?.hasKey
                    ? t('Leave empty to keep the current key.')
                    : t('Stored in your D1 database.')
                }
              >
                <Text
                  type="password"
                  value={apiKey}
                  onChange={(v) => {
                    setApiKey(v);
                    setDirty(true);
                  }}
                />
              </Field>
              <Field
                label={t('Auth header')}
                help={t('Optional. Header that carries the API key. Empty = Authorization: Bearer.')}
              >
                <Text
                  value={authHeader}
                  onChange={(v) => {
                    setAuthHeader(v);
                    setDirty(true);
                  }}
                />
              </Field>
              <Field
                label={t('Embeddings path')}
                help={t('Optional. Empty = /v1/embeddings, or /embeddings when the Base URL ends in /v1 or /v4.')}
              >
                <Text
                  value={path}
                  onChange={(v) => {
                    setPath(v);
                    setDirty(true);
                  }}
                />
              </Field>
            </>
          ) : null}
        </div>

        <div className="help" style={{ margin: 0 }}>
          {t('Vector model')}: <code>{status?.key || '—'}</code> · {t('Embedded chunks')}: {status?.embedded ?? 0} /{' '}
          {status?.total ?? 0}
        </div>

        {mode !== 'off' && status && !status.available ? (
          <div className="help" style={{ margin: 0 }}>
            {t('Embeddings are unavailable: Workers AI is not bound or the console is in demo mode, or the custom endpoint has no Base URL.')}
          </div>
        ) : (
          <div className="help" style={{ margin: 0 }}>
            {t('Vectors are generated automatically when a document is added. Use Generate embeddings for older documents.')}
          </div>
        )}

        <div className="row wrap" style={{ gap: 8 }}>
          <Btn kind="primary" onClick={() => save()} disabled={busy !== null || !dirty}>
            {busy === 'save' ? t('Saving…') : t('Save embedding settings')}
          </Btn>
          <Btn onClick={build} disabled={busy !== null || mode === 'off' || (status ? status.total === 0 : false)}>
            {busy === 'build' ? t('Rebuilding vectors…') : t('Generate embeddings')}
          </Btn>
          <Btn onClick={test} disabled={busy !== null || mode === 'off'}>
            {busy === 'test' ? t('Testing…') : t('Test embedding model')}
          </Btn>
        </div>

        <Field label={t('Try the retrieval')} help={t('See which chunks hybrid search (BM25 + vectors) finds for a question.')}>
          <div className="row" style={{ gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text value={query} onChange={setQuery} />
            </div>
            <Btn size="sm" onClick={runSearch} disabled={busy !== null || !query.trim()}>
              {busy === 'search' ? t('Searching…') : t('Search')}
            </Btn>
          </div>
        </Field>

        {hits ? (
          hits.length ? (
            <div className="list">
              {hits.map((h, i) => (
                <div className="list-item" key={i}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="t">
                      {h.title || h.docId}{' '}
                      <span className="help">
                        · {t('score')} {h.score}
                        {h.vector === null ? '' : ` · ${t('cosine')} ${h.vector}`}
                      </span>
                    </div>
                    <div className="m">{h.snippet}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="help">{t('No matching chunks found.')}</div>
          )
        ) : null}
      </div>
    </Card>
  );
}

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
  const [busy, setBusy] = useState<'text' | 'url' | 'files' | null>(null);
  // Name of the file currently being indexed, for the drop zone's status line.
  // 当前正在索引的文件名，显示在拖拽区的状态行里。
  const [uploading, setUploading] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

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

  /**
   * Index local files: text formats are read as-is, CSV/TSV become readable
   * "column: value" lines. Each file becomes one document named after the file.
   *
   * 索引本地文件：文本格式原样读取，CSV/TSV 转成「列名: 值」的行；
   * 每个文件生成一篇以文件名命名的文档。
   */
  async function addFiles(files: File[]) {
    if (!files.length) return;
    setBusy('files');
    let added = 0;
    const skipped: string[] = [];
    try {
      for (const file of files) {
        const ext = fileExt(file.name);
        if (!TEXT_EXT.has(ext) && !TABLE_EXT.has(ext)) {
          skipped.push(file.name);
          continue;
        }
        if (file.size > 1024 * 1024) {
          notify(t('{name} is larger than 1 MB and was skipped.').replace('{name}', file.name), true);
          continue;
        }
        setUploading(file.name);
        try {
          let text = await file.text();
          if (TABLE_EXT.has(ext)) text = tableToText(text, ext === 'tsv' ? '\t' : ',');
          if (!text.trim()) continue;
          const res = await api.addText(site.id, file.name, text, ext);
          if (res.doc) added++;
        } catch (err) {
          notify(`${file.name}: ${err instanceof ApiError ? err.message : t('Indexing failed')}`, true);
        }
      }
      setUploading('');
      await reload();
      if (added) notify(t('Indexed {n} files').replace('{n}', String(added)));
      if (skipped.length) {
        notify(t('Skipped unsupported files: {names}').replace('{names}', skipped.join(', ')), true);
      }
    } finally {
      setUploading('');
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
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          accept=".txt,.md,.markdown,.csv,.tsv,.json,.html,.htm,.xml,.yaml,.yml,.log,.rst,.ini"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = '';
            if (files.length) void addFiles(files);
          }}
        />

        <div
          className={'dropzone' + (dragOver ? ' over' : '') + (busy === 'files' ? ' busy' : '')}
          role="button"
          tabIndex={0}
          onClick={() => {
            if (busy !== 'files') fileRef.current?.click();
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && busy !== 'files') {
              e.preventDefault();
              fileRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const files = Array.from(e.dataTransfer.files ?? []);
            if (files.length) void addFiles(files);
          }}
        >
          <span className="dropzone-icon">📄</span>
          <div>
            <b>{busy === 'files' ? t('Indexing…') : t('Add files')}</b>
            <span>
              {uploading
                ? uploading
                : t('Drop files here, or click to pick them. Text, Markdown, CSV/TSV tables and JSON.')}
            </span>
          </div>
        </div>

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

      <RagCard siteId={site.id} notify={notify} refreshKey={docs.length + total} />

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
