// The words inside a script: finds every string a reader will see, and writes
// the script again with other words in their place. Nothing but those strings
// changes, so the Spanish page runs the English page's code.
//
// A string counts as words when it reads like a phrase, or when it stands
// where these pages keep their words: `title: "Bell"`, or a part's name beside
// its id. `${...}` inside a template travels as ${1}, ${2}: minified names
// differ from page to page and the words around them do not.
import { parse } from 'acorn';

const WORDS_IN = new Set(['title', 'text', 'name', 'label', 'note', 'truth', 'truthCase', 'how', 'src', 'key', 'about', 'aboutShut', 'back', 'next', 'hint', 'touch', 'go', 'run', 'stop', 'slow', 'true', 'turn', 'left', 'clocks', 'said', 'sub', 'head', 'maker', 'place', 'basis', 'line', 'words', 'alt', 'ariaLabel', 'year', 'textContent', 'innerHTML', 'innerText']);
const CODE = [
  /^(https?:|data:|\.{0,2}\/|#|\.[\w-]+$)/, /^[\w./-]+\.(html|js|json|bin|webp|png|jpg|glb|css)(#.*)?$/, /THREE\.|GLSL|gl_|WebGL|attribute|uniform |varying |precision |void main|vec[234]/,
  /^[MmLl]\s?-?[\d.]/, /\b(px|rgba?|translate|rotate|scale|gradient|serif|monospace|ease|cubic-bezier)\b/i, /^\(?(hover|min-|max-|prefers|pointer)/, /^use strict$/, /[{};]\s*$/, /^[a-z]+(-[a-z0-9]+)+( [a-z-]+)*$/, /^[a-z]+ [a-z]+-[a-z-]+$/, /=>/, /^[\s,.>#\w-]*\[[\w-]+/,
];
const spoken = (t) => [t.replace(/<[^>]*>/g, ' '), ...[...t.matchAll(/\s(?:aria-label|title|alt|data-label|placeholder)="([^"]*)"/g)].map((m) => m[1])].join(' ').replace(/\$\{\d+\}/g, ' ').replace(/&\w+;/g, ' ').trim();
const PROSE = /[a-zà-ÿ,’'"”)] [a-zà-ÿ]+( [\w’',.:;-]+){3}/;   // five words running: a sentence, whatever its words
const isWords = (t, placed) => {
  if (/^[A-Z][a-z]* ([\w’',.:°()-]+ )+[a-z]+;$/.test(t)) return true;   // half a sentence, up to its semicolon
  if (CODE.some((re) => re.test(t.replace(/(\$\{\d+\}\s*)+$/, ''))) && !(PROSE.test(t) && !/[{};=]|\w\(/.test(t))) return false;
  if (/^\$\{\d+\} [a-z]{4,}$|^[A-Za-z][a-z]{3,} \$\{\d+\}$/.test(t)) return true;   // "${1} degrees", "doors ${1}"
  const s = spoken(t);
  if (!/[A-Za-zÀ-ÿ]{2}/.test(s)) return false;
  if (placed && /^by \d+$/.test(s)) return true;
  if (/^(\w+ )?\d[\d.,]* [a-z]{2,}\*?( \d+)?$/.test(s) && !/ es$/.test(s)) return placed || !/ (px|mm|ms|ft|in|m|sans|normal|italic)$/.test(s);   // "30 teeth", "1760 to 1800"
  return /[A-Za-zÀ-ÿ,.]\s+[A-Za-zÀ-ÿ(]/.test(s) || (placed && /^[A-Za-zÀ-ÿ’'.,:?!-]+$/.test(s) && !/[a-z][A-Z]/.test(s)) || (/<\w/.test(t) && /[A-Za-z]{3}/.test(s));
};

function* children(node) {
  for (const k in node) {
    if (k === 'type' || k === 'start' || k === 'end') continue;
    const v = node[k];
    if (Array.isArray(v)) { for (const x of v) if (x && x.type) yield [x, k, v]; } else if (v && v.type) yield [v, k, null];
  }
}

/** `say(words)` answers for each; `path(string)` for each string that is an address; `words` are this file's one-word labels, which nothing else gives away. */
export function rewriteScript(code, { say, path = (s) => s, words = {}, module = true }) {
  const ast = parse(code, { ecmaVersion: 'latest', sourceType: module ? 'module' : 'script', allowAwaitOutsideFunction: true });
  const quote = (s) => JSON.stringify(s).replace(/<\//g, '<\\/').replace(/[\u2028\u2029]/g, (c) => (c === '\u2028' ? '\\u2028' : '\\u2029'));
  const tick = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$(?=\{)/g, '\\$').replace(/<\/script/g, '<\\/script');
  const render = (node) => {   // the node's source with its strings changed
    const edits = [];
    const visit = (n, placed) => {
      if (n.type === 'Literal' && typeof n.value === 'string') {
        const to = path(n.value);
        if (placed === 'label') { if (/[A-Za-z]{2}/.test(n.value)) { const es = say(n.value, true); if (es !== n.value) edits.push([n.start, n.end, quote(es)]); } } else if (Object.hasOwn(words, n.value)) edits.push([n.start, n.end, quote(say(n.value, true))]);
        else if (to !== n.value) edits.push([n.start, n.end, quote(to)]);
        else if (isWords(n.value, placed)) { const es = say(n.value); if (es !== n.value) edits.push([n.start, n.end, quote(es)]); }
        return;
      }
      if (n.type === 'TemplateLiteral') {
        const inner = n.expressions.map((e) => render(e));
        const cooked = n.quasis.map((q, i) => q.value.cooked + (i < inner.length ? `\${${i + 1}}` : '')).join('');
        const first = n.quasis[0].value.cooked;
        const words = isWords(cooked, placed);
        const es = words ? say(cooked) : cooked;
        const to = es === cooked && first ? path(first, cooked) : first;
        const text = to !== first ? to + es.slice(first.length) : es;
        // ${1|going=marcha|strike=sonería} puts words in place of what the first ${} says
        const out = text.replace(/\$\{(\d+)((?:\|[^|=}]+=[^|}]*)*)\}|([^$]+|\$)/g, (_, k, words, plain) => {
          if (plain !== undefined) return tick(plain);
          const map = words && Object.fromEntries(words.slice(1).split('|').map((w) => w.split('=')));
          return `\${${map ? `(${JSON.stringify(map)})[${inner[k - 1]}]` : inner[k - 1]}}`;
        });
        if (es !== cooked || to !== first || n.expressions.some((e, i) => inner[i] !== code.slice(e.start, e.end))) edits.push([n.start, n.end, `\`${out}\``]);
        return;
      }
      if (n.type === 'TaggedTemplateExpression') return;
      if (n.type === 'BinaryExpression' && /^[=!]==?$/.test(n.operator)) { for (const [c] of children(n)) if (c.type !== 'Literal') visit(c, false); return; }
      if (n.type === 'SwitchCase') { for (const c of n.consequent) visit(c, false); return; }
      if (n.type === 'MemberExpression') { visit(n.object, false); if (n.computed && n.property.type !== 'Literal') visit(n.property, false); return; }
      if (n.type === 'Property') {
        if (n.computed) visit(n.key, false);
        if (typeof n.key.value === 'number' && n.value.type === 'ArrayExpression' && n.value.elements.length === 2 && n.value.elements.every((e) => typeof e?.value === 'string')) {
          visit(n.value.elements[0], 'label'); visit(n.value.elements[1], true); return;   // steps: { 2: ["Bell", "The bell keeper, ..."] }
        }
        if (n.key.name === 'views' && n.value.type === 'ArrayExpression') {   // views: [["strike", "Striking", "The plates are gone...", "The striking train, alone"]]
          for (const v of n.value.elements) if (v?.type === 'ArrayExpression') v.elements.forEach((e, i) => { if (i) visit(e, i === 1 ? 'label' : true); });
          return;
        }
        if (n.key.name === 'point' && n.value.type === 'ArrayExpression') {   // point: [["cornice", at], ...] names what a line points to
          for (const e of n.value.elements) if (e?.type === 'ArrayExpression') e.elements.forEach((x, i) => visit(x, i ? false : 'label')); else if (e) visit(e, false);
          return;
        }
        visit(n.value, WORDS_IN.has(n.key.name ?? n.key.value) || (n.key.name === 'show' && /^[A-Z]/.test(n.value.value))); return;
      }
      if (n.type === 'AssignmentExpression') { visit(n.left, false); visit(n.right, n.left.type === 'MemberExpression' && WORDS_IN.has(n.left.property.name)); return; }
      if (n.type === 'ConditionalExpression') { visit(n.test, false); visit(n.consequent, placed); visit(n.alternate, placed); return; }
      if (n.type === 'LogicalExpression') { visit(n.left, placed); visit(n.right, placed); return; }
      if (n.type === 'CallExpression' && n.arguments.length >= 4 && n.arguments[0].type === 'Literal' && n.arguments[1].type === 'Literal' && typeof n.arguments[1].value === 'string' && n.arguments[2].type === 'Literal' && typeof n.arguments[2].value === 'number') {
        visit(n.callee, false); n.arguments.forEach((a, i) => { if (i) visit(a, i === 1 && (/ /.test(a.value) || a.value === 'seat-board' ? 'label' : true)); }); return;   // part("back-plate", "back plate", 0, ...)
      }
      if (n.type === 'CallExpression' && n.arguments.length >= 4 && n.arguments.some((a) => a.type === 'Literal' && /^(photo|practice|text|record)$/.test(a.value))) {
        visit(n.callee, false); n.arguments.forEach((a, i) => { if (i) visit(a, i === 1 && (/ /.test(a.value) || a.value === 'seat-board' ? 'label' : true)); }); return;   // part(`${t}-barrel`, `${t} barrel`, step, "photo")
      }
      if (n.type === 'ArrayExpression' && n.elements.length >= 4 && /^(seen|named)$/.test(n.elements[0]?.value)) {
        n.elements.forEach((e, i) => { if (i === 2 || i === 3) visit(e, 'label'); }); return;   // ["seen", "met", "Case", "walnut", "#77341f"]
      }
      if (n.type === 'ArrayExpression' && n.elements.length === 3 && n.elements.every((e) => e?.type === 'Literal') && typeof n.elements[2].value === 'number' && typeof n.elements[1].value === 'string') {
        visit(n.elements[0], true); return;   // ["name plate", "name-plate", 180]
      }
      if (n.type === 'CallExpression' && n.arguments.length >= 3 && n.arguments[0].type === 'TemplateLiteral' && n.arguments[1].type === 'TemplateLiteral') {
        visit(n.callee, false); n.arguments.forEach((a, i) => visit(a, i === 1)); return;   // part(`${t}-barrel`, `${t} barrel`, step, seen)
      }
      if (n.type === 'ArrayExpression' && n.elements.length === 3 && n.elements.every((e) => typeof e?.value === 'string') && /^[A-Z]/.test(n.elements[0].value) && /^[\w-]+\.html$/.test(n.elements[1].value)) {
        visit(n.elements[0], 'label'); visit(n.elements[1], false); visit(n.elements[2], true); return;   // ["Escapements", "escapements.html", "What lets the train go"]
      }
      if (n.type === 'ObjectExpression' && n.properties.length === 9 && n.properties.every((p) => p.value?.type === 'ArrayExpression' && p.value.elements.length && p.value.elements.every((e) => typeof e?.value === 'string')) && n.properties.some((p) => p.key.name === 'bornholm' && !p.value.elements.some((e) => e.value === 'bornholm'))) {
        for (const p of n.properties) for (const e of p.value.elements) visit(e, 'label'); return;   // {dutch: ["anchor", "30 teeth*"], ...}: what stands under each of the nine
      }
      for (const [c] of children(n)) visit(c, false);
    };
    visit(node, false);
    let out = '';
    let at = node.start;
    for (const [a, b, s] of edits.sort((x, y) => x[0] - y[0])) { out += code.slice(at, a) + s; at = b; }
    return out + code.slice(at, node.end);
  };
  return code.slice(0, ast.start) + render(ast) + code.slice(ast.end);
}
