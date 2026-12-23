import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError } from './api';
import type { SiteBundle, SiteConfig } from './types';
import type { Me } from './App';
import { Btn } from './ui';
import { useI18n } from './i18n';
import AssistantTab from './tabs/Assistant';
import LookTab from './tabs/Look';
import KnowledgeTab from './tabs/Knowledge';
import FaqTab from './tabs/Faq';
import ProviderTab from './tabs/ProviderTab';
import EmbedTab from './tabs/Embed';
import ApiTab from './tabs/Api';
import QuestionsTab from './tabs/Questions';
import { UsageView } from './Usage';

export interface TabProps {
  site: SiteBundle['site'];
  cfg: SiteConfig;
  bundle: SiteBundle;
  set: <G extends keyof SiteConfig>(group: G, patch: Partial<SiteConfig[G]>) => void;
  reload: () => Promise<void>;
  notify: (m: string, err?: boolean) => void;
  me: Me;
  meta: { name: string; origin: string; setName: (v: string) => void; setOrigin: (v: string) => void };
  onDeleted?: () => void;
}

const TABS: { key: string; label: string; render: (p: TabProps) => ReactNode }[] = [
  { key: 'assistant', label: 'Assistant', render: (p) => <AssistantTab {...p} /> },
  { key: 'questions', label: 'Questions', render: (p) => <QuestionsTab siteId={p.site.id} notify={p.notify} /> },
  { key: 'usage', label: 'Usage', render: (p) => <UsageTab siteId={p.site.id} /> },
  { key: 'look', label: 'Look & feel', render: (p) => <LookTab {...p} /> },
  { key: 'knowledge', label: 'Knowledge', render: (p) => <KnowledgeTab {...p} /> },
  { key: 'faqs', label: 'FAQ', render: (p) => <FaqTab {...p} /> },
  { key: 'provider', label: 'Provider', render: (p) => <ProviderTab {...p} /> },
  { key: 'embed', label: 'Embed', render: (p) => <EmbedTab {...p} /> },
  { key: 'api', label: 'API & plugins', render: (p) => <ApiTab {...p} /> },
];

function UsageTab(props: { siteId: string }) {
  const { t } = useI18n();
  const [data, setData] = useState<import('./types').UsageSummary | null>(null);
  useEffect(() => {
    api.usage(props.siteId, 14).then(setData).catch(() => setData(null));
  }, [props.siteId]);
  return (
    <>
      {data ? (
        <div className="card"><div className="card-head"><h3>{t('Usage')}</h3><span className="hint">{t('last 14 days for this mascot')}</span></div><div className="card-body"><UsageView data={data} /></div></div>
      ) : (
        <div className="empty">{t('Loading…')}</div>
      )}
    </>
  );
}

export default function SiteView(props: {
  id: string;
  tab: string;
  me: Me;
  onTab: (tab: string) => void;
  onBack: () => void;
  notify: (m: string, err?: boolean) => void;
}) {
  const [bundle, setBundle] = useState<SiteBundle | null>(null);
  const { t } = useI18n();
  const [cfg, setCfg] = useState<SiteConfig | null>(null);
  const [name, setName] = useState('');
  const [origin, setOrigin] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  // Bumped after every save and reload; it ends up in the iframe URL as `&v=` so
  // the preview refetches the config instead of showing a cached frame.
  // 每次保存或手动刷新都会自增，最终拼进 iframe 地址的 `&v=`，
  // 好让预览页重新拉配置，而不是显示浏览器缓存里的旧画面。
  const [previewNonce, setPreviewNonce] = useState(0);

  const reload = useCallback(async () => {
    try {
      const res = await api.site(props.id);
      setBundle(res);
      setCfg(res.site.config);
      setName(res.site.name);
      setOrigin(res.site.origin);
      setDirty(false);
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Could not load this site'), true);
    }
  }, [props.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const set = useCallback(<G extends keyof SiteConfig>(group: G, patch: Partial<SiteConfig[G]>) => {
    setCfg((prev) => (prev ? { ...prev, [group]: { ...prev[group], ...patch } } : prev));
    setDirty(true);
  }, []);

  async function save() {
    if (!cfg) return;
    setSaving(true);
    try {
      await api.saveSite(props.id, { name, origin, config: cfg });
      setDirty(false);
      setPreviewNonce((n) => n + 1);
      await reload();
      props.notify(t('Saved'));
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Save failed'), true);
    } finally {
      setSaving(false);
    }
  }

  const previewUrl = useMemo(() => {
    if (!bundle) return '';
    const theme = cfg?.brand.theme === 'dark' ? 'dark' : 'light';
    return `/preview?key=${encodeURIComponent(bundle.site.public_key)}&theme=${theme}&v=${previewNonce}`;
  }, [bundle, cfg?.brand.theme, previewNonce]);

  if (!bundle || !cfg) return <div className="empty">{t('Loading…')}</div>;

  const current = TABS.find((t) => t.key === props.tab) ?? TABS[0];
  const tabProps: TabProps = {
    site: bundle.site,
    cfg,
    bundle,
    set,
    reload,
    notify: props.notify,
    me: props.me,
    meta: { name, origin, setName, setOrigin },
    onDeleted: props.onBack,
  };

  return (
    <>
      <div className="topbar">
        <Btn kind="ghost" onClick={props.onBack}>
          ←
        </Btn>
        <div>
          <h1>{name || t('Untitled site')}</h1>
          <div className="sub">
            <span className="kbd">{bundle.site.public_key}</span>
          </div>
        </div>
        <div className="spacer" />
        {dirty ? <span className="pill warn">{t('unsaved')}</span> : <span className="pill ok">{t('saved')}</span>}
        <Btn kind="primary" onClick={save} disabled={saving || !dirty}>
          {saving ? t('Saving…') : t('Save changes')}
        </Btn>
      </div>

      <div className="tabs">
        {TABS.map((tab) => (
          <button key={tab.key} className={tab.key === current.key ? 'on' : ''} onClick={() => props.onTab(tab.key)}>
            {t(tab.label)}
          </button>
        ))}
      </div>

      <div className="grid split split-400">
        <div className="grid" style={{ gap: 14 }}>
          {current.render(tabProps)}
        </div>

        <div className="preview-wrap">
          <div className="preview-bar">
            <span>{t('Live preview')}</span>
            <span className="right" style={{ display: 'flex', gap: 6 }}>
              <Btn size="sm" onClick={() => setPreviewNonce((n) => n + 1)}>
                Reload
              </Btn>
            </span>
          </div>
          <iframe key={previewUrl} className="preview-frame" src={previewUrl} title="preview" />
          <div className="help" style={{ marginTop: 8 }}>
            {t('Hover the edge of the frame - the clerk peeks out. Save to see config changes.')}
          </div>
        </div>
      </div>
    </>
  );
}