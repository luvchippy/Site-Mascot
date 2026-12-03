const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'",
};

/**
 * Strip a page down to readable text. Good enough for docs, no parser dependency.
 * 把一个页面剥成可读正文。够抓文档用了，不引入 HTML parser 依赖。
 */
export function htmlToText(html: string): string {
  let s = html;
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<\/(p|div|section|article|li|h[1-6]|tr|br)>/gi, '\n');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<[^>]+>/g, ' ');
  s = s.replace(/&([a-zA-Z#0-9x]+);/g, (m, k) => ENTITIES[k] ?? m);
  s = s.replace(/[ \t\u00a0]+/g, ' ');
  s = s.replace(/\n\s*\n\s*\n+/g, '\n\n');
  return s.trim();
}

/**
 * Pull same-origin links out of a page, absolute and de-duplicated.
 * 抽出页面里的同源链接，转成绝对地址并去重，交给爬虫排队。
 */
export function extractLinks(html: string, base: string, max = 40): string[] {
  const out = new Set<string>();
  const baseUrl = new URL(base);
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)) {
    const href = m[1].trim();
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
    try {
      const u = new URL(href, base);
      if (u.origin !== baseUrl.origin) continue;
      if (/\.(png|jpe?g|gif|svg|webp|pdf|zip|mp4|mp3|css|js|ico|woff2?)$/i.test(u.pathname)) continue;
      u.hash = '';
      out.add(u.toString());
    } catch {
      /* ignore malformed hrefs / 解析不了的 href 直接跳过 */
    }
  }
  return [...out].slice(0, max);
}

export function pageTitle(html: string, fallback: string): string {
  // <title> is tiny but often the only human-written label on a page, so prefer it.
  // <title> 很短，但常常是页面上唯一由人写好的标题，所以优先用它。
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  return (t ? htmlToText(t) : fallback).slice(0, 120) || fallback;
}

export async function fetchPage(url: string, timeoutMs = 12000): Promise<{ html: string; finalUrl: string }> {
  // AbortSignal + timer: a hanging origin must not pin a Worker request open.
  // 用 AbortSignal 加定时器兜底：对方站点挂住时，别把 Worker 请求一起拖死。
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: ctrl.signal,
      headers: {
        'user-agent': 'Site-Mascot/0.1 (+https://github.com/luvchippy/Site-Mascot)',
        accept: 'text/html,text/plain;q=0.9,*/*;q=0.5',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get('content-type') || '';
    if (!/text\/|html|json|xml/.test(type)) throw new Error(`Unsupported content-type: ${type}`);
    const html = await res.text();
    return { html, finalUrl: res.url || url };
  } finally {
    clearTimeout(timer);
  }
}