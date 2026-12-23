import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import type { ConversationMessage, ConversationSummary } from '../types';
import { Btn, Card, Text } from '../ui';
import { useI18n } from '../i18n';

/**
 * 0.3 "Visitors" tab: the visitor log. Every conversation the mascot had on the
 * upstream site, newest first, expandable to the full transcript. This is the
 * raw material behind the Questions and Usage tabs.
 *
 * 0.3「访客」标签页：访客记录。站娘在上游站点上的每一次会话，最新的在前，
 * 点开就是完整对话。它也是「问题」和「用量」两个标签页背后的原始材料。
 */
export default function VisitorsTab(props: { siteId: string; notify: (m: string, err?: boolean) => void }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<ConversationSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<ConversationMessage[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (q = query) => {
    try {
      const res = await api.conversations(props.siteId, q);
      setRows(res.conversations);
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Could not load visitors'), true);
      setRows([]);
    }
  }, [props.siteId, query]);

  useEffect(() => {
    void load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.siteId]);

  async function toggle(session: string) {
    if (open === session) {
      setOpen(null);
      setTranscript(null);
      return;
    }
    setOpen(session);
    setTranscript(null);
    try {
      const res = await api.conversation(props.siteId, session);
      setTranscript(res.messages);
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Could not load this conversation'), true);
      setTranscript([]);
    }
  }

  async function remove(session: string) {
    setBusy(session);
    try {
      await api.deleteConversation(props.siteId, session);
      setRows((prev) => (prev ? prev.filter((r) => r.session !== session) : prev));
      if (open === session) {
        setOpen(null);
        setTranscript(null);
      }
      props.notify(t('Conversation deleted'));
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Could not delete'), true);
    } finally {
      setBusy(null);
    }
  }

  function sourceTitles(raw: string): string[] {
    try {
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.map((s) => s?.title).filter((x): x is string => typeof x === 'string' && x.length > 0);
    } catch {
      return [];
    }
  }

  return (
    <>
      <div className="row wrap" style={{ gap: 10 }}>
        <div style={{ minWidth: 220, flex: 1 }}>
          <Text value={query} onChange={setQuery} placeholder="Search conversations…" />
        </div>
        <Btn size="sm" onClick={() => load(query)}>
          {t('Search')}
        </Btn>
        <span className="help">{t('Every visitor conversation on your site, newest first.')}</span>
      </div>

      <Card
        title={t('Visitor conversations')}
        hint={rows ? t('{n} conversations').replace('{n}', String(rows.length)) : t('loading…')}
      >
        {rows === null ? (
          <div className="empty">{t('Loading…')}</div>
        ) : rows.length === 0 ? (
          <div className="empty">
            {t('No conversations yet. They appear as soon as a visitor talks to the mascot on your site.')}
          </div>
        ) : (
          <div className="conv-list">
            {rows.map((c) => (
              <article key={c.session} className="conv-item">
                <button type="button" className="conv-head" onClick={() => toggle(c.session)}>
                  <span className="conv-time">{new Date(c.lastAt).toLocaleString()}</span>
                  <span className="conv-q">{c.lastQuestion || c.lastAnswer || c.session}</span>
                  <span className="conv-meta">
                    <span className="pill mute">
                      {c.messages} {t('messages')}
                    </span>
                    {c.handoff ? <span className="pill warn">{t('handed off')}</span> : null}
                    {c.openQuestion ? <span className="pill warn">{t('open question')}</span> : null}
                    <span className="conv-caret">{open === c.session ? '▾' : '▸'}</span>
                  </span>
                </button>

                {open === c.session ? (
                  <div className="conv-body">
                    {transcript === null ? (
                      <div className="help">{t('Loading…')}</div>
                    ) : transcript.length === 0 ? (
                      <div className="help">{t('No messages.')}</div>
                    ) : (
                      transcript.map((m) => {
                        const titles = m.role === 'assistant' ? sourceTitles(m.sources) : [];
                        return (
                          <div key={m.id} className={`conv-msg ${m.role === 'user' ? 'user' : 'assistant'}`}>
                            <div className="conv-msg-head">
                              <b>{m.role === 'user' ? t('Visitor') : t('Mascot')}</b>
                              <span>{new Date(m.created_at).toLocaleString()}</span>
                            </div>
                            <div className="conv-msg-body">{m.body}</div>
                            {titles.length ? (
                              <div className="conv-src">
                                {titles.map((title, i) => (
                                  <span key={i} className="pill mute">
                                    {title}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <Btn size="sm" kind="danger" onClick={() => remove(c.session)} disabled={busy === c.session}>
                        {t('Delete conversation')}
                      </Btn>
                    </div>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
