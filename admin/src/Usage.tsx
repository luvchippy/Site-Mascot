import { useEffect, useState } from 'react';
import { api, ApiError } from './api';
import type { UsageSummary, UsageWorkspace } from './types';
import { Card } from './ui';
import { useI18n } from './i18n';

/** Compact token / call counters: 1234 -> 1.2k, 1234567 -> 1.2M. / 紧凑数字。 */
export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e4) return `${(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
}

export function fmtMs(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
}

function StatTile(props: { value: string; label: string; tone?: 'ok' | 'warn' | 'err' }) {
  const { t } = useI18n();
  return (
    <div className="stat-tile">
      <div className={`stat-value${props.tone ? ' ' + props.tone : ''}`}>{props.value}</div>
      <div className="help">{t(props.label)}</div>
    </div>
  );
}

/**
 * Usage block: the numbers an operator actually asks about - how many model
 * calls, how many tokens, how many failed, and how long the model took.
 *
 * 用量区块：运营者真正关心的数字——调用了多少次模型、用了多少 Token、失败几次、
 * 模型平均多久回。
 */
export function UsageView(props: { data: UsageSummary | UsageWorkspace; showSites?: boolean }) {
  const { t } = useI18n();
  const d = props.data;
  const t0 = d.totals;
  const peak = Math.max(1, ...d.daily.map((x) => x.calls));
  const siteRows = 'sites' in d ? d.sites : null;

  return (
    <>
      <div className="stat-row">
        <StatTile value={fmtNum(t0.calls)} label="model calls" />
        <StatTile value={fmtNum(t0.totalTokens)} label="tokens" />
        <StatTile value={fmtNum(t0.failed)} label="failed calls" tone={t0.failed > 0 ? 'err' : undefined} />
        <StatTile value={fmtMs(t0.avgMs)} label="avg response" />
      </div>

      <div className="usage-bars" role="img" aria-label={t('daily model calls')}>
        {d.daily.length === 0 ? (
          <div className="help">{t('No model calls recorded yet.')}</div>
        ) : (
          d.daily.map((day) => (
            <div
              key={day.day}
              className="usage-bar"
              style={{ height: `${Math.max(4, Math.round((day.calls / peak) * 64))}px` }}
              title={`${day.day}: ${day.calls} calls, ${fmtNum(day.tokens)} tokens`}
            />
          ))
        )}
      </div>
      {d.daily.length ? (
        <div className="usage-axis">
          <span>{d.daily[0]?.day}</span>
          <span>{d.daily[d.daily.length - 1]?.day}</span>
        </div>
      ) : null}

      {d.byModel.length ? (
        <div className="usage-table">
          <div className="usage-row usage-head">
            <span>{t('Model')}</span>
            <span>{t('Kind')}</span>
            <span className="num">{t('Calls')}</span>
            <span className="num">{t('Tokens')}</span>
            <span className="num">{t('Avg')}</span>
          </div>
          {d.byModel.map((m) => (
            <div className="usage-row" key={`${m.providerKind}:${m.model}`}>
              <span className="mono">{m.model || '—'}</span>
              <span className="pill mute">{m.providerKind || '—'}</span>
              <span className="num">{fmtNum(m.calls)}</span>
              <span className="num">{fmtNum(m.tokens)}</span>
              <span className="num">{fmtMs(m.avgMs)}</span>
            </div>
          ))}
        </div>
      ) : null}

      {d.byProvider.some((p) => p.providerId) ? (
        <div className="usage-table" style={{ marginTop: 12 }}>
          <div className="usage-row usage-head">
            <span>{t('Provider')}</span>
            <span />
            <span className="num">{t('Calls')}</span>
            <span className="num">{t('Tokens')}</span>
            <span className="num">{t('Failed')}</span>
          </div>
          {d.byProvider.map((p) => (
            <div className="usage-row" key={p.providerId || 'inline'}>
              <span>{p.providerName || (p.providerId ? p.providerId : t('inline model'))}</span>
              <span />
              <span className="num">{fmtNum(p.calls)}</span>
              <span className="num">{fmtNum(p.tokens)}</span>
              <span className="num">{p.failed ? <b className="bad">{p.failed}</b> : '0'}</span>
            </div>
          ))}
        </div>
      ) : null}

      {props.showSites && siteRows && siteRows.length ? (
        <div className="usage-table" style={{ marginTop: 12 }}>
          <div className="usage-row usage-head">
            <span>{t('Mascot')}</span>
            <span />
            <span className="num">{t('Calls')}</span>
            <span className="num">{t('Tokens')}</span>
            <span className="num">{t('Failed')}</span>
          </div>
          {siteRows.map((s) => (
            <div className="usage-row" key={s.siteId}>
              <span>{s.siteName || s.siteId}</span>
              <span />
              <span className="num">{fmtNum(s.calls)}</span>
              <span className="num">{fmtNum(s.tokens)}</span>
              <span className="num">{s.failed ? <b className="bad">{s.failed}</b> : '0'}</span>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}

/** Standalone workspace usage page (sidebar entry "用量总览"). / 工作区级用量总览页。 */
export function UsageOverview(props: { notify: (m: string, err?: boolean) => void }) {
  const { t } = useI18n();
  const [data, setData] = useState<UsageWorkspace | null>(null);

  useEffect(() => {
    api
      .workspaceUsage(14)
      .then(setData)
      .catch((err) => props.notify(err instanceof ApiError ? err.message : t('Could not load usage'), true));
  }, []);

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{t('Usage')}</h1>
          <div className="sub">{t('Model calls and tokens across every mascot, last 14 days.')}</div>
        </div>
      </div>
      <div className="grid">
        {data ? (
          <Card title={t('Model usage')} hint={t('last 14 days, all mascots')}>
            <UsageView data={data} showSites />
          </Card>
        ) : (
          <div className="empty">{t('Loading…')}</div>
        )}
      </div>
    </>
  );
}
