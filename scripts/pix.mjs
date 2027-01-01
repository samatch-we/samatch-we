// A small pixel canvas: paint colours on an integer grid, export merged SVG paths.
export const C = {
  ink: '#120d16', night: '#1b1a33', indigo: '#2b2450', dusk: '#54294f', wine: '#8c2f45',
  ember: '#e8552d', amber: '#f7a63c', gold: '#d9a441', straw: '#ffd98a', paper: '#fff4dc',
  brown: '#2a1a1e', bark: '#3d2626', clove: '#6e3b26', tobacco: '#a8672f', tan: '#d69c5e',
  skin: '#c07a4a', shade: '#94552f', leaf: '#7fae3f', green: '#4a7f3a', moss: '#28502f', pine: '#163328',
  teal: '#2d7f86', mist: '#b9a79b', ash: '#85767a',
};

// 5x7 font: 5-bit rows per glyph, seven of them (nine when the letter has a tail).
const ROWS = `
A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010
G0E11101711110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F
M111B1515111111 N11191513111111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211
S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W1111111515150A X11110A040A1111
Y11110A04040404 Z1F01020408101F 00E11131519110E 1040C040404040E 20E11010204081F 31F02040201110E
402060A121F0202 51F101E0101110E 60608101E11110E 71F010204080808 80E11110E11110E 90E11110F01020C
a00000E010F110F b1010161911111E c00000E1010110E d01010D1311110F e00000E111F100E f0609081C080808
g00000F11110F01110E h10101619111111 i04000C0404040E j02000602020202120C k10101214181412 l0C04040404040E
m00001A15151111 n00001619111111 o00000E1111110E p00001E11111E101010 q00000F11110F010101 r00001619101010
s00000E100E011E t08081C08080906 u0000111111130D v00001111110A04 w0000111115150A x0000110A040A11
y00001111110F01110E z00001F0204081F .00000000000404 ,00000000040408 !04040404040004 ?0E110102040004
'04040800000000 :00040400040400 -0000001F000000 _0000000000001F +0004041F040400 /01010204081010
%18190204081303 &0C12140815120D (02040808080402 )08040202020408 #0A0A1F0A1F0A0A @0E11171517100E
·00000004000000 *00150E1F0E1500 =00001F001F0000 "0A0A0000000000`;
const FONT = { ' ': { w: 3, rows: Array(7).fill(0) } };
for (const tok of ROWS.trim().split(/\s+/)) {
  const ch = tok[0];
  let rows = tok.slice(1).match(/../g).map((h) => parseInt(h, 16));
  const all = rows.reduce((a, b) => a | b, 0);
  let lo = 0;
  while (!((all >> lo) & 1)) lo++;
  const hi = 31 - Math.clz32(all);
  FONT[ch] = { w: hi - lo + 1, rows: rows.map((r) => r >> lo) };
}
export const clean = (s) =>
  [...String(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')]
    .filter((c) => FONT[c] || /\s/.test(c)).join('').replace(/\s+/g, ' ').trim();
export const width = (s, k = 1) => Math.max(0, [...s].reduce((n, c) => n + FONT[c].w + 1, -1)) * k;
export function fit(s, max, k = 1) {
  s = clean(s);
  if (width(s, k) <= max) return s;
  while (s && width(s + '..', k) > max) s = s.slice(0, -1);
  return s.trimEnd() + '..';
}
export function wrap(s, max, lines, k = 1) {
  const out = [];
  let cur = '';
  for (const word of clean(s).split(' ').filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && width(next, k) > max) { out.push(cur); cur = word; } else cur = next;
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    out[lines - 1] = fit(out.slice(lines - 1).join(' '), max, k);
    out.length = lines;
  }
  return out.map((l) => fit(l, max, k));
}

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.a = new Array(w * h).fill(null); }
  set(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = c;
    return this;
  }
  get(x, y) { return this.a[y * this.w + x]; }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }
  disc(cx, cy, r, c) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) this.set(cx + i, cy + j, c);
    return this;
  }
  /** Rows of one-letter colour keys; '.' is transparent. */
  sprite(x, y, rows, key, k = 1) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (key[ch]) this.rect(x + i * k, y + j * k, k, k, key[ch]); }));
    return this;
  }
  /** colour may be a string or a function of the glyph row (0..6). */
  text(x, y, s, colour, { k = 1, align = 'left', shadow = null } = {}) {
    s = clean(s);
    if (align === 'right') x -= width(s, k);
    if (align === 'center') x -= Math.round(width(s, k) / 2);
    const draw = (ox, oy, col) => {
      let cx = x + ox;
      for (const ch of s) {
        const g = FONT[ch];
        g.rows.forEach((r, j) => {
          for (let i = 0; i < g.w; i++) if ((r >> (g.w - 1 - i)) & 1) this.rect(cx + i * k, y + oy + j * k, k, k, typeof col === 'function' ? col(j) : col);
        });
        cx += (g.w + 1) * k;
      }
    };
    if (shadow) draw(k, k, shadow);
    draw(0, 0, colour);
    return this;
  }
  svg(attrs = '') {
    const seen = new Uint8Array(this.w * this.h);
    const paths = new Map();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const at = y * this.w + x, c = this.a[at];
      if (!c || seen[at]) continue;
      let w = 1;
      while (x + w < this.w && this.a[at + w] === c && !seen[at + w]) w++;
      let h = 1;
      grow: for (; y + h < this.h; h++) for (let i = 0; i < w; i++) {
        const q = at + h * this.w + i;
        if (this.a[q] !== c || seen[q]) break grow;
      }
      for (let j = 0; j < h; j++) seen.fill(1, at + j * this.w, at + j * this.w + w);
      paths.set(c, (paths.get(c) || '') + `M${x} ${y}h${w}v${h}h-${w}z`);
    }
    const body = [...paths].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('');
    return attrs ? `<g ${attrs}>${body}</g>` : body;
  }
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const CSS = `.puff{opacity:0;animation:puff 4s steps(16) infinite}@keyframes puff{0%{opacity:0;transform:translate(0,0)}15%{opacity:.75}60%{opacity:.4}100%{opacity:0;transform:translate(5px,-24px)}}
.glow{animation:glow 2s steps(1) infinite}@keyframes glow{50%{opacity:.35}}
.tw{animation:glow 3.4s steps(1) infinite}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.puff{opacity:.5}}`;
export function doc(w, h, label, body, css = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><style>${css}${CSS}</style>${body}</svg>\n`;
}
/** Three rising puffs of smoke starting at x,y. */
export function smoke(x, y, colour = C.mist, n = 3, size = 2) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const z = size + (i % 2);
    s += `<rect class="puff" style="animation-delay:${((-4 * i) / n).toFixed(2)}s" x="${x - (i % 2)}" y="${y - z}" width="${z}" height="${z}" fill="${colour}"/>`;
  }
  return s;
}
