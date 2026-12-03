import { useState } from 'react';
import type { TabProps } from '../SiteView';
import { api, ApiError } from '../api';
import { Area, Btn, Card, Text } from '../ui';
import { useI18n } from '../i18n';

interface Row {
  q: string;
  a: string;
}

export default function FaqTab({ site, bundle, reload, notify }: TabProps) {
  // Local copy of the FAQ list: edits stay here until "Save FAQ" replaces the
  // whole set in one PUT, then reload() refreshes the bundle.
  // 本地复制一份问答列表：编辑只改这份副本，点「保存问答」时整组 PUT 覆盖，
  // 再由 reload() 拉回最新的 bundle。
  const [rows, setRows] = useState<Row[]>(bundle.faqs.map((f) => ({ q: f.q, a: f.a })));
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);

  function update(i: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  async function save() {
    setSaving(true);
    try {
      await api.saveFaqs(site.id, rows);
      await reload();
      notify(t('FAQ saved'));
    } catch (err) {
      notify(err instanceof ApiError ? err.message : t('Save failed'), true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card
      title="Approved answers"
      hint="short, exact pairs beat long documents"
      actions={
        <div className="row">
          <Btn size="sm" onClick={() => setRows((p) => [...p, { q: '', a: '' }])}>
            + Add
          </Btn>
          <Btn size="sm" kind="primary" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save FAQ'}
          </Btn>
        </div>
      }
    >
      {rows.length === 0 ? (
        <div className="empty">
          {t(
            'No FAQ yet. Anything here is preferred over the crawled pages when it matches - use it for prices, hours and policies.',
          )}
        </div>
      ) : (
        <div className="grid" style={{ gap: 12 }}>
          {rows.map((r, i) => (
            <div key={i} className="card" style={{ boxShadow: 'none' }}>
              <div className="card-body grid" style={{ gap: 8 }}>
                <div className="row">
                  <div style={{ flex: 1 }}>
                    <Text value={r.q} onChange={(v) => update(i, { q: v })} placeholder="Do you ship to Canada?" />
                  </div>
                  <Btn size="sm" kind="danger" onClick={() => setRows((p) => p.filter((_, idx) => idx !== i))}>
                    ✕
                  </Btn>
                </div>
                <Area rows={2} value={r.a} onChange={(v) => update(i, { a: v })} placeholder="Yes - 3 to 5 business days, tracked." />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}