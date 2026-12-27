// The words in a page's markup: finds every line a reader sees, hears or finds
// in a search result, and writes the page again with other words in its place.
//
// A line is a run of text with its inline tags (a, b, em, span...) left in
// place, so the Spanish carries the same tags. Where a block only holds
// separate pieces side by side, each piece is its own line.

const VOID = new Set(['br', 'wbr', 'img', 'meta', 'link', 'input', 'source', 'hr', 'track']);
const INLINE = new Set(['a', 'b', 'i', 'em', 'strong', 'small', 'span', 'br', 'wbr', 'code', 'sup', 'time']);
const ATTRS = new Set(['alt', 'aria-label', 'title', 'placeholder']);
const METAS = /^(description|og:title|og:description|og:image:alt|twitter:title|twitter:description|twitter:image:alt)$/;
const JSON_TEXT = new Set(['name', 'headline', 'description', 'text', 'caption', 'jobTitle', 'about', 'genre', 'serviceType', 'alternateName']);
const isName = (type, key) => key === 'name' && /^(Organization|City|Person)$/.test(type);
const HAS_WORD = /[A-Za-zÀ-ÿ]{2}/;

export const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (s) => s.replace(/&(?!(?:amp|quot|lt|gt|#\d+|nbsp);)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** HTML into a flat list: text, open tag, close tag, or a whole script/style/svg/comment. */
function tokens(html) {
  const out = [];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(script|style|svg)\b[\s\S]*?<\/\1>|<\/([\w-]+)\s*>|<([\w-]+)((?:\s[^<>]*?)?)\/?>/gi;
  let at = 0;
  for (const m of html.matchAll(re)) {
    if (m.index > at) out.push({ kind: 'text', raw: html.slice(at, m.index) });
    if (m[2]) out.push({ kind: 'close', tag: m[2].toLowerCase(), raw: m[0] });
    else if (m[3]) out.push({ kind: 'open', tag: m[3].toLowerCase(), raw: m[0], void: VOID.has(m[3].toLowerCase()) });
    else out.push({ kind: 'whole', raw: m[0] });
    at = m.index + m[0].length;
  }
  if (at < html.length) out.push({ kind: 'text', raw: html.slice(at) });
  return out;
}

function tree(html) {
  const root = { kind: 'root', kids: [] };
  const stack = [root];
  for (const t of tokens(html)) {
    const here = stack.at(-1);
    if (t.kind === 'close') {
      if (here.tag !== t.tag) throw new Error(`</${t.tag}> closes <${here.tag}>`);
      here.end = t.raw;
      stack.pop();
    } else {
      here.kids.push(t);
      if (t.kind === 'open' && !t.void) { t.kids = []; stack.push(t); }
    }
  }
  if (stack.length > 1) throw new Error(`<${stack.at(-1).tag}> is never closed`);
  return root;
}

const inlineOnly = (n) => n.kind === 'text' || (n.kind === 'open' && INLINE.has(n.tag) && (n.kids || []).every(inlineOnly));
const raw = (n) => (n.kind === 'open' ? n.raw + (n.kids || []).map(raw).join('') + (n.end || '') : n.raw);

/** `say` answers for a line, `keep` for a line that is a name, `script` for a script element that is not data. */
export function rewritePage(html, { say, keep = () => false, script = (tag) => tag }) {
  const line = (text) => {
    const [, a, mid, z] = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const words = mid.replace(/<[^>]+>/g, ' ');
    return !HAS_WORD.test(words.replace(/&#?\w+;/g, ' ')) || keep(decode(words).replace(/\s+/g, ' ').trim()) ? text : a + say(mid) + z;
  };
  const tag = (n) => {
    if (n.tag === 'meta') {
      const name = (n.raw.match(/\b(?:name|property)="([^"]+)"/) || [])[1] || '';
      return METAS.test(name) ? n.raw.replace(/(\bcontent=")([^"]*)(")/, (_, a, v, z) => a + attr(decode(line(decode(v)))) + z) : n.raw;
    }
    return n.raw.replace(/(\s([\w-]+)=")([^"]+)(")/g, (all, a, name, v, z) => (ATTRS.has(name) ? a + attr(line(decode(v))) + z : all));
  };
  const inJson = (v, key, type = '') => {
    if (typeof v === 'string') return JSON_TEXT.has(key) && !isName(type, key) ? line(v) : v;
    if (Array.isArray(v)) return v.map((x) => inJson(x, key, type));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, inJson(x, k, v['@type'])]));
    return v;
  };
  const whole = (n) => {
    const ld = n.raw.match(/^(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)$/);
    if (ld) return `${ld[1]}${JSON.stringify(inJson(JSON.parse(ld[2]), ''))}${ld[3]}`;
    return n.raw.startsWith('<script') ? script(n.raw) : n.raw;
  };
  const block = (kids) => {
    const direct = kids.some((k) => k.kind === 'text' && HAS_WORD.test(k.raw.replace(/&\w+;/g, ' ')));
    if (direct && kids.every(inlineOnly)) {
      // Attributes inside a line are said with the line.
      return line(kids.map(raw).join(''));
    }
    return kids.map((k) => {
      if (k.kind === 'text') return line(k.raw);
      if (k.kind === 'whole') return whole(k);
      return tag(k) + block(k.kids || []) + (k.end || '');
    }).join('');
  };
  return block(tree(html).kids);
}

/** The tags of a line, in no order: the Spanish must carry the same ones. */
export const tagsOf = (s) => (s.match(/<[^>]+>/g) || []).map((t) => t.replace(/\s(lang|hreflang|aria-label|title)="[^"]*"/g, '')).sort().join('');
