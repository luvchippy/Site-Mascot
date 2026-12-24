import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';
import Login from './Login';
import Mascots from './Mascots';
import Providers from './Providers';
import Setup from './Setup';
import FirstRun, { markWelcomeSeen, welcomeSeen } from './FirstRun';
import SiteView from './SiteView';
import { UsageOverview } from './Usage';
import { Toast } from './ui';
import { useI18n } from './i18n';
import { useTheme } from './theme';
import type { SetupStatus } from './types';

export interface Me {
  configured: boolean;
  adminUser: string;
  mock: boolean;
  ai: boolean;
}

type Route =
  | { name: 'mascots' }
  | { name: 'providers' }
  | { name: 'usage' }
  | { name: 'site'; id: string; tab: string };

const DOCS = 'https://luvchippy.github.io/Site-Mascot/docs/';

function parseHash(): Route {
  const raw = location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean);
  if (parts[0] === 's' && parts[1]) return { name: 'site', id: parts[1], tab: parts[2] || 'assistant' };
  if (parts[0] === 'providers') return { name: 'providers' };
  if (parts[0] === 'usage') return { name: 'usage' };
  return { name: 'mascots' };
}

/**
 * Full-screen boot state; avoids a white flash before we know what to show.
 * 全屏启动态：在还不知道该显示配置页还是登录页之前，先别让屏幕白一下。
 */
function BootScreen() {
  const { t } = useI18n();
  return (
    <div className="boot-screen">
      <div className="boot-logo">🎀</div>
      <div className="boot-spinner" />
      <div className="boot-text">{t('Loading console…')}</div>
    </div>
  );
}

export default function App() {
  const { lang, setLang, t } = useI18n();
  const [me, setMe] = useState<Me | null>(null);
  const [setup, setSetup] = useState<SetupStatus | null>(null);
  const [booting, setBooting] = useState(true);
  // Set when /api/setup itself cannot be reached (bad route, cold start, wrong
  // proxy). We must not fall through to the login form in that case: it would
  // look like a wrong password instead of "the Worker is down".
  // /api/setup 本身打不通时（路由错、冷启动、反向代理）置位。这时不能落到登录页，
  // 否则看起来像「密码错了」，其实是「Worker 挂了」。
  const [bootError, setBootError] = useState(false);
  // First run only: show the short "what is this" intro before the deployment
  // check. Read once, synchronously, so the first paint does not flicker.
  // 只在首次运行时：先给一个简短的「这是什么」介绍，再进部署自检。
  // 同步读一次，避免首屏闪一下。
  const [showWelcome, setShowWelcome] = useState(() => !welcomeSeen());
  const [route, setRoute] = useState<Route>(parseHash);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);
  const { theme, toggle } = useTheme();

  const notify = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      setMe(await api.me());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setMe(null);
    } finally {
      setBooting(false);
    }
  }, []);

  const refreshSetup = useCallback(async (): Promise<SetupStatus | null> => {
    try {
      const next = await api.setup();
      setSetup(next);
      return next;
    } catch {
      // The Worker may be temporarily unreachable (cold start, bad route).
      // Show the setup screen with a retry instead of a blank page.
      // 冷启动或路由异常时不要白屏，停在配置页让用户重试。
      setSetup(null);
      setBootError(true);
      return null;
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const status = await refreshSetup();
      if (status?.ready) await refreshMe();
      else setBooting(false);
    })();
  }, [refreshSetup, refreshMe]);

  const recheckSetup = useCallback(async () => {
    const status = await refreshSetup();
    if (status?.ready) await refreshMe();
  }, [refreshSetup, refreshMe]);

  const go = (next: Route) => {
    location.hash =
      next.name === 'mascots'
        ? '#/'
        : next.name === 'providers'
          ? '#/providers'
          : next.name === 'usage'
            ? '#/usage'
            : `#/s/${next.id}/${next.tab}`;
    setRoute(next);
  };

  if (booting) return <BootScreen />;

  if (bootError && !setup) {
    return (
      <div className="boot-screen">
        <div className="boot-logo">🎀</div>
        <div className="boot-text" style={{ maxWidth: 460, textAlign: 'center' }}>
          {t('The Worker did not answer.')}
          <br />
          <span style={{ opacity: 0.7, fontSize: 13 }}>
            {t('Check that the Worker is deployed and the domain is reachable, then retry.')}
          </span>
        </div>
        <button
          className="btn primary"
          onClick={() => {
            setBootError(false);
            setBooting(true);
            void (async () => {
              const status = await refreshSetup();
              if (status?.ready) await refreshMe();
              setBooting(false);
            })();
          }}
        >
          {t('Retry')}
        </button>
      </div>
    );
  }

  // First run: the Worker is up but still missing a required secret.
  // 首次运行：Worker 已上线，但还缺必填密钥。
  if (setup && !setup.ready) {
    if (showWelcome) {
      return (
        <FirstRun
          onStart={() => {
            markWelcomeSeen();
            setShowWelcome(false);
          }}
          onSkip={() => {
            markWelcomeSeen();
            setShowWelcome(false);
          }}
        />
      );
    }
    return (
      <Setup
        status={setup}
        onReady={recheckSetup}
        onRecheck={async () => {
          await refreshSetup();
        }}
      />
    );
  }

  if (!me) {
    return (
      <>
        <Login
          onDone={async () => {
            await refreshMe();
            notify(t('Signed in'));
          }}
        />
        <Toast msg={toast?.msg ?? null} err={toast?.err} />
      </>
    );
  }

  const tabs: [string, string][] = [
    // Route key -> English label. The label goes through t() before rendering.
    // This sidebar is the single navigation: the site view no longer repeats it
    // as an in-page tab bar.
    // 路由 key -> 英文标签，渲染时统一过 t() 转成当前语言。
    // 侧边栏是唯一的导航：站内页面不再重复渲染一排标签。
    ['assistant', 'Assistant'],
    ['questions', 'Questions'],
    ['usage', 'Usage'],
    ['visitors', 'Visitors'],
    ['look', 'Look & feel'],
    ['knowledge', 'Knowledge'],
    ['faqs', 'FAQ'],
    ['provider', 'Provider'],
    ['embed', 'Embed'],
    ['api', 'API & plugins'],
  ];

  return (
    <div className="shell">
      <aside className="side">
        <div className="brandmark">
          <div className="glyph">🎀</div>
          <div>
            <div className="word">Site-Mascot</div>
          </div>
          <div className="ver">v0.3.2</div>
        </div>

        <div className="side-controls">
          <button className="side-chip" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} title={t('Language')}>
            🌏 {lang === 'zh' ? '中文' : 'EN'}
          </button>
          <button className="side-chip" onClick={toggle} title={t('Theme')}>
            {theme === 'dark' ? `☀️ ${t('Light')}` : `🌙 ${t('Dark')}`}
          </button>
          {/* On phones the sidebar footer (which holds Sign out) is hidden, so
            * the same action lives here. / 手机端侧栏底部（退出登录在那儿）会被
            * 隐藏，所以这里补一个同样的入口。 */}
          <button
            className="side-chip only-mobile"
            onClick={async () => {
              await api.logout().catch(() => {});
              setMe(null);
            }}
          >
            ⎋ {t('Sign out')}
          </button>
        </div>

        <nav className="sidenav">
          <div className="label">{t('Workspace')}</div>
          <button className={route.name === 'mascots' ? 'on' : ''} onClick={() => go({ name: 'mascots' })}>
            <span>🎭</span> {t('Mascots')}
          </button>
          <button className={route.name === 'providers' ? 'on' : ''} onClick={() => go({ name: 'providers' })}>
            <span>🧠</span> {t('AI providers')}
          </button>
          <button className={route.name === 'usage' ? 'on' : ''} onClick={() => go({ name: 'usage' })}>
            <span>📊</span> {t('Usage')}
          </button>

          {route.name === 'site' ? (
            <>
              <div className="sep" />
              <div className="label">{t('This mascot')}</div>
              {tabs.map(([key, label]) => (
                <button
                  key={key}
                  className={route.tab === key ? 'on' : ''}
                  onClick={() => go({ name: 'site', id: route.id, tab: key })}
                >
                  <span>·</span> {t(label)}
                </button>
              ))}
            </>
          ) : null}
        </nav>

        <div className="side-footer">
          <div className="row" style={{ gap: 6 }}>
            {/* Workers AI is optional; an OpenAI-compatible provider is just as
              * valid. A yellow "No AI binding" pill on first run read as an
              * error, so it is neutral now. / Workers AI 是可选的，用 OpenAI 兼容
              * 提供商完全一样能跑。首进控制台就一个黄色「未绑定 Workers AI」，
              * 读起来像报错，所以改成中性色。 */}
            {me.ai ? (
              <span className="pill ok">Workers AI</span>
            ) : (
              <span className="pill mute" title={t('Optional - any OpenAI-compatible provider works')}>
                {t('Workers AI off')}
              </span>
            )}
            {me.mock ? <span className="pill mute">{t('mock')}</span> : null}
          </div>
          <a href={DOCS} target="_blank" rel="noreferrer">
            {t('Deployment docs ↗')}
          </a>
          <a href="https://github.com/luvchippy/Site-Mascot" target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
          <a
            href="#/"
            onClick={async (e) => {
              e.preventDefault();
              await api.logout().catch(() => {});
              setMe(null);
            }}
          >
            {t('Sign out')}
          </a>
        </div>
      </aside>

      <main className="main">
        {route.name === 'mascots' ? (
          <Mascots
            onOpen={(id) => go({ name: 'site', id, tab: 'assistant' })}
            onOpenTab={(id, tab) => go({ name: 'site', id, tab })}
            notify={notify}
          />
        ) : route.name === 'providers' ? (
          <Providers
            notify={notify}
            onOpenMascots={() => go({ name: 'mascots' })}
          />
        ) : route.name === 'usage' ? (
          <UsageOverview notify={notify} />
        ) : (
          <SiteView
            key={route.id}
            id={route.id}
            tab={route.tab}
            me={me}
            onBack={() => go({ name: 'mascots' })}
            notify={notify}
          />
        )}
      </main>

      <Toast msg={toast?.msg ?? null} err={toast?.err} />
    </div>
  );
}