import { useState, type FormEvent } from 'react';
import { api, ApiError } from './api';
import { useI18n } from './i18n';
import { useTheme } from './theme';

/**
 * Sign-in page. On desktop it is a two-pane layout (story on the left, form on
 * the right) so a 1920px screen does not look like an empty room with a tiny
 * card in the middle. On phones the story collapses and the form takes over.
 *
 * 登录页。桌面端为两栏：左侧品牌故事、右侧登录表单，避免 1920 宽的屏幕中间
 * 只有一张小卡片、四周全是空白；手机端收起故事区，只留表单。
 */
export default function Login(props: { onDone: () => void | Promise<void> }) {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const [user, setUser] = useState('admin');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Shown as plain text only while the eye is on; helps catch a bad paste on a
  // phone without deleting the whole value first.
  // 只有点眼睛时才显示明文，手机上粘错一位不用整段删掉重来。
  const [reveal, setReveal] = useState(false);
  const [pasted, setPasted] = useState(false);

  /**
   * Best-effort clipboard read. Chrome/Safari require a user gesture and may
   * ask for permission once; when the API is unavailable (or the page is not a
   * secure context) we just tell the user to long-press instead.
   *
   * 尽力读取剪贴板。Chrome/Safari 要求用户手势，可能弹一次授权；API 不可用
   * （或页面不是安全上下文）时，就提示用户长按输入框手动粘贴。
   */
  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        setErr(t('Clipboard is empty.'));
        return;
      }
      setPass(text.trim());
      setReveal(true);
      setPasted(true);
      window.setTimeout(() => setPasted(false), 1600);
    } catch {
      setErr(t('The browser blocked clipboard access - long-press the password field and choose Paste.'));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api.login(user.trim(), pass);
      await props.onDone();
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.status === 401
            ? t('Wrong username or password.')
            : error.status === 429
              ? t('Too many attempts. Wait a minute and try again.')
              : error.message
          : t('Could not sign in.');
      setErr(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-controls">
        <button className="theme-toggle" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}>
          🌏 {lang === 'zh' ? '中文' : 'EN'}
        </button>
        <button className="theme-toggle" onClick={toggle}>
          {theme === 'dark' ? `☀️ ${t('Light')}` : `🌙 ${t('Dark')}`}
        </button>
      </div>

      <div className="login-stage">
        <section className="login-story">
          <div className="login-brand">
            <span className="setup-logo">🎀</span>
            <span>Site-Mascot</span>
          </div>
          <h1>{t('Your website, with a concierge who never sleeps')}</h1>
          <p className="login-lede">
            {t(
              'A mascot-shaped AI guide that answers from your own pages, speaks the visitor’s language, and hands the conversation to you when it matters.',
            )}
          </p>
          <ul className="login-points">
            <li>
              <span>📚</span>
              <div>
                <b>{t('Grounded in your content')}</b>
                <span>{t('Answers come from the pages and FAQs you add - with sources.')}</span>
              </div>
            </li>
            <li>
              <span>🌏</span>
              <div>
                <b>{t('Any language, automatically')}</b>
                <span>{t('Replies follow whatever language the visitor writes in.')}</span>
              </div>
            </li>
            <li>
              <span>🧠</span>
              <div>
                <b>{t('Your model, your key')}</b>
                <span>{t('Workers AI, Zhipu, DeepSeek, OpenAI, Groq or a local Ollama endpoint.')}</span>
              </div>
            </li>
          </ul>
          <div className="login-bubbles" aria-hidden="true">
            <div className="hero-bubble">
              <span className="hero-avatar">🎀</span>
              <div>
                <b>{t('Where is the pricing page?')}</b>
                <span>{t('Right here - it is the second link in the footer →')}</span>
              </div>
            </div>
            <div className="hero-bubble alt">
              <div>
                <b>{t('Can I talk to a person?')}</b>
                <span>{t('Of course - leaving a message for the owner now.')}</span>
              </div>
            </div>
          </div>
        </section>

        <form className="card login-card" onSubmit={submit}>
          <div style={{ display: 'grid', gap: 8 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'linear-gradient(140deg,#6366f1,#22d3ee)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 18,
              }}
            >
              🎀
            </div>
            <h1 style={{ fontSize: 22 }}>{t('Site-Mascot console')}</h1>
            <p>{t('Sign in with the credentials from your Worker secrets.')}</p>
          </div>

          <div className="field">
            <label>{t('Username')}</label>
            <input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" />
          </div>
          <div className="field">
            <label htmlFor="sm-pass">{t('Password')}</label>
            <div className="pass-wrap">
              <input
                id="sm-pass"
                type={reveal ? 'text' : 'password'}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                autoComplete="current-password"
                autoFocus
                // Mobile keyboards love to capitalize or autocorrect secrets.
                // 手机键盘会给密钥自动首字母大写或纠错，全部关掉。
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <button
                type="button"
                className="pass-eye"
                onClick={() => setReveal((v) => !v)}
                aria-label={t(reveal ? 'Hide password' : 'Show password')}
                title={t(reveal ? 'Hide password' : 'Show password')}
              >
                {reveal ? '🙈' : '👁'}
              </button>
            </div>
            <div className="login-paste">
              <button type="button" className="btn sm" onClick={pasteFromClipboard}>
                {t('Paste')}
              </button>
              <span className="help">
                {t('or long-press the field and choose Paste. Show the password to check it.')}
              </span>
            </div>
            <div className="help">
              {t('Set with')} <span className="kbd">wrangler secret put ADMIN_PASSWORD</span>
            </div>
          </div>

          {err ? <div style={{ color: 'var(--err)', fontSize: 13 }}>{err}</div> : null}

          {/* The usual cause of "wrong password" here is a password that was set
            * once, weeks ago, in another tab. Point at the fix instead of leaving
            * the user stuck at a 401. / 这里报「密码不对」最常见的原因，是几周前
            * 在另一个标签页里设过又忘了。直接告诉他去哪改，别让人卡在 401。 */}
          <details className="login-help">
            <summary>{t('Forgot it?')}</summary>
            <p>
              {t(
                'ADMIN_PASSWORD is a Worker secret - it is not stored in this app and cannot be recovered here. Set a new one in Cloudflare: Workers & Pages → this Worker → Settings → Variables and Secrets → ADMIN_PASSWORD → Edit.',
              )}
            </p>
            <p>
              <a href="https://dash.cloudflare.com/?to=/:account/workers-and-pages" target="_blank" rel="noreferrer">
                {t('Open Cloudflare ↗')}
              </a>
              <span> · </span>
              <a href="https://luvchippy.github.io/Site-Mascot/docs/#variables" target="_blank" rel="noreferrer">
                {t('Variables & secrets guide ↗')}
              </a>
            </p>
          </details>

          <button className="btn primary" type="submit" disabled={busy || !pass}>
            {busy ? t('Signing in…') : t('Sign in')}
          </button>

          <div className="login-foot">
            <a href="/welcome" target="_blank" rel="noreferrer">
              {t('What is Site-Mascot? ↗')}
            </a>
          </div>
        </form>
      </div>

      {/* A quiet footer gives the wide-screen layout a floor instead of letting
        * the card float in a big empty field. / 一条安静的页脚给宽屏一个「地面」，
        * 免得卡片漂在一大片空白里。 */}
      <footer className="login-shell-foot">
        <a href="https://github.com/luvchippy/Site-Mascot" target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
        <span>·</span>
        <a href="https://luvchippy.github.io/Site-Mascot/docs/" target="_blank" rel="noreferrer">
          {t('Deployment docs ↗')}
        </a>
        <span>·</span>
        <a href="/welcome" target="_blank" rel="noreferrer">
          {t('What is Site-Mascot? ↗')}
        </a>
      </footer>
    </div>
  );
}