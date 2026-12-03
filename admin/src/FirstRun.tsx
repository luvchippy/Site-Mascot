import { useI18n } from './i18n';
import { useTheme } from './theme';

/**
 * First-run welcome screen (the "30 second" intro).
 *
 * 首次部署后的欢迎页（30 秒版）。
 *
 * Order of screens on a fresh deploy: welcome → deployment check → sign in →
 * console. The welcome page exists because the deployment check screen is
 * accurate but dry: a brand new user needs to know what the thing *is* before
 * being asked to go set a secret in another tab.
 *
 * 全新部署后的页面顺序：欢迎页 → 部署自检 → 登录 → 控制台。之所以有欢迎页，
 * 是因为自检页虽然准确但很干：第一次来的人得先知道「这是什么」，
 * 再被要求切到另一个标签页去设密钥。
 *
 * It is skipped when the Worker is already configured, and can be dismissed with
 * "skip" - the flag lives in localStorage so the check page is never a dead end.
 *
 * Worker 已配置好时不会出现；点「跳过」也能直接进自检页（标记存在 localStorage）。
 */
export const WELCOME_KEY = 'sm-welcome-done';

export function welcomeSeen(): boolean {
  try {
    return localStorage.getItem(WELCOME_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeSeen(): void {
  try {
    localStorage.setItem(WELCOME_KEY, '1');
  } catch {
    // Private mode / blocked storage: just show it again next time.
    // 隐私模式或存储被禁：下次再显示一次就好。
  }
}

export default function FirstRun(props: { onStart: () => void; onSkip: () => void }) {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();

  const steps: [string, string, string][] = [
    ['1', t('Deploy the Worker'), t('One click, or one command. The D1 database is created and bound for you.')],
    ['2', t('Set one password'), t('ADMIN_PASSWORD is the only secret you type. Everything else has a default.')],
    ['3', t('Teach her your site'), t('Paste an LLM key, add pages or FAQs, drop one script tag on your site.')],
  ];

  return (
    <div className="firstrun-shell">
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

      <main className="firstrun-card">
        <div className="firstrun-eyebrow">{t('Deployment succeeded')}</div>
        <h1 className="firstrun-title">
          {t('Your website now has a concierge who never sleeps')}
        </h1>
        <p className="firstrun-lede">
          {t(
            'A mascot that answers visitors from your own pages, in whatever language they write in, and hands the conversation to you when it matters. Still one Worker, still your own key.',
          )}
        </p>

        <ul className="firstrun-features">
          <li>
            <span className="ic">📚</span>
            <div>
              <b>{t('Answers only from your content')}</b>
              <span>{t('Pages and FAQs you add, with sources on every reply.')}</span>
            </div>
          </li>
          <li>
            <span className="ic">🌏</span>
            <div>
              <b>{t('Speaks the visitor’s language')}</b>
              <span>{t('No translation files, no per-language setup.')}</span>
            </div>
          </li>
          <li>
            <span className="ic">🧠</span>
            <div>
              <b>{t('Your model, your key')}</b>
              <span>{t('Workers AI, DeepSeek, Zhipu, OpenAI, Groq or Ollama.')}</span>
            </div>
          </li>
        </ul>

        <ol className="firstrun-steps">
          {steps.map(([num, title, body]) => (
            <li key={num}>
              <span className="num">{num}</span>
              <div>
                <b>{title}</b>
                <span>{body}</span>
              </div>
            </li>
          ))}
        </ol>

        <div className="firstrun-actions">
          <button className="btn primary lg" onClick={props.onStart}>
            {t('Start the 2-minute setup')} →
          </button>
          <button className="btn ghost" onClick={props.onSkip}>
            {t('Skip the intro')}
          </button>
        </div>

        <p className="firstrun-note">
          {t('Only you can open the console. It is protected by a Worker secret you set next.')}
        </p>
      </main>

      <p className="setup-footnote">
        <a href="https://github.com/luvchippy/Site-Mascot" target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
        <span> · </span>
        <a href="https://luvchippy.github.io/Site-Mascot/docs/" target="_blank" rel="noreferrer">
          {t('Step-by-step deploy guide ↗')}
        </a>
      </p>
    </div>
  );
}
