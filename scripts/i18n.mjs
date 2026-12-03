#!/usr/bin/env node
// i18n tooling for the GitHub Pages docs.
// 文档站（GitHub Pages）的多语言工具。
//
//   node scripts/i18n.mjs extract   regenerate docs/i18n/en.json from the HTML
//   node scripts/i18n.mjs extract   从 HTML 重新生成 docs/i18n/en.json
//   node scripts/i18n.mjs check     verify every locale covers every key
//   node scripts/i18n.mjs check     校验每个语种是否覆盖了所有 key
//
// English lives in the HTML itself; the extractor reads the `data-i18n*`
// attributes back out so translators get one flat key -> English table and CI
// can catch drift.
//
// 英文原文就写在 HTML 里，抽取脚本从 `data-i18n*` 属性把它读回来，
// 这样译者拿到一张扁平的 key -> 英文对照表，CI 也能发现漏翻或多余的 key。

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const I18N_DIR = join(ROOT, "docs/i18n");

const PAGES = [
  "docs/index.html",
  "docs/docs/index.html",
  "docs/docs/cloudflare-cli.html",
  "docs/docs/cloudflare-dashboard.html",
];

// Language files that must exist: same list as the READMEs.
// 必须存在的语种文件，和 README 那套列表保持一致。
export const LOCALES = ["zh-CN", "ja", "ko", "es", "de", "pt-BR"];
const ATTRS = ["content", "alt", "title", "aria-label", "placeholder"];
const ATTR_DATA = new Set(ATTRS.map((a) => `data-i18n-${a}`));

/**
 * Collapse source indentation so a translated string is one clean line.
 * 压掉源码里的缩进，让每条译文都变成干干净净的一整行。
 */
const tidy = (html) => html.replace(/\s+/g, " ").trim();
const untag = (html) => tidy(html.replace(/<[^>]+>/g, " "));

/**
 * Index of the matching close tag for an opening tag starting at `from`.
 * 从 `from` 这个开标签开始，找到与它配对的闭标签位置（按嵌套深度算，不靠正则贪婪）。
 */
function closeTagEnd(html, tag, from) {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
  re.lastIndex = from;
  let depth = 1;
  let m;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return { start: m.index, end: re.lastIndex };
  }
  throw new Error(`unclosed <${tag}>`);
}

function parseTag(tagText) {
  const attrs = new Map();
  const re = /([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(tagText))) attrs.set(m[1].toLowerCase(), m[2]);
  return attrs;
}

export function extract() {
  const entries = new Map(); // key -> { en, kind, page } / key -> { 英文, 类型, 来源页 }
  const conflicts = [];
  const seen = new Set();

  for (const page of PAGES) {
    const html = readFileSync(join(ROOT, page), "utf8");
    const tagRe = /<([a-zA-Z][\w-]*)\b([^>]*)>/g;
    let m;
    while ((m = tagRe.exec(html))) {
      const tag = m[1].toLowerCase();
      const attrs = parseTag(m[2]);
      const keys = [...attrs.keys()].filter((k) => k === "data-i18n" || k.startsWith("data-i18n-"));
      if (!keys.length) continue;
      for (const attr of keys) {
        const key = attrs.get(attr).trim();
        if (!key) continue;
        let en;
        let kind;
        if (attr === "data-i18n" || attr === "data-i18n-html") {
          if (tag === "meta" || tag === "link" || tag === "img" || tag === "br" || tag === "input") {
            throw new Error(`${page}: ${attr}="${key}" on a void <${tag}>; use data-i18n-content / -alt`);
          }
          const { start } = closeTagEnd(html, tag, tagRe.lastIndex);
          const inner = html.slice(tagRe.lastIndex, start);
          en = attr === "data-i18n-html" ? tidy(inner) : untag(inner);
          kind = attr === "data-i18n-html" ? "html" : "text";
        } else if (ATTR_DATA.has(attr)) {
          const name = attr.slice("data-i18n-".length);
          en = tidy(attrs.get(name) ?? "");
          kind = `attr:${name}`;
        } else {
          throw new Error(`${page}: unknown attribute ${attr} (key "${key}")`);
        }
        seen.add(key);
        const prev = entries.get(key);
        if (prev) {
          if (prev.en !== en) {
            conflicts.push({ key, page, first: prev.page, prev: prev.en, next: en });
          }
          continue;
        }
        entries.set(key, { en, kind, page });
      }
    }
  }

  return { entries, conflicts };
}

function loadLocale(dir, code) {
  const file = join(dir, `${code}.js`);
  return import(pathToFileURL(file).href);
}

const fmt = (v) => (v.length > 76 ? `${v.slice(0, 73)}...` : v);

/**
 * Inline markup that must survive translation: open tags and link targets.
 * 译文里必须原样保留的行内标记：开闭标签和链接地址。
 */
function markup(value) {
  const tags = [...value.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b[^>]*>/g)].map((m) => `${m[1]}${m[2].toLowerCase()}`);
  const hrefs = [...value.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  return { tags, hrefs };
}

const VOID = new Set(["br", "hr", "img", "input", "wbr", "source"]);

function balanced(tags) {
  const stack = [];
  for (const t of tags) {
    if (VOID.has(t.replace(/^\//, ""))) continue;
    if (t.startsWith("/")) {
      if (stack.pop() !== t.slice(1)) return false;
    } else {
      stack.push(t);
    }
  }
  return stack.length === 0;
}

async function main() {
  const mode = process.argv[2] ?? "check";
  const { entries, conflicts } = extract();

  if (mode === "extract") {
    const out = {};
    for (const [key, v] of entries) out[key] = v.en;
    writeFileSync(join(I18N_DIR, "en.json"), `${JSON.stringify(out, null, 2)}\n`, "utf8");
    const pages = {};
    for (const [key, v] of entries) pages[key] = v.page;
    writeFileSync(join(I18N_DIR, "keys.json"), `${JSON.stringify(pages, null, 2)}\n`, "utf8");
    console.log(`wrote docs/i18n/en.json (${entries.size} strings)`);
    if (conflicts.length) {
      console.error(`\n${conflicts.length} key conflict(s):`);
      for (const c of conflicts) {
        console.error(`  ${c.key}  ${c.first}\n    ${fmt(c.prev)}\n    ${fmt(c.next)} (${c.page})`);
      }
      process.exit(1);
    }
    return;
  }

  let failed = false;
  if (conflicts.length) {
    failed = true;
    console.error(`key conflicts: ${conflicts.map((c) => c.key).join(", ")}`);
  }
  const en = JSON.parse(readFileSync(join(I18N_DIR, "en.json"), "utf8"));
  const enKeys = Object.keys(en);
  const stale = enKeys.filter((k) => !entries.has(k));
  if (stale.length) {
    failed = true;
    console.error(`en.json is stale (run "node scripts/i18n.mjs extract"): ${stale.join(", ")}`);
  }

  for (const code of LOCALES) {
    const file = join(I18N_DIR, `${code}.js`);
    let dict;
    try {
      const mod = await loadLocale(I18N_DIR, code);
      dict = mod.default ?? mod[code];
    } catch (err) {
      failed = true;
      console.error(`\n✗ ${code}.js: cannot be imported (${err.message})`);
      continue;
    }
    if (!dict || typeof dict !== "object") {
      failed = true;
      console.error(`\n✗ ${code}.js: no default export object`);
      continue;
    }
    const keys = Object.keys(dict);
    const missing = enKeys.filter((k) => !(k in dict));
    const extra = keys.filter((k) => !(k in en));
    const empty = keys.filter((k) => typeof dict[k] !== "string" || !dict[k].trim());
    const untranslated = keys.filter(
      (k) => typeof dict[k] === "string" && dict[k].trim() && dict[k].trim() === en[k]?.trim() && dict[k].trim().length > 3,
    );
    const literalTags = keys.filter(
      (k) => entries.get(k)?.kind === "text" && /<\/?[a-z][^>]*>/i.test(dict[k] ?? ""),
    );
    const brokenMarkup = keys.filter((k) => {
      const source = en[k];
      if (!source || typeof dict[k] !== "string") return false;
      const expect = markup(source);
      const actual = markup(dict[k]);
      if (!balanced(actual.tags)) return true;
      const sameTags =
        expect.tags.length === actual.tags.length &&
        [...expect.tags].sort().join(",") === [...actual.tags].sort().join(",");
      const sameHrefs = expect.hrefs.join("|") === actual.hrefs.join("|");
      return !sameTags || !sameHrefs;
    });
    const problems = missing.length + extra.length + empty.length + brokenMarkup.length;
    if (problems) failed = true;
    const mark = problems ? "✗" : "✓";
    console.log(
      `${mark} ${code.padEnd(6)} ${String(keys.length).padStart(3)} strings` +
        (missing.length ? `  missing ${missing.length}` : "") +
        (extra.length ? `  unknown ${extra.length}` : "") +
        (empty.length ? `  empty ${empty.length}` : ""),
    );
    if (missing.length) console.log(`    missing: ${missing.slice(0, 40).join(", ")}${missing.length > 40 ? " …" : ""}`);
    if (extra.length) console.log(`    unknown: ${extra.slice(0, 40).join(", ")}${extra.length > 40 ? " …" : ""}`);
    if (empty.length) console.log(`    empty: ${empty.slice(0, 40).join(", ")}`);
    if (untranslated.length) console.log(`    same as English (check on purpose): ${untranslated.join(", ")}`);
    if (literalTags.length) console.log(`    markup in a plain-text key (will be escaped): ${literalTags.join(", ")}`);
    if (brokenMarkup.length) console.log(`    inline markup lost/altered (${brokenMarkup.length}): ${brokenMarkup.slice(0, 20).join(", ")}`);
  }

  console.log(`\n${enKeys.length} English strings in ${PAGES.length} pages`);
  if (failed) {
    console.error("i18n check: FAILED");
    process.exit(1);
  }
  console.log("i18n check: OK");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}