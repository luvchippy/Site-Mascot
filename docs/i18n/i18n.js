// Site-Mascot docs i18n runtime.
//
// English is the source language and lives directly in the HTML: every page is
// fully readable without JavaScript. Each translatable node carries one of
//
//   data-i18n="key"          replace the element's text
//   data-i18n-html="key"     replace the element's inner HTML (inline <code>,
//                            <em>, <strong>, <a> must survive translation)
//   data-i18n-content="key"  replace the `content` attribute (meta tags)
//   data-i18n-alt="key"      replace `alt`
//   data-i18n-title="key"    replace `title`
//   data-i18n-aria-label="key"
//
// Switching to another language loads ./<code>.js (an ES module exporting a
// flat `{ key: string }` object) and swaps the nodes in place. Switching back
// to English restores the original markup captured at boot, so the English
// pages never depend on a dictionary.

const STORAGE_KEY = "site-mascot:lang";

export const LANGS = [
  { code: "en", name: "English", short: "EN" },
  { code: "zh-CN", name: "简体中文", short: "中" },
  { code: "ja", name: "日本語", short: "JA" },
  { code: "ko", name: "한국어", short: "KO" },
  { code: "es", name: "Español", short: "ES" },
  { code: "de", name: "Deutsch", short: "DE" },
  { code: "pt-BR", name: "Português", short: "PT" },
];

const DEFAULT_LANG = "en";
const ATTRS = ["content", "alt", "title", "aria-label", "placeholder"];
const HTML_ATTRS = {
  "data-i18n": "text",
  "data-i18n-html": "html",
};

/** @type {Map<Element, {kind: string, value: string, attrs: Map<string, string>}>} */
const origin = new Map();
let current = DEFAULT_LANG;
/** @type {Record<string, string> | null} */
let dict = null;
let switching = false;

const pick = (value) => value ?? "";

function normalize(tag) {
  if (!tag) return null;
  const t = String(tag).toLowerCase();
  if (t.startsWith("zh")) return "zh-CN";
  if (t.startsWith("pt")) return "pt-BR";
  if (t.startsWith("ja")) return "ja";
  if (t.startsWith("ko")) return "ko";
  if (t.startsWith("es")) return "es";
  if (t.startsWith("de")) return "de";
  if (t.startsWith("en")) return "en";
  return null;
}

function readStored() {
  try {
    return normalize(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeStored(lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* private mode, ignore */
  }
}

function detect() {
  const fromQuery = normalize(new URLSearchParams(location.search).get("lang"));
  if (fromQuery) return fromQuery;
  const stored = readStored();
  if (stored) return stored;
  const tags = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of tags) {
    const lang = normalize(tag);
    if (lang) return lang;
  }
  return DEFAULT_LANG;
}

function remember() {
  for (const el of document.querySelectorAll("[data-i18n],[data-i18n-html]")) {
    const kind = el.hasAttribute("data-i18n-html") ? "html" : "text";
    const key = el.getAttribute(kind === "html" ? "data-i18n-html" : "data-i18n");
    if (!key) continue;
    const attrs = new Map();
    for (const attr of ATTRS) {
      const k = el.getAttribute(`data-i18n-${attr}`);
      if (k) attrs.set(attr, el.getAttribute(attr) ?? "");
    }
    origin.set(el, {
      kind,
      value: kind === "html" ? el.innerHTML : el.textContent ?? "",
      attrs,
    });
  }
  // meta tags that only carry an attribute
  for (const el of document.querySelectorAll(`[data-i18n-${ATTRS.join("],[data-i18n-")}]`)) {
    if (origin.has(el)) continue;
    const attrs = new Map();
    for (const attr of ATTRS) {
      const k = el.getAttribute(`data-i18n-${attr}`);
      if (k) attrs.set(attr, el.getAttribute(attr) ?? "");
    }
    if (attrs.size) origin.set(el, { kind: "attr", value: "", attrs });
  }
}

function applyToDom(lang, d) {
  const fallback = lang === DEFAULT_LANG;
  for (const [el, saved] of origin) {
    if (saved.kind === "text") {
      const key = el.getAttribute("data-i18n");
      el.textContent = fallback ? saved.value : pick(d?.[key]) || saved.value;
    } else if (saved.kind === "html") {
      const key = el.getAttribute("data-i18n-html");
      el.innerHTML = fallback ? saved.value : pick(d?.[key]) || saved.value;
    }
    for (const [attr, value] of saved.attrs) {
      const key = el.getAttribute(`data-i18n-${attr}`);
      el.setAttribute(attr, fallback ? value : pick(d?.[key]) || value);
    }
  }
}

async function loadDict(lang) {
  if (lang === DEFAULT_LANG) return null;
  const url = new URL(`./${lang}.js`, import.meta.url);
  const mod = await import(url.href);
  return mod.default ?? mod[lang] ?? {};
}

function syncUrl(lang) {
  const url = new URL(location.href);
  if (lang === DEFAULT_LANG) url.searchParams.delete("lang");
  else url.searchParams.set("lang", lang);
  const next = url.pathname + (url.searchParams.size ? `?${url.searchParams}` : "") + url.hash;
  if (next !== `${location.pathname}${location.search}${location.hash}`) {
    history.replaceState(history.state, "", next);
  }
}

function paintMenu() {
  const menu = document.querySelector(".lang-menu");
  if (!menu) return;
  for (const item of menu.querySelectorAll(".lang-item")) {
    const on = item.dataset.lang === current;
    item.setAttribute("aria-selected", on ? "true" : "false");
    item.classList.toggle("on", on);
  }
  const btn = document.querySelector(".lang-btn");
  if (btn) {
    const entry = LANGS.find((l) => l.code === current);
    btn.setAttribute("data-lang", current);
    btn.setAttribute("aria-label", entry ? `Language: ${entry.name}` : "Language");
    btn.setAttribute("title", entry ? `Language: ${entry.name}` : "Language");
  }
}

async function setLang(lang, { persist = true, updateUrl = true } = {}) {
  if (switching) return;
  switching = true;
  try {
    if (lang !== current || dict === undefined) {
      let next = null;
      try {
        next = await loadDict(lang);
      } catch (err) {
        console.warn(`[i18n] could not load ${lang}`, err);
        lang = DEFAULT_LANG;
      }
      dict = next;
      current = lang;
    }
    document.documentElement.lang = current;
    document.documentElement.dir = "ltr";
    document.documentElement.setAttribute("data-i18n-lang", current);
    applyToDom(current, dict);
    paintMenu();
    if (persist) writeStored(current);
    if (updateUrl) syncUrl(current);
    document.dispatchEvent(new CustomEvent("sm:langchange", { detail: { lang: current } }));
  } finally {
    switching = false;
  }
}

let wired = false;

function mountSwitch() {
  const host = document.querySelector(".top .inner") || document.querySelector("header .wrap") || document.querySelector("header");
  if (!host || document.querySelector(".lang-switch")) return;

  const wrap = document.createElement("div");
  wrap.className = "lang-switch";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "lang-btn";
  btn.innerHTML = '<span aria-hidden="true">🌐</span>';
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-label", "Language");
  btn.setAttribute("title", "Language");

  const menu = document.createElement("div");
  menu.className = "lang-menu";
  menu.setAttribute("role", "listbox");
  menu.hidden = true;

  for (const lang of LANGS) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "lang-item";
    item.dataset.lang = lang.code;
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", "false");
    item.lang = lang.code;
    item.innerHTML = `<span class="lang-check" aria-hidden="true">✓</span><span class="lang-name"></span><span class="lang-code">${lang.short}</span>`;
    item.querySelector(".lang-name").textContent = lang.name;
    item.addEventListener("click", async () => {
      await setLang(lang.code);
      close();
      btn.focus();
    });
    menu.append(item);
  }

  const close = () => {
    menu.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  };

  btn.addEventListener("click", (event) => {
    event.stopPropagation();
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) menu.querySelector(".lang-item.on")?.focus();
  });

  menu.addEventListener("click", (event) => event.stopPropagation());
  document.addEventListener("click", close);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!menu.hidden) {
        close();
        btn.focus();
      }
    }
  });

  wrap.append(btn, menu);
  host.append(wrap);
  paintMenu();
}

function boot() {
  if (wired) return;
  wired = true;
  remember();
  mountSwitch();
  const lang = detect();
  if (lang !== DEFAULT_LANG) {
    // paint as soon as possible; the page stays English until the dictionary lands
    setLang(lang, { persist: false });
  } else {
    paintMenu();
    current = DEFAULT_LANG;
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}

// Expose a tiny API for the "switch language" link in footers and for tests.
globalThis.siteMascotLang = {
  get: () => current,
  set: (lang) => setLang(normalize(lang) ?? DEFAULT_LANG),
  languages: LANGS.map((l) => l.code),
};