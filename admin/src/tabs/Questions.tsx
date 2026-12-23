import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import type { QuestionRow } from '../types';
import { Btn, Card, Select, Text } from '../ui';
import { useI18n } from '../i18n';

type Status = 'all' | 'open' | 'starred' | 'handoff';

/**
 * 0.3 "Questions" tab: the visitor questions a mascot could not answer, had to
 * hand off, or that keep coming back. Grouped by normalised text (count),
 * filterable, and triageable: star, resolve, delete.
 *
 * 0.3「问题」标签页：站娘答不上、需要转人工、或反复被问到的访客问题。
 * 按归一化文本分组（带次数），可筛选、可处理：标星、已解决、删除。
 */
export default function QuestionsTab(props: { siteId: string; notify: (m: string, err?: boolean) => void }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<QuestionRow[] | null>(null);
  const [status, setStatus] = useState<Status>('all');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (next: Status) => {
    try {
      const res = await api.questions(props.siteId, next);
      setRows(res.questions);
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Could not load questions'), true);
      setRows([]);
    }
  }, [props.siteId]);

  useEffect(() => {
    void load(status);
  }, [load, status]);

  async function patch(id: string, p: { starred?: boolean; resolved?: boolean }) {
    setBusy(id);
    try {
      const res = await api.updateQuestion(props.siteId, id, p);
      setRows((prev) => (prev ? prev.map((r) => (r.id === id ? res.question : r)) : prev));
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Could not update the question'), true);
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    setBusy(id);
    try {
      await api.deleteQuestion(props.siteId, id);
      setRows((prev) => (prev ? prev.filter((r) => r.id !== id) : prev));
    } catch (err) {
      props.notify(err instanceof ApiError ? err.message : t('Could not delete'), true);
    } finally {
      setBusy(null);
    }
  }

  const shown = (rows ?? []).filter((r) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return r.text.toLowerCase().includes(q) || r.answer.toLowerCase().includes(q);
  });

  return (
    <>
      <div className="row wrap" style={{ gap: 10 }}>
        <div style={{ minWidth: 170 }}>
          <Select<Status>
            value={status}
            onChange={(v) => setStatus(v)}
            options={[
              { value: 'all', label: 'All questions' },
              { value: 'open', label: 'Still open' },
              { value: 'starred', label: 'Starred' },
              { value: 'handoff', label: 'Handed off' },
            ]}
          />
        </div>
        <div style={{ minWidth: 200, flex: 1 }}>
          <Text value={query} onChange={setQuery} placeholder="Search questions…" />
        </div>
        <span className="help">{t('Questions the mascot could not answer, or handed to you, are collected here automatically.')}</span>
      </div>

      <Card
        title={t('Visitor questions')}
        hint={rows ? t('{n} collected').replace('{n}', String(rows.length)) : t('loading…')}
      >
        {rows === null ? (
          <div className="empty">{t('Loading…')}</div>
        ) : shown.length === 0 ? (
          <div className="empty">
            {t('Nothing here yet. Unanswered and handed-off questions will show up as visitors talk to her.')}
          </div>
        ) : (
          <div className="q-list">
            {shown.map((q) => (
              <article key={q.id} className={`q-item${q.resolved ? ' resolved' : ''}`}>
                <div className="q-main">
                  <div className="q-text">{q.text}</div>
                  <div className="q-meta">
                    <span className={`pill ${q.source === 'fallback' ? 'warn' : 'mute'}`}>
                      {q.source === 'fallback' ? t('not in knowledge base') : t('handed off')}
                    </span>
                    {q.count > 1 ? <span className="pill mute">×{q.count}</span> : null}
                    {q.starred ? <span className="pill ok">{t('starred')}</span> : null}
                    {q.resolved ? <span className="pill ok">{t('resolved')}</span> : null}
                    <span className="help">{new Date(q.updated_at).toLocaleString()}</span>
                  </div>
                  {q.answer ? (
                    <div className="q-answer">
                      <b>{t('She replied')}:</b> {q.answer}
                    </div>
                  ) : null}
                </div>
                <div className="q-actions">
                  <Btn
                    size="sm"
                    onClick={() => patch(q.id, { starred: !q.starred })}
                    disabled={busy === q.id}
                    title={q.starred ? t('Unstar') : t('Star')}
                  >
                    {q.starred ? '★' : '☆'}
                  </Btn>
                  <Btn
                    size="sm"
                    onClick={() => patch(q.id, { resolved: !q.resolved })}
                    disabled={busy === q.id}
                  >
                    {q.resolved ? t('Reopen') : t('Resolve')}
                  </Btn>
                  <Btn
                    size="sm"
                    kind="danger"
                    onClick={() => remove(q.id)}
                    disabled={busy === q.id}
                  >
                    {t('Delete')}
                  </Btn>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
