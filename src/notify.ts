import type { Env, SiteConfig } from './env';

export interface HandoffEvent {
  question: string;
  answer: string;
  session: string;
  origin: string;
  reason: 'handoff' | 'error';
}

interface Channel {
  name: string;
  send: () => Promise<void>;
}

function clip(text: string, max = 1200): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function text(cfg: SiteConfig, siteName: string, ev: HandoffEvent, consoleUrl: string): string {
  const lines = [
    `🛎️ ${siteName} - a visitor needs you`,
    '',
    `Q: ${clip(ev.question, 600)}`,
    `A: ${clip(ev.answer, 600)}`,
    '',
    `Where: ${ev.origin || 'direct'}`,
    `Session: ${ev.session}`,
    ev.reason === 'error' ? 'Why: the model call failed.' : 'Why: the clerk handed off (human asked, or nothing matched).',
    `Open: ${consoleUrl}/app`,
  ];
  return lines.join('\n');
}

/**
 * Deliver a hand-off ping to every channel the operator configured.
 * Never throws: a broken webhook must not break a visitor's answer.
 *
 * 把转人工提醒推送到运营者配好的所有渠道。
 * 这个函数绝不抛异常：webhook 挂了不能连累访客拿不到回答。
 */
export async function deliverHandoff(
  env: Env,
  site: { id: string; name: string },
  cfg: SiteConfig,
  ev: HandoffEvent,
  baseUrl: string,
): Promise<void> {
  const n = cfg.notify;
  if (!n.enabled) return;
  if (ev.reason === 'error' && !n.onError) return;
  if (ev.reason === 'handoff' && !n.onHandoff) return;

  const channels: Channel[] = [];
  const message = text(cfg, site.name, ev, baseUrl);

  if (n.webhook) {
    channels.push({
      name: 'webhook',
      send: async () => {
        const res = await fetch(n.webhook, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            type: 'handoff',
            site: { id: site.id, name: site.name },
            question: ev.question,
            answer: ev.answer,
            session: ev.session,
            origin: ev.origin,
            reason: ev.reason,
            // `text` satisfies Slack incoming webhooks, `content` satisfies Discord;
            // both are ignored by anything that does not care.
            // text 字段喂给 Slack 的 incoming webhook，content 字段喂给 Discord；
            // 其它接收方不认这两个字段也无所谓，多带一份不花钱。
            text: message,
            content: message,
            at: new Date().toISOString(),
          }),
        });
        if (!res.ok) throw new Error(`webhook ${res.status}`);
      },
    });
  }

  if (n.telegramToken && n.telegramChat) {
    channels.push({
      name: 'telegram',
      send: async () => {
        const res = await fetch(`https://api.telegram.org/bot${n.telegramToken}/sendMessage`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ chat_id: n.telegramChat, text: message, disable_web_page_preview: true }),
        });
        if (!res.ok) throw new Error(`telegram ${res.status}: ${(await res.text()).slice(0, 160)}`);
      },
    });
  }

  if (n.resendKey && n.emailTo && n.emailFrom) {
    channels.push({
      name: 'email',
      send: async () => {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${n.resendKey}` },
          body: JSON.stringify({
            from: n.emailFrom,
            to: [n.emailTo],
            subject: `[${site.name}] a visitor needs you`,
            text: message,
          }),
        });
        if (!res.ok) throw new Error(`email ${res.status}: ${(await res.text()).slice(0, 160)}`);
      },
    });
  }

  if (!channels.length) return;

  // One ping per conversation per window, otherwise a chatty visitor is a pager.
  // 同一会话在一个时间窗内只提醒一次，否则话多的访客会把你变成寻呼机。
  if (env.DB) {
    const windowMs = Math.min(Math.max(n.windowMinutes || 10, 1), 240) * 60_000;
    try {
      const recent = await env.DB.prepare(
        'SELECT at FROM notify_log WHERE site_id = ? AND session = ? AND at > ? LIMIT 1',
      )
        .bind(site.id, ev.session, Date.now() - windowMs)
        .first<{ at: number }>();
      if (recent) return;
    } catch {
      /* table missing on an old install - fall through and send / 老装没建 notify_log 表，忽略并继续发送 */
    }
  }

  const results = await Promise.allSettled(channels.map((c) => c.send()));

  if (env.DB) {
    const stmt = env.DB.prepare(
      'INSERT INTO notify_log (id, site_id, session, channel, ok, at) VALUES (?, ?, ?, ?, ?, ?)',
    );
    const rows = channels.map((c, i) =>
      stmt.bind(
        crypto.randomUUID(),
        site.id,
        ev.session,
        c.name,
        results[i].status === 'fulfilled' ? 1 : 0,
        Date.now(),
      ),
    );
    try {
      await env.DB.batch(rows);
    } catch {
      /* logging is best effort / 写提醒日志属于尽力而为，失败就算了 */
    }
  }

  for (let i = 0; i < results.length; i++) {
    if (results[i].status === 'rejected') {
      console.warn(`Site-Mascot notify ${channels[i].name} failed:`, (results[i] as PromiseRejectedResult).reason);
    }
  }
}