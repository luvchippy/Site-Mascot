import { useEffect, useState } from 'react';
import { api, ApiError } from './api';
import { useI18n } from './i18n';
import { useTheme } from './theme';
import type { SetupStatus } from './types';

function CopyLine(props: { command: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(props.command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard can be blocked; the command stays selectable either way.
      // 剪贴板可能被浏览器拦截；命令本身仍可手动选中复制。
    }
  }
  return (
    <div className="setup-cmd">
      <code>{props.command}</code>
      <button type="button" className="setup-copy" onClick={copy} aria-label={t('Copy')}>
        {copied ? '✓' : '⧉'}
      </button>
    </div>
  );
}

/**
 * First-run screen. Shown when the Worker is deployed but a required runtime
 * variable (currently only ADMIN_PASSWORD) is still missing.
 *
 * 首次部署的引导页。当 Worker 已上线、但必填运行时变量（目前只有
 * ADMIN_PASSWORD）还没配置时显示。
 */
export default function Setup(props: { status: SetupStatus; onReady: () => Promise<void>; onRecheck: () => Promise<void> }) {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [auto, setAuto] = useState(true);

  const dbOk = props.status.database;
  const schemaOk = props.status.schema;
  const passwordOk = !props.status.missing.includes('ADMIN_PASSWORD');

  async function recheck() {
    setBusy(true);
    setErr(null);
    try {
      // Parent refreshes the status; if it became ready, App swaps to the login
      // screen and this component unmounts.
      // 父组件刷新状态；如果已经配置完成，App 会切到登录页，本组件卸载。
      await props.onRecheck();
      await props.onReady();
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : t('Could not reach the Worker'));
    } finally {
      setBusy(false);
    }
  }

  // Poll quietly while this screen is open: the operator usually sets the
  // secret in another tab and comes back.
  // 停留在此页时静默轮询：用户通常切到 Cloudflare 控制台设完密钥再回来。
  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void props.onRecheck();
    }, 5000);
    return () => window.clearInterval(id);
  }, [auto, props.onRecheck]);

  return (
    <div className="setup-shell">
      <div className="setup-orbs" aria-hidden="true" />

      <div className="setup-topbar">
        <a className="setup-brand" href="/welcome" target="_blank" rel="noreferrer">
          <span className="setup-logo">🎀</span>
          <span>Site-Mascot</span>
        </a>
        <div className="setup-top-actions">
          <button className="theme-toggle" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}>
            🌏 {lang === 'zh' ? '中文' : 'EN'}
          </button>
          <button className="theme-toggle" onClick={toggle}>
            {theme === 'dark' ? `☀️ ${t('Light')}` : `🌙 ${t('Dark')}`}
          </button>
        </div>
      </div>

      <main className="setup-card card">
        <header className="setup-head">
          <div className="setup-eyebrow">{t('Deployment check')}</div>
          <h1>{t('You are one password away from your mascot')}</h1>
          <p className="setup-lede">
            {t(
              'The Worker is live and the database is ready. Set one secret so only you can open the console - then sign in and teach your mascot.',
            )}
          </p>
        </header>

        <div className="setup-body">
          <section className="setup-checks" aria-label={t('Checklist')}>
            <div className="setup-check">
              <span className={dbOk ? 'dot ok' : 'dot warn'} />
              <div>
                <div className="setup-check-title">{t('D1 database')}</div>
                <div className="setup-check-sub">
                  {dbOk ? t('Connected and bound automatically') : t('Not bound - run npm run deploy')}
                </div>
              </div>
              <span className={dbOk ? 'pill ok' : 'pill warn'}>{dbOk ? t('Ready') : t('Missing')}</span>
            </div>

            <div className="setup-check">
              <span className={schemaOk ? 'dot ok' : 'dot warn'} />
              <div>
                <div className="setup-check-title">{t('Database schema')}</div>
                <div className="setup-check-sub">
                  {schemaOk ? t('Tables created automatically on first request') : t('Will be created on the next request')}
                </div>
              </div>
              <span className={schemaOk ? 'pill ok' : 'pill warn'}>{schemaOk ? t('Ready') : t('Pending')}</span>
            </div>

            <div className="setup-check">
              <span className="dot ok" />
              <div>
                <div className="setup-check-title">ADMIN_USER</div>
                <div className="setup-check-sub">
                  {t('Pinned to "admin" by wrangler - nothing to do')} · <code>{props.status.adminUser}</code>
                </div>
              </div>
              <span className="pill ok">{t('Automatic')}</span>
            </div>

            <div className="setup-check">
              <span className={passwordOk ? 'dot ok' : 'dot warn'} />
              <div>
                <div className="setup-check-title">ADMIN_PASSWORD</div>
                <div className="setup-check-sub">
                  {passwordOk ? t('Secret found - reloading the sign-in page') : t('The only thing you need to set')}
                </div>
              </div>
              <span className={passwordOk ? 'pill ok' : 'pill warn'}>{passwordOk ? t('Ready') : t('Missing')}</span>
            </div>
          </section>

          <section className="setup-steps">
            {!passwordOk ? (
              <>
                <h2>{t('Set ADMIN_PASSWORD')}</h2>
                <p className="setup-hint">{t('Pick a strong password. You will use it to sign in.')}</p>

                <div className="setup-path">
                  <div className="setup-path-title">
                    <span className="num">1</span> {t('Cloudflare dashboard')} <span className="tag">{t('no CLI')}</span>
                  </div>
                  <ol>
                    <li>
                      {t('Open')}{' '}
                      <a href="https://dash.cloudflare.com/?to=/:account/workers-and-pages" target="_blank" rel="noreferrer">
                        Workers &amp; Pages ↗
                      </a>
                    </li>
                    <li>{t('Select this Worker → Settings → Variables and Secrets')}</li>
                    <li>
                      {t('Add')} → <b>{t('Secret')}</b> → {t('Name')} <code>ADMIN_PASSWORD</code> → {t('paste your password')} →{' '}
                      {t('Save')}
                    </li>
                  </ol>
                </div>

                <div className="setup-or">{t('or, from a terminal')}</div>
                <div className="setup-path">
                  <div className="setup-path-title">
                    <span className="num">2</span> {t('Wrangler CLI')}
                  </div>
                  <CopyLine command="npx wrangler secret put ADMIN_PASSWORD" />
                  <p className="setup-hint">
                    {t('Then deploy once more if you have not already:')} <code>npx wrangler deploy</code>
                  </p>
                </div>

                <div className="setup-note">
                  {t(
                    'Optional: SESSION_SECRET adds extra entropy to login cookies. Leave it empty and ADMIN_PASSWORD is used as the signing key.',
                  )}
                </div>
              </>
            ) : (
              <div className="setup-done">
                <div className="setup-done-icon">✓</div>
                <h2>{t('Password detected')}</h2>
                <p>{t('Opening the sign-in page...')}</p>
                <button className="btn primary" onClick={recheck} disabled={busy}>
                  {t('Continue to sign in')}
                </button>
              </div>
            )}

            <div className="setup-next">
              <h3>{t('What happens after you sign in?')}</h3>
              <ol>
                <li>{t('Create your first mascot (name + website).')}</li>
                <li>{t('Paste any LLM key in "AI providers" - Zhipu GLM, DeepSeek, OpenAI, Groq, Ollama all work.')}</li>
                <li>{t('Drop pages or FAQs into Knowledge, then copy the one-line embed snippet.')}</li>
              </ol>
              <p className="setup-hint">
                {t('No AI key yet?')}{' '}
                <a href="https://open.bigmodel.cn/" target="_blank" rel="noreferrer">
                  {t('Zhipu GLM-4-Flash is free with a key ↗')}
                </a>
              </p>
            </div>
          </section>
        </div>

        {err ? <div className="setup-err">{err}</div> : null}

        <footer className="setup-footer">
          <button className="btn primary" onClick={recheck} disabled={busy}>
            {busy ? t('Checking…') : t('I have set it - check again')}
          </button>
          <label className="setup-auto">
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
            {t('Check automatically every 5s')}
          </label>
          <a className="setup-docs" href={props.status.docs} target="_blank" rel="noreferrer">
            {t('Step-by-step deploy guide ↗')}
          </a>
        </footer>
      </main>

      <p className="setup-footnote">
        {t(
          'Why a secret? It is never written to the repository or D1. Cloudflare stores it encrypted and only your Worker can read it.',
        )}
      </p>
    </div>
  );
}