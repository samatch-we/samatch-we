// node scripts/build.mjs            live numbers (needs GITHUB_TOKEN)
// node scripts/build.mjs --pending  panels with dashes, before the first live run
// node scripts/build.mjs --sample --out <dir>  invented numbers, for previews only
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { C, Pix, clean, doc, esc, fit, smoke, width, wrap } from './pix.mjs';
import { load } from './github.mjs';

const W = 420;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const cfg = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
const num = (n) => (n === null || n === undefined ? '--' : n.toLocaleString('en-US'));
const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

function box(p, x, y, w, h, fill = C.brown) {
  p.rect(x + 1, y, w - 2, h, C.ink).rect(x, y + 1, w, h - 2, C.ink);
  p.rect(x + 2, y + 1, w - 4, h - 2, C.gold).rect(x + 1, y + 2, w - 2, h - 4, C.gold);
  p.rect(x + 2, y + 2, w - 4, h - 4, fill);
  for (const [cx, cy] of [[x + 2, y + 2], [x + w - 3, y + 2], [x + 2, y + h - 3], [x + w - 3, y + h - 3]]) p.set(cx, cy, C.gold);
}
function panel(h, title, right) {
  const p = new Pix(W, h);
  box(p, 0, 0, W, h);
  p.rect(4, 4, W - 8, 13, C.wine);
  // clove bud bullet
  p.rect(10, 7, 3, 3, C.straw).rect(9, 8, 5, 1, C.straw).rect(11, 10, 1, 4, C.tan);
  p.text(19, 7, title, C.paper).text(W - 11, 7, right, C.straw, { align: 'right' });
  return p;
}

// ---------- hero ----------
function hero() {
  const H = 190, G = 138;
  const p = new Pix(W, H);
  const bands = [[0, C.ink], [22, C.night], [58, C.indigo], [88, C.dusk], [110, C.wine], [126, C.ember]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let b = bands.length - 1;
    while (bands[b][0] > y) b--;
    const next = bands[b + 1];
    const gap = next ? next[0] - y : 99;
    const dither = (gap === 1 && (x + y) % 2 === 0) || (gap === 2 && x % 4 === 0) || (gap === 3 && (x + y * 2) % 6 === 0);
    p.set(x, y, dither ? next[1] : bands[b][1]);
  }
  let stars = '';
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(noise(i, 1) * W), y = Math.floor(noise(i, 2) * 70);
    if (i % 4) p.set(x, y, i % 3 ? C.mist : C.paper);
    else stars += `<rect class="tw" style="animation-delay:-${(i * 0.37).toFixed(2)}s" x="${x}" y="${y}" width="1" height="1" fill="${C.paper}"/>`;
  }
  // moon
  p.disc(252, 30, 13, C.straw).disc(252, 30, 11, C.paper).disc(248, 26, 2, C.straw).disc(256, 34, 3, C.straw).disc(257, 25, 1, C.straw);
  // volcanoes
  const cone = (cx, top, spread, c, lit) => {
    for (let x = 0; x < W; x++) {
      const d = Math.abs(x - cx), y = Math.round(G - (G - top) * Math.exp(-Math.max(0, d - 4) / spread) + (d < 4 ? 2 : 0) + noise(x >> 2, cx) * 2);
      if (y >= G) continue;
      p.rect(x, y, 1, G - y, c);
      if (x > cx && lit) p.rect(x, y, 1, Math.min(G - y, 2 + Math.floor(noise(x >> 1, 7) * 9)), lit);
    }
  };
  cone(74, 92, 34, C.dusk);
  cone(196, 64, 32, C.night, '#3a2b5c');
  // treeline and terraces
  for (let x = 0; x < W; x++) {
    const y = Math.round(128 - 3 * Math.sin(x / 19) - 2 * Math.sin(x / 7) - noise(x >> 1, 3) * 4);
    p.rect(x, y, 1, G - y, C.pine);
  }
  p.rect(0, G, W, H - G, C.moss);
  for (let j = 0; j < 4; j++) for (let x = 0; x < W; x++) if ((x + j * 5) % 9 > 1) p.set(x, G + j * 3 + 1, j % 2 ? C.pine : C.green);
  // palms
  const palm = (x, top, lean) => {
    for (let y = top; y < G; y++) p.rect(x + Math.round(lean * ((G - y) / (G - top)) ** 2), y, 2, 1, C.ink);
    const tx = x + lean;
    for (const dir of [-1, 1]) for (const [len, bend] of [[13, 0.045], [11, 0.1], [7, -0.03]]) for (let i = 0; i < len; i++) {
      const y = Math.round(top + bend * i * i - (bend < 0.06 ? i * 0.35 : 0));
      p.rect(tx + dir * i, y, 1, i % 2 ? 3 : 2, C.ink);
    }
  };
  palm(22, 92, 6);
  palm(44, 106, -4);

  // kiosk
  const X = 300;
  p.rect(X + 4, 84, 98, G - 84, C.clove);
  for (let x = X + 4; x < X + 102; x += 7) p.rect(x, 84, 1, G - 84, C.bark);
  p.rect(X + 10, 88, 86, 28, C.amber).rect(X + 12, 90, 82, 24, C.straw);
  p.rect(X + 12, 101, 82, 1, C.tobacco);
  const jar = (x, y, c) => p.rect(x, y, 7, 8, c).rect(x + 1, y - 1, 5, 1, C.ink).rect(x + 1, y + 1, 1, 5, C.paper);
  [C.ember, C.leaf, C.tobacco].forEach((c, i) => jar(X + 15 + i * 10, 93, c));
  // rows of packs on the shelf
  for (let i = 0; i < 7; i++) p.rect(X + 48 + i * 6, 94, 5, 7, [C.wine, C.moss, C.gold, C.teal][i % 4]).rect(X + 49 + i * 6, 96, 3, 2, C.paper);
  // keeper behind the counter
  p.rect(X + 66, 103, 8, 3, C.ink).rect(X + 66, 106, 8, 5, C.skin).rect(X + 64, 111, 12, 5, C.teal).set(X + 68, 108, C.ink).set(X + 71, 108, C.ink);
  // kettle and glass
  p.rect(X + 22, 109, 10, 7, C.ash).rect(X + 24, 107, 6, 2, C.ash).rect(X + 32, 110, 3, 2, C.ash).rect(X + 40, 110, 5, 6, C.clove).rect(X + 40, 109, 5, 1, C.paper);
  p.rect(X + 2, 116, 102, 4, C.tan).rect(X + 2, 119, 102, 1, C.tobacco);
  // roof
  for (let j = 0; j < 14; j++) p.rect(X + 8 - j, 70 + j, 90 + j * 2, 1, j % 3 === 2 ? C.clove : C.tobacco);
  p.rect(X - 6, 84, 118, 1, C.ink);
  for (let i = 0; i < 14; i++) p.rect(X - 5 + i * 8.3, 85, 8, 4, i % 2 ? C.paper : C.ember).rect(X - 4 + i * 8.3, 89, 6, 1, i % 2 ? C.paper : C.ember);
  // sign
  box(p, X + 26, 56, 54, 15, C.wine);
  p.text(X + 53, 60, 'KIOSK', C.straw, { align: 'center' });
  p.rect(X + 1, 89, 2, G - 89, C.ink).rect(X + 103, 89, 2, G - 89, C.ink);
  // lamp light on the ground
  for (let x = X - 34; x < X + 106; x++) if (x % 2) p.set(x, G + 1, C.leaf);

  // bench and smoker
  p.rect(246, 126, 42, 2, C.tan).rect(246, 128, 42, 1, C.clove).rect(249, 129, 2, 10, C.clove).rect(283, 129, 2, 10, C.clove);
  p.sprite(253, 97, [
    '......kkkkkkk.......',
    '.....kkkkkkkkk......',
    '.....kkkkkkkkk......',
    '.....kkkkkkkkk......',
    '.....ksssssss.......',
    '.....ssskssss.......',
    '.....hssssssss......',
    '.....hsskkkks.......',
    '......hsssss........',
    '.......hss..........',
    '.....wwwwwww........',
    '....wwwwwwwww.......',
    '...wwwwvwwwwww......',
    '...wwwwvwwwwwws.....',
    '...wwwwvwwwwssss....',
    '...wwwwvwwwsss......',
    '...wwwwvwwwww.......',
    '...sswwwwwwww.......',
    '...ssswwwwwww.......',
    '....eeeeeeeeeeee....',
    '....eGeeeGeeeGeee...',
    '....eeeGeeeGeeeGe...',
    '....eGeeeGeeeGeee...',
    '....eeeGeeeGeeeGe...',
    '............eGeee...',
    '............eeeGe...',
    '............eGeee...',
    '............eeeGe...',
    '............eGeee...',
    '............eeeGe...',
    '............eeeee...',
    '.............sss....',
    '.............kkkkk..',
    '............kkkkkk..',
  ], { k: C.ink, s: C.skin, h: C.shade, w: C.paper, v: C.mist, e: C.wine, G: C.gold }, 1);
  p.rect(273, 109, 6, 1, C.paper).rect(271, 109, 2, 1, C.tan);
  p.rect(253, 139, 26, 1, C.pine);
  // cat
  p.sprite(226, 131, ['k......k.k', 'k......kkk', '.k.kkkkkyk', '.kkkkkkkkk', '..kkkkkk..', '..k.k.k.k.', '..k.k.k.k.'], { k: C.ink, y: C.amber });

  // title lockup
  const grad = (j) => [C.paper, C.straw, C.straw, C.amber, C.amber, C.ember, C.ember][j];
  const [a, b] = [clean(cfg.title[0]), clean(cfg.title[1] || '')];
  p.text(14, 12, a, grad, { k: 4, shadow: C.ink });
  if (b) p.text(15, 45, b, C.paper, { k: 2, shadow: C.ink });
  const wide = Math.max(width(a, 4), width(b, 2));
  p.rect(15, 63, wide, 1, C.gold);
  p.text(15, 68, `@${cfg.login}`, C.straw, { shadow: C.ink });

  // dialogue
  box(p, 8, 150, 404, 34);
  const tag = fit(cfg.name, 180);
  box(p, 16, 143, width(tag) + 12, 13, C.wine);
  p.text(22, 146, tag, C.paper);
  const big = width(clean(cfg.bio), 2) <= 376;
  const lines = big ? [clean(cfg.bio)] : wrap(cfg.bio, 376, 2);
  let css = '', typed = '', defs = '';
  lines.forEach((l, i) => {
    const t = new Pix(W, H), k = big ? 2 : 1, y = big ? 162 : 161 + i * 10, w = width(l, k) + 2;
    t.text(20, y, l, C.paper, { k });
    const from = i * 20, to = from + 20;
    // A panel-coloured cover slides right, so the line appears letter by letter.
    css += `.ty${i}{transform:translateX(${w}px);animation:ty${i} 12s infinite}@keyframes ty${i}{0%,${from}%{transform:none;animation-timing-function:steps(${l.length})}${to}%,100%{transform:translateX(${w}px)}}`;
    defs += `<clipPath id="c${i}"><rect x="20" y="${y}" width="${w}" height="${9 * k}"/></clipPath>`;
    typed += `<g clip-path="url(#c${i})">${t.svg()}<rect class="ty${i}" x="20" y="${y}" width="${w}" height="${9 * k}" fill="${C.brown}"/></g>`;
  });
  const more = `<path class="glow" fill="${C.amber}" d="M398 174h7v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z"/>`;
  const fire = [[120, 128], [160, 134], [214, 122], [90, 133]].map(([x, y], i) => `<rect class="fly" style="animation-delay:-${i * 1.7}s" x="${x}" y="${y}" width="1" height="1" fill="${C.straw}"/>`).join('');
  css += '.fly{animation:fly 7s steps(28) infinite}@keyframes fly{0%{opacity:0}20%{opacity:1}50%{opacity:.2;transform:translate(9px,-7px)}70%{opacity:1}100%{opacity:0;transform:translate(16px,2px)}}';
  const body = `<defs>${defs}</defs>${p.svg()}${stars}${smoke(195, 66, C.ash, 4, 4)}<rect class="glow" x="279" y="109" width="2" height="1" fill="${C.ember}"/>${smoke(280, 107)}${smoke(325, 105, C.paper, 2, 1)}${fire}${typed}${more}`;
  return doc(W, H, `${cfg.name}: ${cfg.bio}`, body, css);
}

// ---------- stats ----------
const ICON = {
  key: { o: C.amber, e: C.ember, p: C.paper, g: C.leaf, t: C.tan, b: C.clove, r: C.wine, c: C.teal, y: C.straw },
  commits: ['......y', '.....yy', '.g..t..', 'ggtt...', '.gt....', '.t.....', 't......'],
  prs: ['.ppppp.', '.pbbbp.', '.ppppp.', '.pbbbp.', '.ppppp.', '.pbbpp.', '.ppppp.'],
  issues: ['r..r..r', '.rrrrr.', 'rrerrer', '.rrrrr.', 'r.rrr.r', '.rrrrr.', 'r.....r'],
  streak: ['...e...', '..ee...', '..eoe..', '.eooee.', '.eoyoe.', '.eyyoe.', '..ooo..'],
  stars: ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'],
  repos: ['.p.p.p.', '.p.p.p.', 'rrrrrrr', 'ryyyyyr', 'ryyyyyr', 'rrrrrrr', 'rrrrrrr'],
  followers: ['.pppppp', '.bbbb.p', '.bbbbpp', '.bbbb..', '.bbbb..', '..bb...', 'pppppp.'],
  best: ['ooooooo', 'o.ooo.o', '.ooooo.', '..ooo..', '...o...', '..ooo..', '.ooooo.'],
};
function level(xp) {
  let lv = 1, need = 20, rest = xp;
  while (rest >= need) { rest -= need; lv++; need = lv * 20; }
  return { lv, rest, need };
}
function portrait(p, x, y) {
  box(p, x, y, 66, 84, C.teal);
  const q = new Pix(31, 40);
  for (let j = 0; j < 40; j++) for (let i = 0; i < 31; i++) q.set(i, j, j > 26 ? C.dusk : j > 24 && (i + j) % 2 ? C.dusk : C.indigo);
  q.disc(25, 6, 3, C.straw);
  // shoulders, neck
  q.rect(4, 32, 21, 8, C.paper).rect(2, 34, 25, 6, C.paper).rect(11, 27, 7, 6, C.shade).rect(13, 32, 3, 8, C.mist).rect(14, 33, 1, 7, C.ash);
  // head
  q.rect(7, 13, 15, 14, C.skin).rect(8, 27, 13, 2, C.skin).rect(6, 17, 1, 5, C.shade).rect(7, 13, 2, 13, C.shade);
  // peci
  q.rect(7, 5, 15, 8, C.ink).rect(8, 4, 13, 1, C.ink).rect(9, 5, 1, 7, C.bark).rect(7, 12, 15, 1, C.bark);
  // eyes half closed, brows, nose, moustache
  q.rect(10, 16, 4, 1, C.ink).rect(17, 16, 4, 1, C.ink).rect(10, 18, 4, 1, C.paper).rect(17, 18, 4, 1, C.paper).rect(12, 18, 1, 1, C.ink).rect(19, 18, 1, 1, C.ink).rect(10, 17, 4, 1, C.shade).rect(17, 17, 4, 1, C.shade);
  q.rect(15, 17, 2, 5, C.tan).rect(15, 21, 3, 1, C.shade).rect(11, 23, 10, 1, C.ink).rect(10, 24, 2, 1, C.ink).rect(20, 24, 2, 1, C.ink).rect(14, 25, 5, 1, C.wine);
  // kretek
  q.rect(18, 25, 2, 1, C.tan).rect(20, 25, 7, 1, C.paper);
  for (let j = 0; j < 40; j++) for (let i = 0; i < 31; i++) p.rect(x + 2 + i * 2, y + 2 + j * 2, 2, 2, q.get(i, j));
  return `<rect class="glow" x="${x + 56}" y="${y + 52}" width="3" height="2" fill="${C.ember}"/>${smoke(x + 57, y + 49)}`;
}
/** A kretek that burns from left to right: burnt share = progress. */
function burning(p, x, y, w, t) {
  const at = Math.round((w - 20) * Math.min(1, Math.max(0, t)));
  p.rect(x - 1, y - 1, w + 2, 8, C.ink).rect(x, y, w, 6, C.bark);
  for (let i = 0; i < at; i++) for (let j = 0; j < 6; j++) p.set(x + i, y + j, noise(i, j) > 0.72 ? C.mist : C.ash);
  p.rect(x + at, y, w - at, 6, C.paper).rect(x + at, y + 5, w - at, 1, C.straw);
  p.rect(x + w - 18, y, 18, 6, C.tobacco).rect(x + w - 20, y, 2, 6, C.gold);
  for (let i = 0; i < 18; i += 3) p.set(x + w - 17 + i, y + 1 + ((i * 2) % 4), C.tan);
  p.rect(x + at, y, 2, 6, C.ember);
  return `<rect class="glow" x="${x + at}" y="${y + 1}" width="2" height="4" fill="${C.amber}"/>`;
}
function stats(d) {
  const H = 114, p = panel(H, 'TODAY AT THE KIOSK', 'all-time');
  const fx0 = portrait(p, 10, 22);
  const L = 86, R = W - 11, xp = d ? level(d.total) : null;
  const lv = `LV ${xp ? xp.lv : '--'}`;
  p.text(L, 23, fit(cfg.name, R - L - width(lv, 2) - 10, 2), C.paper, { k: 2, shadow: C.ink });
  p.text(R, 23, lv, C.amber, { k: 2, align: 'right', shadow: C.ink });
  p.text(L, 41, cfg.class, C.mist).text(R, 41, `since ${d ? d.since : '--'}`, C.mist, { align: 'right' });
  const label = xp ? `${num(xp.rest)}/${num(xp.need)}` : '--/--', bw = R - L - width(label) - 24;
  p.text(L, 53, 'XP', C.amber).text(R, 53, label, C.paper, { align: 'right' });
  const fx1 = burning(p, L + 16, 53, bw, xp ? xp.rest / xp.need : 0);
  for (let x = L; x < R; x += 3) p.set(x, 64, C.clove);
  const days = (n) => (n === undefined ? '--' : `${num(n)} ${n === 1 ? 'day' : 'days'}`);
  const rows = [
    ['commits', 'Commits', num(d?.commits)], ['stars', 'Stars', num(d && d.repos.reduce((n, r) => n + r.stars, 0))],
    ['prs', 'Pull requests', num(d?.prs)], ['repos', 'Public repos', num(d?.repos.length)],
    ['issues', 'Issues', num(d?.issues)], ['followers', 'Followers', num(d?.followers)],
    ['streak', 'Streak', days(d?.streak.now)], ['best', 'Best streak', days(d?.streak.best)],
  ];
  rows.forEach(([ic, name, val], i) => {
    const x = i % 2 ? 254 : L, e = i % 2 ? R : 238, y = 69 + (i >> 1) * 10;
    p.sprite(x, y, ICON[ic], ICON.key).text(x + 12, y, name, C.paper).text(e, y, val, C.amber, { align: 'right' });
    for (let q = x + 15 + width(name); q < e - width(val) - 3; q += 3) p.set(q, y + 6, C.clove);
  });
  return doc(W, H, d ? `Level ${xp.lv}, ${num(d.total)} contributions all-time` : 'Stats arrive with the first refresh', p.svg() + fx0 + fx1);
}

// ---------- garden ----------
const PLANT = [
  null,
  ['.......', '.......', '.......', '..l.l..', '...l...', '...g...'],
  ['.......', '..l.l..', '.ll.ll.', '...g...', '..lgl..', '...g...'],
  ['..lll..', '.lglgl.', '.gllgl.', '..ggg..', '...b...', '...b...'],
  ['..glg..', '.eglge.', '.gleglg', '.eggge.', '...b...', '...b...'],
];
const PK = { l: C.leaf, g: C.green, b: C.tan, e: C.ember };
function plot(p, x, y, lvl, seed) {
  p.rect(x, y, 7, 7, lvl ? C.pine : C.clove).rect(x, y + 6, 7, 1, lvl ? C.moss : '#5a2f22');
  if (!lvl) p.set(x + 1 + Math.floor(noise(seed, 1) * 5), y + 1 + Math.floor(noise(seed, 2) * 4), C.tobacco);
  else p.sprite(x, y, PLANT[lvl], PK);
}
function garden(d) {
  const H = 118, p = panel(H, 'CLOVE GARDEN', d ? `${num(d.yearTotal)} contribution${d.yearTotal === 1 ? '' : 's'} last year` : 'first harvest soon');
  const weeks = d ? d.weeks.slice(-53) : Array.from({ length: 53 }, () => Array.from({ length: 7 }, (_, i) => ({ weekday: i, level: 0 })));
  const x0 = Math.round((W - weeks.length * 7) / 2), y0 = 33;
  p.rect(x0 - 2, y0 - 2, weeks.length * 7 + 4, 53, C.ink);
  let last = '', lx = -99;
  weeks.forEach((w, i) => {
    const x = x0 + i * 7;
    if (d && w[0]) {
      const m = new Date(`${w[0].date}T00:00:00Z`).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
      if (m !== last) { if (x - lx > 22 && x + 18 < W - 8) { p.text(x, 21, m, C.mist); lx = x; } last = m; }
    }
    for (const day of w) plot(p, x, y0 + day.weekday * 7, day.level, i * 7 + day.weekday);
  });
  // path with a hen
  p.rect(x0 - 2, y0 + 51, weeks.length * 7 + 4, 12, C.tobacco);
  for (let i = 0; i < 60; i++) p.set(x0 + Math.floor(noise(i, 5) * weeks.length * 7), y0 + 52 + Math.floor(noise(i, 6) * 10), i % 2 ? C.clove : C.tan);
  p.text(11, 103, 'Every day of code plants a clove.', C.mist);
  const k = W - 11 - width('more') - 5 - 5 * 9;
  p.text(k - 4, 103, 'less', C.mist, { align: 'right' }).text(W - 11, 103, 'more', C.mist, { align: 'right' });
  for (let i = 0; i < 5; i++) plot(p, k + i * 9, 103, i, i);
  const hen = (legs) => new Pix(12, 10).sprite(0, 0, ['........ee..', 'w.......www.', 'ww.....wwkwo', 'www..wwwww..', '.wwwwwwwww..', '.wwwmmwww...', '..wwwwww....', legs, legs === '...o..o.....' ? '...oo.oo....' : '...o...o....'], { w: C.paper, e: C.ember, k: C.ink, o: C.amber, m: C.mist }).svg();
  const walk = `<g class="hen"><g class="f1">${hen('...o..o.....')}</g><g class="f2">${hen('....oo......')}</g></g>`;
  const css = `.hen{animation:hen 40s linear infinite}@keyframes hen{0%{transform:translate(${x0 + 4}px,${y0 + 52}px)}49.9%{transform:translate(${W - x0 - 18}px,${y0 + 52}px)}50%{transform:translate(${W - x0 - 4}px,${y0 + 52}px) scaleX(-1)}99.9%{transform:translate(${x0 + 18}px,${y0 + 52}px) scaleX(-1)}100%{transform:translate(${x0 + 4}px,${y0 + 52}px)}}
.f1{animation:f1 .5s steps(1) infinite}.f2{opacity:0;animation:f2 .5s steps(1) infinite}@keyframes f1{50%{opacity:0}}@keyframes f2{50%{opacity:1}}@media (prefers-reduced-motion:reduce){.hen{transform:translate(${x0 + 30}px,${y0 + 52}px)}}`;
  return doc(W, H, d ? `Contribution calendar drawn as a clove garden: ${num(d.yearTotal)} contributions in the last year` : 'Clove garden, waiting for the first refresh', p.svg() + walk, css);
}

// ---------- blend ----------
const LEAVES = [C.amber, C.ember, C.leaf, C.teal, C.wine, C.tan, C.ash];
function blend(d) {
  const sums = new Map();
  for (const r of d?.repos || []) for (const [n, s] of r.languages) if (!cfg.ignoreLanguages.includes(n)) sums.set(n, (sums.get(n) || 0) + s);
  const total = [...sums.values()].reduce((a, b) => a + b, 0);
  let list = [...sums].sort((a, b) => b[1] - a[1]);
  if (list.length > 6) list = [...list.slice(0, 5), ['Other', list.slice(5).reduce((n, e) => n + e[1], 0)]];
  const rows = Math.max(1, Math.ceil(list.length / 2)), H = 62 + rows * 12;
  const n = d?.repos.length;
  const p = panel(H, 'THE BLEND', d ? `languages in ${num(n)} public repo${n === 1 ? '' : 's'}` : 'languages');
  const x = 24, y = 34, w = 372, body = w - 76;
  p.rect(x - 1, y - 1, w + 2, 14, C.ink).rect(x, y, w, 12, C.paper).rect(x, y + 10, w, 2, C.straw);
  // ember and ash on the left, filter on the right
  for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) p.set(x + i, y + j, noise(i, j + 9) > 0.6 ? C.mist : C.ash);
  p.rect(x + 9, y, 4, 12, C.ember);
  p.rect(x + w - 58, y, 58, 12, C.tobacco).rect(x + w - 60, y, 2, 12, C.gold);
  for (let i = 0; i < 40; i++) p.set(x + w - 57 + noise(i, 3) * 56, y + noise(i, 4) * 11, C.tan);
  if (list.length) {
    let acc = 0, px = x + 14;
    list.forEach(([, s], i) => {
      acc += s;
      const end = x + 14 + Math.round((body * acc) / total);
      for (let q = px; q < end; q++) for (let j = 0; j < 12; j++) p.set(q, y + j, LEAVES[i]);
      for (let q = px; q < end; q++) if (noise(q, 8) > 0.6) p.set(q, y + 2 + noise(q, i) * 8, C.brown);
      if (end > px) p.rect(end - 1, y, 1, 12, C.ink);
      px = end;
    });
    list.forEach(([name, s], i) => {
      const cx = i % 2 ? 220 : 24, e = i % 2 ? 396 : 200, cy = 54 + (i >> 1) * 12, pct = `${((100 * s) / total).toFixed(1)}%`;
      p.rect(cx, cy, 7, 7, C.ink).rect(cx + 1, cy + 1, 5, 5, LEAVES[i]);
      const nm = fit(name, 120);
      p.text(cx + 12, cy, nm, C.paper).text(e, cy, pct, C.amber, { align: 'right' });
      for (let q = cx + 15 + width(nm); q < e - width(pct) - 3; q += 3) p.set(q, cy + 6, C.clove);
    });
  } else p.text(W / 2, 54, d ? 'Nothing rolled in public yet.' : 'Rolling the first one...', C.mist, { align: 'center' });
  const label = list.length ? `Languages: ${list.map(([a, s]) => `${a} ${((100 * s) / total).toFixed(1)}%`).join(', ')}` : 'Languages';
  return doc(W, H, label, `${p.svg()}<rect class="glow" x="${x + 10}" y="${y + 2}" width="2" height="8" fill="${C.amber}"/>${smoke(x + 9, y - 2, C.mist, 3, 2)}`);
}

// ---------- shelf ----------
function shelf(packs, d) {
  const H = packs.length ? 21 : 44;
  const p = panel(H, 'ON THE SHELF', packs.length ? 'pick a pack to open it' : 'restocking');
  if (!packs.length) p.text(W / 2, 26, d ? 'No public packs yet. Come back soon.' : 'Packs arrive with the first refresh.', C.mist, { align: 'center' });
  return doc(W, H, 'On the shelf: projects', p.svg());
}
function pack(r, i) {
  const w = 206, H = 72, p = new Pix(w, H), c = [C.wine, C.moss, C.teal, C.clove, C.dusk, C.ember][i % 6];
  box(p, 0, 0, w, H);
  // pack with three kreteks sticking out
  [0, 1, 2].forEach((k) => p.rect(13 + k * 7, 11 - (k === 1 ? 4 : 0), 5, 14, C.ink).rect(14 + k * 7, 12 - (k === 1 ? 4 : 0), 3, 14, C.tobacco));
  p.rect(8, 20, 29, 44, C.ink).rect(9, 21, 27, 42, c).rect(9, 21, 27, 2, C.gold).rect(9, 60, 27, 1, C.gold);
  p.disc(22, 40, 9, C.gold).disc(22, 40, 7, C.paper);
  p.text(23, 37, clean(r.name)[0]?.toUpperCase() || '?', C.ink, { align: 'center' });
  p.rect(14, 54, 17, 1, C.straw).rect(17, 56, 11, 1, C.straw);
  const x = 45, R = w - 9;
  let tx = x;
  if (r.tag) { const t = fit(r.tag.toUpperCase(), 50); p.rect(x, 7, width(t) + 6, 11, C.wine).text(x + 3, 9, t, C.straw); tx += width(t) + 11; }
  p.text(tx, 9, fit(r.title || r.name, R - tx), C.amber);
  wrap(r.blurb || r.description || 'No label on this one yet.', R - x, 3).forEach((l, k) => p.text(x, 22 + k * 10, l, C.paper));
  for (let q = x; q < R; q += 3) p.set(q, 54, C.clove);
  const open = 'OPEN', lang = fit(r.language || 'mixed', 78);
  p.text(x, 59, lang, C.mist).sprite(x + width(lang) + 7, 59, ICON.stars, ICON.key).text(x + width(lang) + 17, 59, num(r.stars), C.mist);
  p.text(R - 7, 59, open, C.straw, { align: 'right' });
  for (let k = 0; k < 4; k++) p.rect(R - 4 + k, 59 + k, 1, 7 - k * 2, C.ember);
  return doc(w, H, `${r.name}: ${r.blurb || r.description || 'project'}`, p.svg());
}

// ---------- footer ----------
function footer() {
  const H = 46, p = new Pix(W, H);
  box(p, 0, 0, W, H);
  p.text(W / 2, 13, cfg.farewell, C.straw, { align: 'center', k: 2, shadow: C.ink });
  // ashtray with a resting kretek
  const tray = (x) => {
    p.rect(x, 30, 40, 7, C.teal).rect(x + 3, 37, 34, 2, C.pine).rect(x + 2, 30, 36, 2, C.ash);
    p.rect(x + 8, 27, 20, 3, C.paper).rect(x + 28, 27, 9, 3, C.tobacco).rect(x + 6, 27, 2, 3, C.ember);
  };
  tray(14);
  // coffee glass
  p.rect(378, 20, 18, 17, C.ash).rect(379, 20, 16, 16, C.mist).rect(380, 24, 14, 11, C.clove).rect(380, 22, 14, 2, C.tan).rect(396, 23, 4, 2, C.ash).rect(399, 23, 2, 9, C.ash).rect(396, 30, 4, 2, C.ash).rect(372, 37, 32, 2, C.paper);
  return doc(W, H, cfg.farewell, `${p.svg()}<rect class="glow" x="20" y="27" width="2" height="3" fill="${C.amber}"/>${smoke(20, 26, C.mist, 3)}${smoke(386, 19, C.paper, 3, 2)}`);
}

// ---------- sample data, previews only ----------
function sample() {
  const end = Date.UTC(2026, 11, 31), day = 864e5, start = end - (52 * 7 + new Date(end).getUTCDay()) * day;
  const weeks = [];
  for (let t = start, i = 0; t <= end; t += day, i++) {
    const wd = new Date(t).getUTCDay(), n = noise(i, 11), busy = 0.2 + 0.45 * (i / 370);
    if (!wd) weeks.push([]);
    const lvl = n < busy ? 1 + Math.floor((n / busy) * 4) : 0;
    weeks.at(-1).push({ date: new Date(t).toISOString().slice(0, 10), weekday: wd, level: lvl, count: lvl * 2 });
  }
  const yearTotal = weeks.flat().reduce((n, x) => n + x.count, 0);
  const mk = (name, description, language, stars, languages) => ({ name, description, language, stars, languages });
  return {
    since: '20XX', followers: 12, prs: 34, issues: 5, commits: 345, total: yearTotal, yearTotal, streak: { now: 1, best: 9 }, weeks,
    repos: [
      mk('sample-repo-one', 'The description of your public repository shows up here, wrapped over up to three lines of text.', 'Python', 3, [['Python', 52000], ['Shell', 9000]]),
      mk('sample-repo-two', 'Cards are picked from your public repos.', 'TypeScript', 1, [['TypeScript', 31000], ['CSS', 7000], ['HTML', 2500]]),
      mk('sample-repo-three', '', 'Rust', 0, [['Rust', 14000]]),
      mk('sample-repo-four', 'A fourth example pack.', 'JavaScript', 7, [['JavaScript', 21000]]),
    ],
  };
}

// ---------- write ----------
const pending = args.includes('--pending'), fake = args.includes('--sample');
const outAt = args.indexOf('--out');
if (fake && outAt < 0) throw new Error('--sample needs --out, so invented numbers never land in assets/');
const out = outAt < 0 ? root : args[outAt + 1];
const data = pending ? null : fake ? sample() : await load(cfg.login, process.env.GITHUB_TOKEN);
if (data) data.repos = data.repos.filter((r) => r.name.toLowerCase() !== cfg.login.toLowerCase() && !cfg.ignoreRepos.includes(r.name));
const byName = new Map((data?.repos || []).map((r) => [r.name.toLowerCase(), r]));
// Chosen packs first (only if public), otherwise the most starred, then most recently pushed.
const packs = cfg.packs.length
  ? cfg.packs.flatMap((c) => (byName.has(c.repo.toLowerCase()) ? [{ ...byName.get(c.repo.toLowerCase()), ...c }] : []))
  : [...(data?.repos || [])].sort((a, b) => b.stars - a.stars).slice(0, cfg.maxPacks);

const assets = join(out, 'assets');
mkdirSync(assets, { recursive: true });
for (const f of readdirSync(assets)) if (/^pack-.*\.svg$/.test(f)) rmSync(join(assets, f));
const put = (name, svg) => writeFileSync(join(assets, name), svg);
put('hero.svg', hero());
put('stats.svg', stats(data));
put('garden.svg', garden(data));
put('blend.svg', blend(data));
put('shelf.svg', shelf(packs, data));
put('footer.svg', footer());
packs.forEach((r, i) => put(`pack-${r.name}.svg`, pack(r, i)));

const row = (html) => `<p align="center">\n${html}\n</p>\n`;
const img = (f, alt, w = '100%') => `<img src="assets/${f}" width="${w}" alt="${esc(alt)}">`;
const md = ['<!-- Written by scripts/build.mjs. Edit config.json instead. -->'];
md.push(row(`  ${img('hero.svg', `${cfg.name}: ${cfg.bio}`)}`), row(`  ${img('stats.svg', 'Profile stats')}`), row(`  ${img('garden.svg', 'Contribution calendar drawn as a clove garden')}`), row(`  ${img('blend.svg', 'Most used languages')}`), row(`  ${img('shelf.svg', 'Projects')}`));
for (let i = 0; i < packs.length; i += 2) {
  md.push(row(packs.slice(i, i + 2).map((r) => `  <a href="https://github.com/${cfg.login}/${r.name}">${img(`pack-${r.name}.svg`, `${r.name}: ${r.blurb || r.description || 'project'}`, '49%')}</a>`).join('\n')));
}
md.push(row(`  ${img('footer.svg', cfg.farewell)}`));
writeFileSync(join(out, 'README.md'), md.join('\n'));
console.log(`${pending ? 'pending' : fake ? 'sample' : 'live'}: ${packs.length} packs -> ${out}`);
