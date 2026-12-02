import { useState } from 'react';
import type { TabProps } from '../SiteView';
import { api, ApiError } from '../api';
import { Area, Btn, Card, Field, Select, Slider, Text } from '../ui';

export default function ModelTab({ site, cfg, set, me, notify }: TabProps) {
  const [q, setQ] = useState('What do you sell, and how fast can you ship?');
  const [log, setLog] = useState<{ role: 'user' | 'bot'; text: string }[]>([]);
  const [busy, setBusy] = useState(false);

  const isOpenAI = cfg.model.provider === 'openai';

  async function run() {
    if (!q.trim()) return;
    setBusy(true);
    setLog((p) => [...p, { role: 'user', text: q }]);
    try {
      const res = await api.test(site.id, [{ role: 'user', content: q }], cfg);
      setLog((p) => [...p, { role: 'bot', text: res.reply || res.error || '(empty)' }]);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Test failed';
      setLog((p) => [...p, { role: 'bot', text: msg }]);
      notify(msg, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card title="Model" hint="Workers AI is free-tier by default; anything OpenAI-compatible also works">
        <div className="grid two">
          <Field label="Provider">
            <Select
              value={cfg.model.provider === 'demo' ? 'workers-ai' : cfg.model.provider}
              onChange={(v) => set('model', { provider: v })}
              options={[
                { value: 'workers-ai', label: 'Cloudflare Workers AI (binding)' },
                { value: 'openai', label: 'OpenAI-compatible endpoint' },
              ]}
            />
          </Field>
          <Field label="Model id" help={isOpenAI ? 'e.g. glm-4-flash, deepseek-chat, gpt-4o-mini' : 'e.g. @cf/qwen/qwen2.5-7b-instruct'}>
            <Text value={cfg.model.model} onChange={(v) => set('model', { model: v })} />
          </Field>

          {isOpenAI ? (
            <>
              <Field label="Base URL" help="Zhipu: https://open.bigmodel.cn/api/paas/v4 · DeepSeek: https://api.deepseek.com/v1">
                <Text value={cfg.model.baseUrl} onChange={(v) => set('model', { baseUrl: v })} />
              </Field>
              <Field label="API key" help="Stored in your own D1 database. Never sent to visitors.">
                <Text type="password" value={cfg.model.apiKey} onChange={(v) => set('model', { apiKey: v })} />
              </Field>
            </>
          ) : (
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <span className={'pill ' + (me.ai ? 'ok' : 'warn')}>
                {me.ai ? 'AI binding detected on this Worker' : 'No AI binding - add "ai": { "binding": "AI" } to wrangler.jsonc'}
              </span>
            </div>
          )}

          <Field label="Temperature">
            <Slider
              value={cfg.model.temperature}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => set('model', { temperature: v })}
            />
          </Field>
          <Field label="Max answer tokens">
            <Slider value={cfg.model.maxTokens} min={128} max={1200} step={32} onChange={(v) => set('model', { maxTokens: v })} />
          </Field>
        </div>
      </Card>

      <Card title="Test bench" hint="runs against the knowledge you have indexed">
        <div className="chatbox">
          <div className="chatlog">
            {log.length === 0 ? (
              <div className="m" style={{ color: 'var(--muted)', fontSize: 13 }}>
                Ask something a visitor would ask. Uses the unsaved config on this page.
              </div>
            ) : (
              log.map((m, i) => (
                <div key={i} className={'msg ' + (m.role === 'user' ? 'user' : 'bot')}>
                  {m.text}
                </div>
              ))
            )}
          </div>
          <Area rows={2} value={q} onChange={setQ} placeholder="Do you ship to Canada?" />
          <div className="row">
            <Btn kind="primary" onClick={run} disabled={busy}>
              {busy ? 'Thinking…' : 'Ask the clerk'}
            </Btn>
            <Btn kind="ghost" onClick={() => setLog([])}>
              Clear
            </Btn>
          </div>
        </div>
      </Card>
    </>
  );
}