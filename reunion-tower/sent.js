// What a link can carry: a line of words, or a small picture in six inks. The link is the only place it is kept.
export const FEW = 3, LONG = 24;   // letters that stand still, and the longest line
export const clean = (s) => [...String(s).normalize('NFC').replace(/\p{C}/gu, '').replace(/\s+/g, ' ')].slice(0, LONG).join('');

// Cells are 0 to 5. Each byte is a run of up to 32 cells of one ink; the bytes are written in the letters a link may hold.
export function pack(cells) {
  let s = ''; for (let i = 0; i < cells.length;) { let n = 1; while (n < 32 && cells[i + n] === cells[i]) n++; s += String.fromCharCode((n - 1) << 3 | cells[i]); i += n; }
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unpack(text, count) {   // null if it isn't a whole picture
  let s; try { s = atob(text.replace(/-/g, '+').replace(/_/g, '/')); } catch { return null; }
  const out = []; for (const ch of s) { const b = ch.charCodeAt(0), ink = b & 7, n = (b >> 3) + 1; if (ink > 5 || out.length + n > count) return null; for (let i = 0; i < n; i++) out.push(ink); }
  return out.length === count ? out : null;
}
