import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';
import Login from './Login';
import Mascots from './Mascots';
import Providers from './Providers';
import SiteView from './SiteView';
import { Toast } from './ui';
import { useI18n } from './i18n';
import { useTheme } from './theme';

export interface Me {
  configured: boolean;
  adminUser: string;
  mock: boolean;
  ai: boolean;
}

type Route = { name: 'mascots' } | { name: 'providers' } | { name: 'site'; id: string; tab: string };

const DOCS = 'https://luvchippy.github.io/Site-Mascot/docs/';

function parseHash(): Route {
  const raw = location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean);
  if (parts[0] === 's' && parts[1]) return { name: 'site', id: parts[1], tab: parts[2] || 'assistant' };
  if (parts[0] === 'providers') return { name: 'providers' };
  return { name: 'mascots' };
}

function SetupNotice(props: { message: string }) {
  const { t } = useI18n();
  return (
    <div className="main" style={{ maxWidth: 720, margin: '60px auto' }}>
      <div className="notice">
        <h3>{t('Almost there - this Worker has no database yet')}</h3>
        <p>{props.message}</p>
        <ol>
          <li>
            <code>npx wrangler d1 create site-mascot</code> · or Storage &amp; Databases → D1 in the dashboard
          </li>
          <li>
            paste the id into <code>wrangler.jsonc</code> and uncomment <code>d1_databases</code>
          </li>
          <li>
            <code>npm run db:remote</code>
          </li>
          <li>redeploy, then reload this page</li>
        </ol>
        <div className="row" style={{ marginTop: 6 }}>
          <a className="btn primary" href={DOCS} target="_blank" rel="noreferrer">
            {t('Read the deployment guide')}
          </a>
          <button className="btn" onClick={() => location.reload()}>
            {t('Reload')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { lang, setLang, t } = useI18n();
  const [me, setMe] = useState<Me | null>(null);
  const [booting, setBooting] = useState(true);
  const [setupIssue, setSetupIssue] = useState<string | null>(null);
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
      setSetupIssue(null);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'database_not_configured') setSetupIssue(err.message);
      if (err instanceof ApiError && err.status === 401) setMe(null);
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const go = (next: Route) => {
    location.hash =
      next.name === 'mascots' ? '#/' : next.name === 'providers' ? '#/providers' : `#/s/${next.id}/${next.tab}`;
    setRoute(next);
  };

  if (booting) return <div className="empty">{t('Loading console…')}</div>;
  if (setupIssue) return <SetupNotice message={setupIssue} />;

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
    ['assistant', 'Assistant'],
    ['look', 'Look & feel'],
    ['provider', 'Provider'],
    ['knowledge', 'Knowledge'],
    ['faqs', 'FAQ'],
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
          <div className="ver">v0.2</div>
        </div>

        <div className="side-controls">
          <button className="side-chip" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} title={t('Language')}>
            🌏 {lang === 'zh' ? '中文' : 'EN'}
          </button>
          <button className="side-chip" onClick={toggle} title={t('Theme')}>
            {theme === 'dark' ? `☀️ ${t('Light')}` : `🌙 ${t('Dark')}`}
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
            {me.ai ? <span className="pill ok">Workers AI</span> : <span className="pill warn">no AI binding</span>}
            {me.mock ? <span className="pill mute">mock</span> : null}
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
            notify={notify}
            theme={theme}
            onToggleTheme={toggle}
          />
        ) : route.name === 'providers' ? (
          <Providers
            notify={notify}
            onOpenMascots={() => go({ name: 'mascots' })}
            theme={theme}
            onToggleTheme={toggle}
          />
        ) : (
          <SiteView
            key={route.id}
            id={route.id}
            tab={route.tab}
            me={me}
            onTab={(tab) => go({ name: 'site', id: route.id, tab })}
            onBack={() => go({ name: 'mascots' })}
            notify={notify}
          />
        )}
      </main>

      <Toast msg={toast?.msg ?? null} err={toast?.err} />
    </div>
  );
}