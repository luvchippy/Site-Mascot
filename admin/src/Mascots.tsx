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
  /** Jump straight to one of a mascot's tabs. / 直接跳到某位站娘的某个标签页。 */
  onOpenTab: (id: string, tab: string) => void;
  notify: (m: string, err?: boolean) => void;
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
      props.notify(t('Could not load mascots'), true);
    }
  }

  const [questionCount, setQuestionCount] = useState<number>(0);
  const [usageTotals, setUsageTotals] = useState<{ calls: number; tokens: number; failed: number } | null>(null);

  useEffect(() => {
    void load();
    api
      .workspaceQuestions()
      .then((r) => setQuestionCount(r.questions.length))
      .catch(() => {});
    api
      .workspaceUsage(14)
      .then((r) => setUsageTotals({ calls: r.totals.calls, tokens: r.totals.totalTokens, failed: r.totals.failed }))
      .catch(() => {});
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
      props.notify(t('Could not create the mascot'), true);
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
      .catch(() => props.notify(t('Clipboard blocked by the browser'), true));
  }

  // The loader is served by the Worker itself, so the snippet only needs the
  // public key - no build step, no second script tag.
  // 加载脚本由 Worker 自己提供，所以这一行里只要公钥就够了，不用构建、也不用第二个标签。
  const embedFor = (key: string) => `<script src="${location.origin}/e/${key}.js" async></script>`;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{t('Mascots')}</h1>
          <div className="sub">{t('One mascot per website. Each has its own knowledge, look and provider.')}</div>
        </div>
        <div className="row wrap insights-strip">
          <button className="insight-chip" onClick={() => props.onOpenTab(rows?.[0]?.id ?? '', 'questions')} disabled={!rows?.length} title={t('Open questions')}>
            <b>{questionCount}</b> <span>{t('open questions')}</span>
          </button>
          <button className="insight-chip" onClick={() => (location.hash = '#/usage')} title={t('Open usage')}>
            <b>{usageTotals ? usageTotals.calls : 0}</b> <span>{t('model calls · 14d')}</span>
          </button>
        </div>
      </div>

      <div className="grid split split-320">
        <div className="stack card-list">
          {rows === null ? (
            <div className="empty">{t('Loading…')}</div>
          ) : rows.length === 0 ? (
            <section className="hero-start card">
              <div className="hero-start-copy">
                <div className="hero-eyebrow">{t('Start here')}</div>
                <h2>{t('Give your website a voice')}</h2>
                <p>
                  {t(
                    "A mascot answers from your own pages, in the visitor's language, and hands the conversation to you when it should. No separate backend, no monthly bill.",
                  )}
                </p>
                <ol className="hero-steps">
                  <li>
                    <span className="num">1</span>
                    <div>
                      <b>{t('Create her')}</b>
                      <span>{t('Name her and add your website origin on the right.')}</span>
                    </div>
                  </li>
                  <li>
                    <span className="num">2</span>
                    <div>
                      <b>{t('Give her a brain')}</b>
                      <span>{t('Paste an LLM key in AI providers - Zhipu, DeepSeek, OpenAI, Groq or Ollama.')}</span>
                    </div>
                  </li>
                  <li>
                    <span className="num">3</span>
                    <div>
                      <b>{t('Teach and embed')}</b>
                      <span>{t('Add pages or FAQs, then paste one script tag on your site.')}</span>
                    </div>
                  </li>
                </ol>
                <div className="hero-foot">
                  <a
                    className="btn sm"
                    href="https://luvchippy.github.io/Site-Mascot/docs/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('Read the 10-minute guide ↗')}
                  </a>
                  <span className="help">{t('Works on any static site: Astro, Hugo, Next, plain HTML.')}</span>
                </div>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="hero-bubble">
                  <span className="hero-avatar">🎀</span>
                  <div>
                    <b>{t('Hi! Ask me anything about this site.')}</b>
                    <span>{t('I answer from the pages you gave me.')}</span>
                  </div>
                </div>
                <div className="hero-bubble alt">
                  <div>
                    <b>{t('Do you ship to the EU?')}</b>
                    <span>{t('Yes - here is the shipping page →')}</span>
                  </div>
                </div>
                <div className="hero-chip">D1 · Workers AI · OpenAI-compatible</div>
              </div>
            </section>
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
                  {/* "Live" used to show even with no provider assigned, which
                    * promised something the mascot cannot do yet. / 以前没分配模型也
                    * 显示「运行中」，等于承诺了做不到的事。 */}
                  <div className="right row" style={{ gap: 8 }}>
                    {s.provider_id ? (
                      <span className="pill ok">{t('live')}</span>
                    ) : (
                      <span className="pill warn">{t('needs a model')}</span>
                    )}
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
                    {t('Configure')}
                  </Btn>
                  <Btn size="sm" onClick={() => copy(embedFor(s.public_key), s.id)}>
                    {copied === s.id ? t('Copied') : t('Copy embed')}
                  </Btn>
                  <Btn size="sm" onClick={() => window.open(`/preview?key=${s.public_key}`, '_blank')}>
                    {t('Preview')}
                  </Btn>
                </div>
              </article>
            ))
          )}

          {/* With one or two mascots the left column ends well above the fold,
            * which reads as "empty page". Fill it with the next real actions
            * instead of decoration. / 只有一两位站娘时左栏很早就结束了，看上去
            * 像「空页面」。用下一步真正要做的事把它填起来，而不是塞装饰。 */}
          {rows && rows.length > 0 ? (
            <Card className="span-all" title={t('What to do next')} hint={t('three clicks from a live concierge')}>
              <div className="next-steps">
                {[
                  ['knowledge', '📚', t('Feed her knowledge'), t('Crawl a URL, paste text or write FAQ pairs.')],
                  ['provider', '🧠', t('Pick her brain'), t('Assign an AI provider - one key can serve several mascots.')],
                  ['embed', '🔌', t('Put her on your site'), t('Copy one line of HTML. That is the whole install.')],
                ].map(([tab, icon, title, body]) => (
                  <button
                    key={tab}
                    type="button"
                    className="next-step"
                    onClick={() => props.onOpenTab(rows[0].id, tab)}
                  >
                    <span className="next-step-ic">{icon}</span>
                    <span className="next-step-body">
                      <b>{title}</b>
                      <span>{body}</span>
                    </span>
                    <span className="next-step-go">→</span>
                  </button>
                ))}
              </div>
            </Card>
          ) : null}
        </div>

        <Card title={t('New mascot')} hint={t('name it, then teach it')}>
          <div className="grid" style={{ gap: 12 }}>
            <Field label={t('Who is she')}>
              <Text value={name} onChange={setName} placeholder="Acme's mascot" />
            </Field>
            <Field label={t('Website origin')} help={t('Optional. Leave empty to accept any site while testing.')}>
              <Text value={origin} onChange={setOrigin} placeholder="https://acme.com" />
            </Field>
            <Btn kind="primary" onClick={create} disabled={busy || !name.trim()}>
              {busy ? t('Creating…') : t('Create mascot')}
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