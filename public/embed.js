/*!
 * Site-Mascot widget - one file, zero dependencies, Shadow DOM isolated.
 * Served as /e/<public_key>.js with the site config pre-injected.
 *
 * Site-Mascot 挂件：单文件、零依赖、用 Shadow DOM 做样式隔离。
 * 由 /e/<public_key>.js 提供，站点配置已经预先注入。
 */
(function () {
  'use strict';

  var boot = window.__SITEMASCOT__;
  if (!boot || !boot.key) {
    console.warn('[Site-Mascot] missing site config - load /e/<public_key>.js instead of embed.js');
    return;
  }
  if (window.__SITEMASCOT_MOUNTED__) return;
  window.__SITEMASCOT_MOUNTED__ = true;

  var overrides = window.siteMascot || {};
  var cfg = boot.config || {};
  var brand = cfg.brand || {};
  var launch = cfg.launcher || {};
  var panel = cfg.panel || {};
  var promptCfg = cfg.prompt || {};
  var contact = cfg.contact || {};

  // -------------------------------------------------------------- language
  // One language setting drives the whole widget (and the mascot's answers on
  // the Worker side): prompt.language = 'zh' (default) | 'en' | 'auto'.
  // 同一个语言设置（prompt.language）同时决定挂件界面与服务端的回答语言：
  // 'zh'（默认）、'en' 或 'auto'（回答跟随访客语言）。
  //
  // - The dialog UI is Chinese unless the owner explicitly picks English;
  //   'auto' only changes the language the mascot *answers* in (the Worker's
  //   prompt instruction), so an existing site stored with 'auto' still shows a
  //   fully Chinese dialog.
  // - The panel title/subtitle/greeting/placeholder and hand-off line stored
  //   in the site config are kept as the owner typed them, unless they still
  //   equal a built-in default - then the active language's default is shown,
  //   so an existing site switches language without touching D1.
  // 对话框界面默认中文，只有站长明确选择 English 才切换为英文；'auto' 只影响
  // 客服娘「回答」所用语言（服务端提示词），因此旧站点存的 'auto' 依然显示中文对话框。
  // 站点配置里存的标题/副标题/欢迎语/输入提示/转人工文案保持站长填写的值，
  // 只有仍等于内置默认值时才按当前语言显示默认文案，这样已有站点不改 D1 也能切换。
  var langRaw = overrides.lang || promptCfg.language || 'zh';
  var uiLang = langRaw === 'en' ? 'en' : 'zh';
  var TEXT = {
    zh: {
      title: '有什么可以帮你的？',
      subtitle: '回答来自本站自己的页面。',
      greeting: '你好！关于本站的任何问题都可以问我——我会根据这里的页面和文档回答。',
      placeholder: '输入你的问题…',
      contactLabel: '联系站长',
      handoff: '需要真人回复吗？',
      fallback: '我在已知的页面里没有找到相关内容。可以给站长留言，他会尽快回复你。',
      siteAssistant: '站点助手',
      assistant: '助手',
      answersFromSite: '回答来自本站',
      close: '关闭',
      sendPicture: '发送图片',
      yourMessage: '你的消息',
      send: '发送',
      poweredBy: '由 <b>Site-Mascot</b> 提供 · 只根据本站内容回答',
      openAssistant: '打开站点助手',
      answeredFrom: '回答来源：',
      pictureReady: '图片已准备好，将随下一条消息发送',
      removePicture: '移除图片',
      imageTooLarge: '图片有点大，请选择小于 450 KB 的图片。',
      attachFailed: '无法附加这张图片。',
      uploadFailed: '图片上传失败，请重试。',
      whatIsInPicture: '这张图片里是什么？',
      somethingWrong: '出错了，请稍后再试。',
      networkError: '网络开小差了，请重试。',
    },
    en: {
      title: 'Ask us anything',
      subtitle: 'Answers come from this site’s own pages.',
      greeting: 'Hi! Ask me anything about this site - I answer from the pages and docs here.',
      placeholder: 'Type your question…',
      contactLabel: 'Email the owner',
      handoff: 'Want a human reply?',
      fallback: 'I could not find that in the pages I know about. Leave a message for the owner and they will get back to you.',
      siteAssistant: 'Site assistant',
      assistant: 'Assistant',
      answersFromSite: 'Answers from this site',
      close: 'Close',
      sendPicture: 'Send a picture',
      yourMessage: 'Your message',
      send: 'Send',
      poweredBy: 'Powered by <b>Site-Mascot</b> · answers only from this site',
      openAssistant: 'Open the site assistant',
      answeredFrom: 'Answered from: ',
      pictureReady: 'Picture ready to send',
      removePicture: 'Remove picture',
      imageTooLarge: 'That image is a bit large - please pick one under 450 KB.',
      attachFailed: 'Could not attach that picture.',
      uploadFailed: 'Could not upload the picture. Please try again.',
      whatIsInPicture: 'What is in this picture?',
      somethingWrong: 'Something went wrong.',
      networkError: 'Network hiccup. Please try again.',
    },
  };
  var L = TEXT[uiLang] || TEXT.zh;

  /**
   * A configured string still counts as "default" when it is empty or equals
   * the built-in default in either language.
   * 配置里的字符串为空、或等于任一语言的内置默认值时，视为「仍是默认」。
   */
  function pickText(value, key) {
    if (!value || value === TEXT.zh[key] || value === TEXT.en[key]) return L[key];
    return value;
  }
  var uiTitle = pickText(panel.title, 'title');
  var uiSubtitle = pickText(panel.subtitle, 'subtitle');
  var uiGreeting = pickText(panel.greeting, 'greeting');
  var uiPlaceholder = pickText(panel.placeholder, 'placeholder');
  var uiContactLabel = pickText(contact.label, 'contactLabel');
  var uiHandoff = pickText(promptCfg.handoff, 'handoff');

  // window.siteMascot = { side:'left', accent:'#0ea5e9' } wins over server config,
  // so one Worker can serve several looks without touching the database.
  // 页面里的 window.siteMascot = { side:'left', accent:'#0ea5e9' } 优先级高于服务端配置，
  // 于是一个 Worker 就能服务多种外观，不用改数据库。
  var side = overrides.side || launch.side || 'right';
  var bottom = num(overrides.bottom, launch.bottom, 24);
  var size = num(overrides.size, launch.size, 56);
  var accent = overrides.accent || brand.accent || '#4f46e5';
  var width = num(overrides.width, panel.width, 372);
  var radius = num(overrides.radius, panel.radius, 18);
  var speed = num(overrides.speed, launch.speed, 260);
  var avatar = overrides.avatar || brand.avatar || '🛎️';
  var peek = overrides.peek === undefined ? launch.peek !== false : !!overrides.peek;
  var animation = overrides.animation || launch.animation || 'slide';
  var theme = overrides.theme || brand.theme || 'auto';
  var sound = overrides.sound === undefined ? panel.sound !== false : !!overrides.sound;
  var notify = overrides.notify === undefined ? panel.notify !== false : !!overrides.notify;
  var showSources = overrides.sources === undefined ? panel.sources !== false : !!overrides.sources;
  // Only offer the photo button when the assigned model declared vision.
  // 只有分配到的模型声明了视觉能力，才显示拍照按钮。
  var canSeeImages = (boot.caps || []).indexOf('image') !== -1;
  var endpoint = (overrides.endpoint || '').replace(/\/+$/, '');
  var apiBase = endpoint || '';

  function num(a, b, fallback) {
    var v = a === undefined || a === null || a === '' ? b : a;
    v = Number(v);
    return isFinite(v) && v >= 0 ? v : fallback;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  var isImage = /^(https?:|data:|\/)/.test(avatar);

  /**
   * Theme resolution. With `auto` we look at the host page background first -
   * a dark widget on a white page looks broken, and OS preference is often wrong.
   *
   * 主题判定。`auto` 时先看宿主页面的背景色：白页面配深色挂件一眼就像坏了，
   * 而且系统的深色偏好常常和页面实际配色对不上。
   */
  function prefersDarkTheme() {
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
    try {
      var probe = document.body ? getComputedStyle(document.body).backgroundColor : '';
      if (!probe || probe === 'transparent' || /rgba\(0,\s*0,\s*0,\s*0\)/.test(probe)) {
        probe = getComputedStyle(document.documentElement).backgroundColor;
      }
      var m = probe && probe.match(/rgba?\(([^)]+)\)/);
      if (m) {
        var parts = m[1].split(',').map(Number);
        if (parts.length >= 3) {
          var lum = (0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2]) / 255;
          return lum < 0.46;
        }
      }
    } catch (e) {
      /* fall through to the OS preference / 读不到页面背景就退回系统偏好 */
    }
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  var dark = prefersDarkTheme();

  var host = el('div', 'nc-host');
  host.setAttribute('data-Site-Mascot', boot.key);
  (document.body || document.documentElement).appendChild(host);
  var root = host.attachShadow({ mode: 'open' });

  // Distance between the widget and the page edge. The old value was 0, which
  // made the dialog sit flush against the right side of the page; 16px keeps a
  // visible gap on both sides (and on phones).
  // 挂件与页面边缘的距离。以前是 0，对话框紧贴网页右边；改成 16px，左右两侧与手机端都留出间隙。
  var edge = 16;

  var css =
    // The host itself must carry the stacking context: a `.nc-host` rule inside
    // the shadow root can never match the host element, so the old `.nc-host`
    // z-index was dead code and page elements (z-10 etc.) painted over the
    // widget, swallowing every click.
    // 层级必须挂在宿主元素上：shadow root 里的 `.nc-host` 规则永远匹配不到宿主元素，
    // 以前那条 z-index 是死代码，页面元素（z-10 等）盖住了挂件，于是怎么点都没反应。
    ':host{all:initial;position:fixed;inset:0;z-index:2147483000;pointer-events:none}' +
    '.wrap{position:fixed;z-index:2147483000;pointer-events:auto;bottom:' + bottom + 'px;' + side + ':' + edge + 'px;display:flex;flex-direction:column;align-items:flex-' + (side === 'right' ? 'end' : 'start') + ';gap:10px;font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}' +
    '.launcher{position:relative;border:0;cursor:pointer;background:transparent;padding:0;width:' + size + 'px;height:' + size + 'px;transform:translateX(' + (peek ? (side === 'right' ? '34%' : '-34%') : '0') + ');opacity:' + (peek ? '.92' : '1') + ';transition:transform ' + speed + 'ms cubic-bezier(.22,1,.36,1),opacity ' + speed + 'ms ease;margin-' + side + ':' + (peek ? '0' : '18px') + '}' +
    '.launcher:hover,.launcher:focus-visible{transform:translateX(0);opacity:1}' +
    '.orb{position:absolute;inset:0;border-radius:' + (size / 2) + 'px;display:grid;place-items:center;background:var(--accent);color:#fff;font-size:' + Math.round(size * 0.44) + 'px;box-shadow:0 10px 30px -8px color-mix(in srgb, var(--accent) 70%, transparent),0 2px 8px rgba(0,0,0,.14);overflow:hidden}' +
    '.orb img{width:100%;height:100%;object-fit:cover}' +
    '.halo{position:absolute;inset:-6px;border-radius:999px;border:2px solid var(--accent);opacity:.25;animation:nc-pulse 3.2s ease-in-out infinite;pointer-events:none}' +
    '.dot{position:absolute;top:-2px;' + (side === 'right' ? 'left' : 'right') + ':-2px;min-width:18px;height:18px;border-radius:9px;background:#ef4444;color:#fff;font:600 11px/18px ui-sans-serif,system-ui;text-align:center;padding:0 5px;opacity:0;transform:scale(.6);transition:all .2s ease}' +
    '.dot.on{opacity:1;transform:scale(1)}' +
    '.panel{width:' + width + 'px;max-width:calc(100vw - ' + edge * 2 + 'px);height:min(560px,calc(100vh - ' + (bottom + size + 40) + 'px));display:none;flex-direction:column;background:var(--bg);border:1px solid var(--line);border-radius:' + radius + 'px;box-shadow:0 24px 60px -18px rgba(0,0,0,.35),0 2px 8px rgba(0,0,0,.06);overflow:hidden;transform-origin:bottom ' + side + '}' +
    '.panel.open{display:flex;animation:nc-' + animation + ' ' + speed + 'ms cubic-bezier(.22,1,.36,1)}' +
    '.head{display:flex;align-items:center;gap:10px;padding:14px 14px 12px;border-bottom:1px solid var(--line);background:linear-gradient(180deg,color-mix(in srgb,var(--accent) 8%,var(--bg)),var(--bg))}' +
    '.head .ava{width:34px;height:34px;border-radius:12px;background:var(--accent);display:grid;place-items:center;color:#fff;font-size:17px;flex:none;overflow:hidden}' +
    '.head .ava img{width:100%;height:100%;object-fit:cover}' +
    '.head .meta{flex:1;min-width:0}' +
    '.head .name{font-weight:650;font-size:14px;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.head .sub{font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.icon{border:0;background:transparent;color:var(--muted);cursor:pointer;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;font-size:16px}' +
    '.icon:hover{background:var(--soft);color:var(--ink)}' +
    '.body{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}' +
    '.row{display:flex;gap:8px;align-items:flex-end;max-width:100%}' +
    '.row.me{flex-direction:row-reverse}' +
    '.bubble{padding:10px 13px;border-radius:14px;max-width:82%;white-space:pre-wrap;word-break:break-word;font-size:14px}' +
    '.bot .bubble{background:var(--card);border:1px solid var(--line);border-bottom-left-radius:6px}' +
    '.me .bubble{background:var(--accent);color:#fff;border-bottom-right-radius:6px}' +
    '.src{display:flex;flex-wrap:wrap;gap:5px;margin:-4px 0 2px}' +
    '.chip{font-size:10.5px;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:2px 8px;background:var(--card);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.typing{display:inline-flex;gap:3px;align-items:center;height:10px}' +
    '.typing i{width:5px;height:5px;border-radius:50%;background:var(--muted);animation:nc-b 1.1s infinite ease-in-out}' +
    '.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}' +
    '.handoff{margin-top:6px;border:1px dashed color-mix(in srgb,var(--accent) 45%,var(--line));background:color-mix(in srgb,var(--accent) 6%,transparent);border-radius:12px;padding:10px 12px;font-size:13px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.handoff a{color:var(--accent);font-weight:600;text-decoration:none;border-bottom:1px solid currentColor}' +
    '.foot{border-top:1px solid var(--line);padding:10px;display:flex;gap:8px;align-items:flex-end;background:var(--bg)}' +
    '.input{flex:1;resize:none;max-height:96px;min-height:40px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:12px;padding:10px 12px;font:14px/1.45 inherit;outline:none}' +
    '.input:focus{border-color:color-mix(in srgb,var(--accent) 55%,var(--line));box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 16%,transparent)}' +
    '.input::placeholder{color:var(--muted);opacity:.8}' +
    '.send{border:0;background:var(--accent);color:#fff;width:40px;height:40px;border-radius:12px;cursor:pointer;display:grid;place-items:center;flex:none;transition:transform .12s ease,opacity .2s ease}' +
    '.send:hover{transform:translateY(-1px)}.send:disabled{opacity:.45;cursor:default;transform:none}' +
    '.pending{display:flex;align-items:center;gap:8px;padding:6px 12px 0;font-size:12px;color:var(--muted)}' +
  '.pending[hidden]{display:none}' +
  '.pending img{width:44px;height:44px;object-fit:cover;border-radius:8px;border:1px solid var(--line)}' +
  '.pending button{border:0;background:transparent;color:var(--muted);cursor:pointer;font-size:14px}' +
  '.foot .shot{margin-right:2px}' +
  '.note{font-size:10.5px;color:var(--muted);text-align:center;padding:0 12px 10px;background:var(--bg)}' +
    '.note b{font-weight:600;color:color-mix(in srgb,var(--ink) 75%,var(--muted))}' +
    '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '@keyframes nc-pulse{0%,100%{transform:scale(1);opacity:.22}50%{transform:scale(1.12);opacity:.06}}' +
    '@keyframes nc-b{0%,80%,100%{transform:translateY(0);opacity:.4}40%{transform:translateY(-3px);opacity:1}}' +
    '@keyframes nc-slide{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}' +
    '@keyframes nc-fade{from{opacity:0}to{opacity:1}}' +
    '@keyframes nc-scale{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}' +
    '@media (max-width:480px){.panel{width:calc(100vw - ' + edge * 2 + 'px);height:min(72vh,520px)}.wrap{bottom:' + Math.max(12, bottom - 8) + 'px}}' +
    '@media (prefers-reduced-motion:reduce){.halo{animation:none}.panel.open{animation:none}}';

  var vars =
    dark
      ? '--bg:#14161a;--card:#1b1f24;--ink:#eef1f5;--muted:#9aa3ae;--line:#272c33;--soft:#22272e;--accent:' + accent + ';'
      : '--bg:#ffffff;--card:#f7f8fa;--ink:#14161a;--muted:#6a727c;--line:#e6e8ec;--soft:#f0f2f5;--accent:' + accent + ';';

  root.innerHTML =
    '<style>:host{' + vars + '}' + css + '</style>' +
    '<div class="wrap">' +
    '<section class="panel" role="dialog" aria-label="' + esc(uiTitle || L.siteAssistant) + '" aria-modal="false">' +
    '<header class="head">' +
    '<div class="ava">' + (isImage ? '<img alt="" src="' + esc(avatar) + '">' : esc(avatar)) + '</div>' +
    '<div class="meta"><div class="name">' + esc(uiTitle || brand.name || L.assistant) + '</div>' +
    '<div class="sub">' + esc(uiSubtitle || L.answersFromSite) + '</div></div>' +
    '<button class="icon" data-act="close" aria-label="' + esc(L.close) + '">✕</button>' +
    '</header>' +
    '<div class="body" role="log" aria-live="polite"></div>' +
    '<div class="pending" hidden></div>' +
    '<div class="foot">' +
    (canSeeImages ? '<button class="icon shot" data-act="pick" aria-label="' + esc(L.sendPicture) + '" title="' + esc(L.sendPicture) + '">' + iconCamera() + '</button>' +
      '<input class="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>' : '') +
    '<textarea class="input" rows="1" placeholder="' + esc(uiPlaceholder) + '" aria-label="' + esc(L.yourMessage) + '"></textarea>' +
    '<button class="send" data-act="send" aria-label="' + esc(L.send) + '">' + iconSend() + '</button>' +
    '</div>' +
    '<div class="note">' + L.poweredBy + '</div>' +
    '</section>' +
    '<button class="launcher" data-act="toggle" aria-label="' + esc(L.openAssistant) + '" aria-expanded="false">' +
    '<span class="halo"></span>' +
    '<span class="orb">' + (isImage ? '<img alt="" src="' + esc(avatar) + '">' : esc(avatar)) + '</span>' +
    '<span class="dot" aria-hidden="true"></span>' +
    '</button>' +
    '</div>';

  var panelEl = root.querySelector('.panel');
  var bodyEl = root.querySelector('.body');
  var inputEl = root.querySelector('.input');
  var sendEl = root.querySelector('.send');
  var launcherEl = root.querySelector('.launcher');
  var dotEl = root.querySelector('.dot');

  var history = [];
  /** { id, url } of the picture waiting to be sent with the next message. */
  /** 等下一条消息一起发出去的那张图片：{ id, url }。 */
  var pending = null;
  var objectUrls = [];
  var busy = false;
  var unread = 0;
  var session = getSession();
  var opened = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /**
   * Pick the message from an API error body in the widget's language, falling
   * back to the generic line when the server sent nothing.
   * 按挂件当前语言从接口错误体里挑一条文案，服务端没给就用通用兜底。
   */
  function errorText(body, fallback) {
    if (!body) return fallback;
    var chosen = uiLang === 'zh' ? body.errorZh || body.error : body.error || body.errorZh;
    return chosen || fallback;
  }
  function iconSend() {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7Z"/></svg>';
  }
  function iconCamera() {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
  }
  function getSession() {
    try {
      var k = 'Site-Mascot:' + boot.key;
      var v = sessionStorage.getItem(k);
      if (!v) {
        v = 's_' + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem(k, v);
      }
      return v;
    } catch (e) {
      return 's_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function chime() {
    if (!sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = chime._ctx || (chime._ctx = new AC());
      if (ctx.state === 'suspended') ctx.resume();
      var t = ctx.currentTime;
      [880, 1320].forEach(function (f, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * 0.07);
        g.gain.linearRampToValueAtTime(0.045, t + i * 0.07 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.07 + 0.26);
        o.connect(g).connect(ctx.destination);
        o.start(t + i * 0.07);
        o.stop(t + i * 0.07 + 0.3);
      });
    } catch (e) {
      /* audio is decoration, never break the widget / 提示音只是装饰，绝不能因此让挂件崩掉 */
    }
  }

  function addRow(role, text, imageUrl) {
    var row = el('div', 'row ' + (role === 'user' ? 'me' : 'bot'));
    var bubble = el('div', 'bubble', text);
    if (imageUrl) {
      var im = document.createElement('img');
      im.src = imageUrl;
      im.alt = '';
      im.style.cssText = 'max-width:160px;border-radius:10px;display:block;margin-bottom:6px';
      bubble.appendChild(im);
    }
    row.appendChild(bubble);
    bodyEl.appendChild(row);
    bodyEl.scrollTop = bodyEl.scrollHeight;
    return row;
  }

  function addSources(row, sources) {
    if (!showSources || !sources || !sources.length) return;
    var box = el('div', 'src');
    sources.slice(0, 3).forEach(function (s) {
      var chip = el('span', 'chip', '↗ ' + s.title);
      chip.title = L.answeredFrom + s.title;
      box.appendChild(chip);
    });
    row.parentNode.insertBefore(box, row.nextSibling);
  }

  function addHandoff() {
    var label = uiContactLabel;
    var href = contact.url || (contact.email ? 'mailto:' + contact.email : '');
    if (!href) return;
    var box = el('div', 'handoff');
    box.appendChild(el('span', '', panel.handoffNote || uiHandoff));
    var a = el('a', '', label);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    box.appendChild(a);
    bodyEl.appendChild(box);
    bodyEl.scrollTop = bodyEl.scrollHeight;
  }

  function typing() {
    var row = el('div', 'row bot');
    var b = el('div', 'bubble');
    b.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    row.appendChild(b);
    bodyEl.appendChild(row);
    bodyEl.scrollTop = bodyEl.scrollHeight;
    return row;
  }

  function renderPending() {
    var strip = root.querySelector('.pending');
    if (!strip) return;
    strip.innerHTML = '';
    if (!pending) {
      strip.hidden = true;
      return;
    }
    strip.hidden = false;
    var im = document.createElement('img');
    im.src = pending.url;
    im.alt = '';
    strip.appendChild(im);
    var label = document.createElement('span');
    label.textContent = L.pictureReady;
    strip.appendChild(label);
    var drop = document.createElement('button');
    drop.type = 'button';
    drop.setAttribute('data-act', 'drop-image');
    drop.setAttribute('aria-label', L.removePicture);
    drop.textContent = '✕';
    strip.appendChild(drop);
  }

  /**
   * Upload the picked file, keep only its id and a local blob URL. The bytes are
   * deleted when the panel closes or the conversation is cleared, and swept from
   * D1 after 30 minutes anyway.
   *
   * 上传选中的文件，本地只留 id 和 blob URL。图片在面板关闭或清空会话时删除，
   * 就算没删，30 分钟后也会从 D1 扫掉。
   */
  function pickImage(file) {
    if (!file) return;
    if (file.size > 450 * 1024) {
      addRow('assistant', L.imageTooLarge);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var result = String(reader.result || '');
      var comma = result.indexOf(',');
      var base64 = comma >= 0 ? result.slice(comma + 1) : result;
      fetch((apiBase || '') + '/v1/uploads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: boot.key, session: session, mime: file.type, data: base64 }),
      })
        .then(function (r) {
          return r.json().then(function (j) {
            return { ok: r.ok, body: j };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            addRow('assistant', errorText(res.body, L.attachFailed));
            return;
          }
          if (pending && pending.url) URL.revokeObjectURL(pending.url);
          pending = { id: res.body.id, url: URL.createObjectURL(file) };
          renderPending();
        })
        .catch(function () {
          addRow('assistant', L.uploadFailed);
        });
    };
    reader.readAsDataURL(file);
  }

  function dropPending() {
    if (pending && pending.url) URL.revokeObjectURL(pending.url);
    pending = null;
    renderPending();
  }

  /** Tell the Worker to forget this conversation's pictures. / 通知 Worker 忘掉本会话的图片。 */
  function clearSessionImages() {
    if (!pending) return;
    fetch((apiBase || '') + '/v1/uploads/clear', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: boot.key, session: session }),
    }).catch(function () {});
  }

  function setBusy(v) {
    busy = v;
    sendEl.disabled = v;
    inputEl.disabled = v;
  }

  function open() {
    if (opened) return;
    opened = true;
    panelEl.classList.add('open');
    launcherEl.setAttribute('aria-expanded', 'true');
    unread = 0;
    dotEl.classList.remove('on');
    if (!history.length) {
      if (uiGreeting) {
        history.push({ role: 'assistant', content: uiGreeting });
        addRow('assistant', uiGreeting);
      }
    }
    setTimeout(function () {
      try {
        inputEl.focus({ preventScroll: true });
      } catch (e) {}
    }, 60);
    emit('open');
  }

  function close() {
    if (!opened) return;
    opened = false;
    panelEl.classList.remove('open');
    launcherEl.setAttribute('aria-expanded', 'false');
    // "When the conversation ends, delete the pictures." / 「会话结束就把图片删掉。」
    clearSessionImages();
    dropPending();
    objectUrls.forEach(function (url) {
      URL.revokeObjectURL(url);
    });
    objectUrls = [];
    emit('close');
  }

  function toggle() {
    opened ? close() : open();
  }

  function emit(name, detail) {
    try {
      window.dispatchEvent(new CustomEvent('sitemascot:' + name, { detail: detail || {} }));
    } catch (e) {}
  }

  function ask(text) {
    text = (text || '').trim();
    // A picture on its own is a valid message: "what is this?" is implied.
    // 只发一张图也算一条消息：问什么默认就是「这是什么」。
    if ((!text && !pending) || busy) return;
    var sent = pending;
    var say = text || L.whatIsInPicture;
    inputEl.value = '';
    inputEl.style.height = 'auto';
    history.push({ role: 'user', content: say });
    if (sent && sent.url) objectUrls.push(sent.url);
    addRow('user', say, sent ? sent.url : '');
    pending = null;
    renderPending();
    var t = typing();
    setBusy(true);
    emit('message', { role: 'user', content: say, image: !!sent });

    var msgs = history.slice(-12).map(function (m) {
      return { role: m.role, content: m.content };
    });
    // Only the newest turn carries the picture id; older turns stay text.
    // 只有最新一轮带图片 id，更早的轮次保持纯文本。
    if (sent) msgs[msgs.length - 1].imageId = sent.id;

    fetch((apiBase || '') + '/v1/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: boot.key, messages: msgs, session: session }),
    })
      .then(function (r) {
        return r.json().then(function (j) {
          return { ok: r.ok, status: r.status, body: j };
        });
      })
      .then(function (res) {
        t.remove();
        if (!res.ok) {
          var msg = errorText(res.body, L.somethingWrong);
          addRow('assistant', msg);
          emit('error', res.body);
          return;
        }
        var reply = res.body.reply || '';
        history.push({ role: 'assistant', content: reply });
        var row = addRow('assistant', reply);
        addSources(row, res.body.sources);
        if (res.body.handoff) addHandoff();
        chime();
        emit('reply', res.body);
        if (!opened && notify) {
          unread += 1;
          dotEl.textContent = unread > 9 ? '9+' : String(unread);
          dotEl.classList.add('on');
        }
      })
      .catch(function (err) {
        t.remove();
        addRow('assistant', L.networkError);
        emit('error', { message: String(err) });
      })
      .then(function () {
        setBusy(false);
      });
  }

  root.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'toggle') toggle();
    if (act === 'close') close();
    if (act === 'send') ask(inputEl.value);
    if (act === 'pick') {
      var fileEl = root.querySelector('.file');
      if (fileEl) fileEl.click();
    }
    if (act === 'drop-image') dropPending();
  });

  var fileInput = root.querySelector('.file');
  if (fileInput) {
    fileInput.addEventListener('change', function () {
      pickImage(fileInput.files && fileInput.files[0]);
      fileInput.value = '';
    });
  }

  inputEl.addEventListener('input', function () {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 96) + 'px';
  });

  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      ask(inputEl.value);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && opened) close();
  });

  if (panel.autoOpen && Number(panel.autoOpenDelay) >= 0) {
    setTimeout(function () {
      if (!opened) open();
    }, Math.min(Math.max(Number(panel.autoOpenDelay) || 6, 1), 120) * 1000);
  }

  // Public hooks so other developers can build on top.
  // 对外暴露的钩子，方便别人在挂件之上做二次开发。
  window.SiteMascot = {
    key: boot.key,
    open: open,
    close: close,
    toggle: toggle,
    ask: function (text) {
      open();
      setTimeout(function () {
        ask(text);
      }, 80);
    },
    reset: function () {
      history = [];
      bodyEl.innerHTML = '';
    },
    config: function () {
      return cfg;
    },
    version: '0.3.3',
  };
})();