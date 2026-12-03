import { useState, type FormEvent } from 'react';
import { api, ApiError } from './api';
import { useI18n } from './i18n';
import { useTheme } from './theme';

export default function Login(props: { onDone: () => void | Promise<void> }) {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const [user, setUser] = useState('admin');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api.login(user.trim(), pass);
      await props.onDone();
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Could not sign in.');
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
          <label>{t('Password')}</label>
          <input
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            autoComplete="current-password"
            autoFocus
          />
          <div className="help">
            {t('Set with')} <span className="kbd">wrangler secret put ADMIN_PASSWORD</span>
          </div>
        </div>

        {err ? <div style={{ color: 'var(--err)', fontSize: 13 }}>{err}</div> : null}

        <button className="btn primary" type="submit" disabled={busy || !pass}>
          {busy ? t('Signing in…') : t('Sign in')}
        </button>
      </form>
    </div>
  );
}