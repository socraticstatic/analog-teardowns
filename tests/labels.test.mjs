// The labels the live pages share, run frame by frame against a stand-in for the page. Run: node --test tests/labels.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columns, labels } from '../shared/labels.js';

const element = () => ({ style: {}, attrs: {}, children: [], className: '', setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); c.parent = this; return c; }, remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); } });
globalThis.document = { createElement: element, createElementNS: element };
const page = () => { const svg = element(), root = Object.assign(element(), { querySelector: () => svg }); return { root, marks: labels(root) }; };
const lay = (ms) => columns(ms, { left: 0, right: 1000, foot: 700, reach: 50, wide: (m) => m.name.length * 7 });
const about = { mid: 500, width: 1000, lay }, mark = (name, x, y, more) => ({ key: name, name, note: '', x, y, ...more });
const run = (marks, root, frames, list) => Array.from({ length: frames }, (_, f) => { marks.step(1 / 30, list(f), about); return root.children.map((d) => ({ name: d.innerHTML, left: d.className.includes('left'), seen: d.style.opacity })); });

test('a part on the middle line keeps its label on one side, however its place trembles', () => {
  const { root, marks } = page(), seen = run(marks, root, 90, (f) => [mark('561 ft', 500 + (f % 2 ? 1e-6 : -1e-6), 100)]);
  assert.equal(new Set(seen.map(([d]) => d.left)).size, 1);
  assert.equal(seen.at(-1)[0].seen, 1);
});

test('no label comes or goes in one frame', () => {
  const { root, marks } = page(), seen = run(marks, root, 90, (f) => (f < 45 ? [mark('Pad', 200, 300)] : []));
  const levels = seen.map(([d]) => d?.seen ?? 0);
  assert.equal(Math.max(...levels), 1); assert.equal(levels.at(-1), 0);
  levels.forEach((v, i) => i && assert.ok(Math.abs(v - levels[i - 1]) < 0.25, `frame ${i}`));
});

test('a label changes sides, or spots on its part, only while it cannot be seen', () => {
  for (const list of [(f) => [mark('Strut', 100 + f * 9, 200)], (f) => [mark('Strut', f < 45 ? 200 : 380, 200, { spot: f < 45 ? 1 : 2 })]]) {
    const { root, marks } = page(); let was = null, moved = 0;
    for (let f = 0; f < 90; f++) {
      marks.step(1 / 30, list(f), about); const d = root.children[0], x = +d.style.transform.match(/-?[\d.]+/)[0], left = d.className.includes('left');
      if (was && (left !== was.left || Math.abs(x - was.x) > 60)) { moved++; assert.ok(Math.min(was.seen, d.style.opacity) < 0.1, `frame ${f}`); }
      was = { x, left, seen: d.style.opacity };
    }
    assert.equal(moved, 1);
  }
});

test('labels in a column never lie on one another', () => {
  const { root, marks } = page(); run(marks, root, 60, () => [mark('Case', 300, 200), mark('Crank', 310, 203), mark('Head', 320, 206)]);
  const ys = root.children.map((d) => +d.style.transform.match(/, (-?[\d.]+)px/)[1]).sort((a, b) => a - b);
  ys.forEach((y, i) => i && assert.ok(y - ys[i - 1] >= 25, ys.join(' ')));
});
