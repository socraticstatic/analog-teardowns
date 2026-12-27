#!/usr/bin/env node
// The Spanish pages, written from the English ones. Never edit a file under
// es/ by hand: change the English page, give the changed lines their Spanish
// in i18n/es.json, and build.
//   node scripts/build-es.mjs              write every Spanish page
//   node scripts/build-es.mjs todo [TEXT]  list the lines with no Spanish, numbered (only in files whose path has TEXT)
//   node scripts/build-es.mjs apply FILE   take "number<TAB>Spanish" lines into i18n/es.json; "-" marks a string that is not words
//   node scripts/build-es.mjs prune        drop Spanish whose English is gone
//
// es/ mirrors the site: es/spinner/live.html runs spinner/live.html's code.
// A script gets a Spanish twin when it holds words, or loads one that does.
// Everything else (models, pictures, typefaces, three.js) is loaded from the
// English page's own folder, so nothing heavy is stored twice.
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix } from 'node:path';
import { rewritePage, tagsOf } from './lib/html-lines.mjs';
import { rewriteScript } from './lib/js-lines.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = 'https://socraticstatic.github.io/analog-teardowns/';
// The pen page belongs to Pen Paper & Ink, which is in English and Japanese.
const OUTSIDE = /^(es|fountain-pen|vendor|node_modules|tests|scripts|shared|i18n|licenses|\..*)(\/|$)/;
const TEXTS = ['steps', 'text'];   // where a clock's live/<id>.json keeps words; its parts' names are said beside the English ones

const walk = (dir, root) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
  const p = posix.join(dir, e.name);
  return OUTSIDE.test(p) ? [] : e.isDirectory() ? walk(p, root) : [p];
});
const back = (file) => '../'.repeat(file.split('/').length - 1);

/** The address of a page's twin. In English the two landings and their models answer to conscious-shell.com; in Spanish they are only here. */
const HOME = /^https:\/\/conscious-shell\.com\/(spinner|reunion-tower)(\/live)?$/;
export const twinUrl = (url) => (HOME.test(url) ? url.replace(HOME, (_, name, live) => `${SITE}es/${name}/${live ? 'live.html' : ''}`) : `${SITE}es/${url.slice(SITE.length)}`);

/** Everything the build would write, as { file: text }, and what stops it. Writes nothing. */
export function build(root = ROOT) {
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const dict = JSON.parse(read('i18n/es.json'));
  const leave = new Set(dict.leave), names = new Set(dict.names), used = new Set(), missing = new Map(), wrong = [];
  const files = walk('', root), pages = files.filter((f) => f.endsWith('.html')), scripts = files.filter((f) => f.endsWith('.js') && !/\/assets\//.test(f));
  const texts = files.filter((f) => /^grandfather-clocks\/live\/\w+\.json$/.test(f) && JSON.parse(read(f)).steps);

  let now = '';
  const say = (en, label = false) => {
    const text = en.replace(/&amp;/g, '&');   // "&" is written two ways in markup and data: one line, one Spanish
    if (label && dict.words[now]?.[text]) { used.add(`${now} ${text}`); return dict.words[now][text]; }
    if (names.has(text) || (leave.has(text) && !label)) { used.add(text); return en; }
    const es = dict.lines[text];
    if (es === undefined) { if (!missing.has(text)) missing.set(text, now); return en; }
    used.add(text);
    const spaced = text.match(/^\s*/)[0] + es.trim() + text.match(/\s*$/)[0];   // the space that joins a line to the next one is the English line's
    return en === text ? spaced : spaced.replace(/&(?!#?\w+;)/g, '&amp;');
  };

  // which scripts need a twin
  const speaks = new Set(), loads = {};
  for (const f of scripts) {
    const code = read(f);
    loads[f] = [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.[^'"]+)['"]/g)].map((m) => posix.join(posix.dirname(f), m[1]));
    rewriteScript(code, { say: (t, label) => { if (label || !leave.has(t)) speaks.add(f); else used.add(t); return t; }, words: dict.words[f] });
  }
  for (let grew = true; grew;) { grew = false; for (const f of scripts) if (!speaks.has(f) && loads[f].some((g) => speaks.has(g))) { speaks.add(f); grew = true; } }
  const twins = new Set([...pages, ...speaks, ...texts]);

  /** An address inside `file`, as its Spanish twin must write it. `full` is the whole string when `s` is only its start. */
  const address = (file) => (s, full = s) => {
    if (/^url:/.test(s)) return `url:${address(file)(s.slice(4))}`;   // the flying page's name for a file beside it
    if (!s || /^(\w+:|#|\/|\?)/.test(s) || !/^[\w.@/-]+([?#].*)?$/.test(s) || !/[/.]/.test(s)) return s;
    const [, path, rest = ''] = s.match(/^([^?#]*)(.*)$/);
    let to = posix.join(posix.dirname(file), path);
    if (to.startsWith('..')) return s;
    if (!existsSync(join(root, to)) && !(full !== s && path.includes('/') && existsSync(join(root, posix.dirname(to))))) return s;
    if (twins.has(to)) return s;
    if (existsSync(join(root, to)) && statSync(join(root, to)).isDirectory()) {
      if (twins.has(posix.join(to, 'index.html'))) return s;
      if (full.endsWith('.json') && texts.some((t) => t.startsWith(to))) return s;
      if (!path.endsWith('/')) return s;
    }
    if (to === '.') to = '';
    return `../${back(file)}${to}${rest}`;
  };
  const abroad = (url) => {   // a whole address: this site's own pages, and conscious-shell.com's
    if (url.startsWith(SITE)) {
      const [path, hash = ''] = url.slice(SITE.length).split('#');
      const f = path === '' || path.endsWith('/') ? `${path}index.html` : path;
      return pages.includes(f) ? twinUrl(SITE + path) + (hash && `#${hash}`) : url;
    }
    return HOME.test(url) ? twinUrl(url) : /^https:\/\/conscious-shell\.com\/?$/.test(url) ? 'https://conscious-shell.com/es' : url;
  };

  const out = {};
  for (const f of pages) {
    now = f;
    const here = address(f), html = read(f);
    const css = (s) => s.replace(/url\((['"]?)([^'")]+)\1\)/g, (_, q, u) => `url(${q}${here(u)}${q})`);
    const own = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] ?? SITE + f;
    let es;
    try {
      es = rewritePage(html, {
        say,
        keep: (t) => names.has(t) || /^https?:\S+$/.test(t),
        script: (tag) => {
          const [, open, code, close] = tag.match(/^(<script[^>]*>)([\s\S]*?)(<\/script>)$/);
          if (/type="importmap"/.test(open)) return open + code.replace(/"(\.[^"]+)"/g, (_, p) => `"${here(p)}"`) + close;
          return code.trim() ? open + rewriteScript(code, { say, path: here, words: dict.words[f], module: /type="module"/.test(open) }) + close : tag;
        },
      });
    } catch (e) { throw new Error(`${f}: ${e.message}`); }
    const swap = `<a class="lang" href="../${back(f)}${f.replace(/index\.html$/, '')}" lang="en" hreflang="en">English</a>`;
    es = es
      .replace('<html lang="en"', '<html lang="es"')
      .replace(/<style[\s\S]*?<\/style>/g, css)
      .replace(SWITCH, '<a data-switch>')
      .replace(/<(?!script\b)[a-z][^<>]*>/g, (tag) => tag.replace(/(\s(?:href|src|poster)=")([^"]+)(")/g, (_, a, u, z) => a + (/^https:/.test(u) && !tag.startsWith('<link') ? abroad(u) : here(u)) + z).replace(/(\sstyle=")([^"]+)(")/g, (_, a, u, z) => a + css(u) + z))
      .replace(/<script\b[^>]*\ssrc="[^"]+"[^>]*>/g, (tag) => tag.replace(/(\ssrc=")([^"]+)/, (_, a, u) => a + here(u)))
      .replace('<a data-switch>', swap)
      .replace(`<link rel="canonical" href="${own}"`, `<link rel="canonical" href="${twinUrl(own)}"`)
      .replace(/(<meta property="og:url" content=")([^"]+)/, (_, a, u) => a + twinUrl(u))
      .replace(/(<meta property="og:type"[^>]*>)/, '$1\n<meta property="og:locale" content="es_419">')
      .replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (_, a, ld, z) => a + ld.replace(/"url":"([^"]+)"/g, (m, u) => `"url":"${/conscious-shell/.test(u) ? u : abroad(u)}"`) + z);
    if (!SWITCH.test(html)) wrong.push(`${f}: no way to the Spanish page (<a class="lang" ...>Español</a>)`);
    out[`es/${f}`] = alternates(es, own);
    out[f] = alternates(html, own).replace(SWITCH, `<a class="lang" href="${back(f)}es/${f.replace(/index\.html$/, '')}" lang="es" hreflang="es">Español</a>`);
  }
  for (const f of speaks) { now = f; out[`es/${f}`] = `// Written by scripts/build-es.mjs from ${f}. Change that file, not this one.\n${rewriteScript(read(f), { say, path: address(f), words: dict.words[f] })}`; }
  for (const f of texts) {
    now = f;
    const data = JSON.parse(read(f));
    const deep = (v) => (typeof v === 'string' ? (/[A-Za-zÀ-ÿ]{2}/.test(v) ? say(v) : v) : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v);
    for (const k of TEXTS) if (data[k]) data[k] = deep(data[k]);
    for (const p of Object.values(data.parts)) p[4] = say(p[0]);
    out[`es/${f}`] = JSON.stringify(data);
  }

  for (const [en, es] of Object.entries(dict.lines)) {
    if (tagsOf(en) !== tagsOf(es)) wrong.push(`the tags differ: ${en}`);
    if (slots(en) !== slots(es)) wrong.push(`the \${n} differ: ${en}`);
    if (/\u2014/.test(es) && !/\u2014/.test(en)) wrong.push(`em dash: ${es}`);
  }
  const unused = [...Object.entries(dict.words).flatMap(([f, w]) => Object.keys(w).map((k) => `${f} ${k}`)), ...Object.keys(dict.lines), ...dict.leave, ...dict.names].filter((k) => !used.has(k) && !names.has(k));
  return { files: out, missing, unused, wrong, dict };
}

const slots = (s) => [...s.matchAll(/\$\{(\d+)[^}]*\}/g)].map((m) => m[1]).sort().join();
const SWITCH = /<a class="lang"[^>]*>[^<]*<\/a>/;
/** Both pages of a pair name both. */
function alternates(html, own) {
  const links = [['en', own], ['es', twinUrl(own)], ['x-default', own]].map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${u}">`).join('\n');
  const clean = html.replace(/<link rel="alternate" hreflang="[^"]*"[^>]*>\n?/g, '');
  return /<link rel="canonical"/.test(clean) ? clean.replace(/(<link rel="canonical" href="[^"]*"\s*\/?>\n?)/, (m) => `${m.trimEnd()}\n${links}\n`) : clean.replace('<style>', `${links}\n<style>`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, arg = ''] = process.argv.slice(2);
  const { files, missing, unused, wrong, dict } = build();
  const save = () => writeFileSync(join(ROOT, 'i18n/es.json'), `${JSON.stringify(dict, null, 1)}\n`);
  if (command === 'todo') {
    [...missing].forEach(([l, f], i) => { if (f.includes(arg)) console.log(`${i + 1}\t${l.replace(/\n/g, '\\n')}`); });
  } else if (command === 'apply') {
    const list = [...missing.keys()];
    for (const row of readFileSync(arg, 'utf8').split('\n').filter(Boolean)) {
      const [n, es] = row.split('\t');
      const en = list[n - 1];
      if (!en || !es) throw new Error(`no such line, or no Spanish: ${row}`);
      if (es === '-') dict.leave.push(en); else dict.lines[en] = es.trim().replace(/\\n/g, '\n');
    }
    save();
  } else if (command === 'prune') {
    const gone = new Set(unused);
    dict.leave = dict.leave.filter((l) => !gone.has(l));
    for (const l of unused) delete dict.lines[l];
    for (const [f, w] of Object.entries(dict.words)) for (const k in w) if (gone.has(`${f} ${k}`)) delete w[k];
    save();
    console.log(`${unused.length} dropped`);
  } else {
    for (const [l, f] of missing) console.error(`no Spanish (${f}): ${l}`);
    for (const l of unused) console.error(`Spanish for a line that is gone (build-es prune): ${l}`);
    for (const l of wrong) console.error(l);
    if ((missing.size || unused.length || wrong.length) && command !== 'draft') process.exit(1);
    rmSync(join(ROOT, 'es'), { recursive: true, force: true });
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(dirname(join(ROOT, f)), { recursive: true });
      writeFileSync(join(ROOT, f), text);
    }
    console.log(`${Object.keys(files).filter((f) => /^es\/.*html$/.test(f)).length} Spanish pages, ${Object.keys(dict.lines).length} lines`);
  }
}
