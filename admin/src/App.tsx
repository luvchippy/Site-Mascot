import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';
import Login from './Login';
import Sites from './Sites';
import SiteView from './SiteView';
import { Toast } from './ui';

export interface Me {
  configured: boolean;
  adminUser: string;
  mock: boolean;
  ai: boolean;
}

type Route = { name: 'sites' } | { name: 'site'; id: string; tab: string };

function parseHash(): Route {
  const raw = location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean);
  if (parts[0] === 's' && parts[1]) return { name: 'site', id: parts[1], tab: parts[2] || 'assistant' };
  return { name: 'sites' };
}

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [booting, setBooting] = useState(true);
  const [route, setRoute] = useState<Route>(parseHash);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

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
      const res = await api.me();
      setMe(res);
    } catch (err) {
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
      next.name === 'sites' ? '#/' : `#/s/${next.id}/${next.tab}`;
    setRoute(next);
  };

  if (booting) return <div className="empty">Loading console…</div>;

  if (!me) {
    return (
      <>
        <Login
          onDone={async () => {
            await refreshMe();
            notify('Signed in');
          }}
        />
        <Toast msg={toast?.msg ?? null} err={toast?.err} />
      </>
    );
  }

  return (
    <div className="shell">
      <aside className="side">
        <div className="brandmark">
          <div className="glyph">🛎️</div>
          <div>
            <div className="word">noclerk</div>
          </div>
          <div className="ver">v0.1</div>
        </div>

        <nav className="sidenav">
          <button className={route.name === 'sites' ? 'on' : ''} onClick={() => go({ name: 'sites' })}>
            <span>◧</span> Websites
          </button>
          {route.name === 'site' ? (
            <>
              <div className="sep" />
              {[
                ['assistant', 'Assistant'],
                ['look', 'Look & feel'],
                ['knowledge', 'Knowledge'],
                ['faqs', 'FAQ'],
                ['model', 'Model'],
                ['embed', 'Embed'],
                ['api', 'API & plugins'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  className={route.tab === key ? 'on' : ''}
                  onClick={() => go({ name: 'site', id: route.id, tab: key })}
                >
                  <span>·</span> {label}
                </button>
              ))}
            </>
          ) : null}
        </nav>

        <div className="side-footer">
          <div>
            {me.ai ? <span className="pill ok">Workers AI ready</span> : <span className="pill warn">No AI binding</span>}
          </div>
          {me.mock ? <div className="pill mute">mock mode</div> : null}
          <a href="https://github.com/luvchippy/noclerk" target="_blank" rel="noreferrer">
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
            Sign out
          </a>
        </div>
      </aside>

      <main className="main">
        {route.name === 'sites' ? (
          <Sites
            onOpen={(id) => go({ name: 'site', id, tab: 'assistant' })}
            notify={notify}
          />
        ) : (
          <SiteView
            key={route.id}
            id={route.id}
            tab={route.tab}
            me={me}
            onTab={(tab) => go({ name: 'site', id: route.id, tab })}
            onBack={() => go({ name: 'sites' })}
            notify={notify}
          />
        )}
      </main>

      <Toast msg={toast?.msg ?? null} err={toast?.err} />
    </div>
  );
}