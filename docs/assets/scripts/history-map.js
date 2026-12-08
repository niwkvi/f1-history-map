{
const F = window.F1;
if (!F) {
  document.getElementById('sub').textContent = 'Could not load the map data. Reload to try again.';
  document.getElementById('startup-loading').remove();
  document.querySelector('main').removeAttribute('aria-busy');
  throw new Error('Missing history map data');
}
const {D, C, E, Y, L, P} = F;
const $ = id => document.getElementById(id);
// phones in either orientation get the compact layout (kept in step with the CSS media query)
const PHONE = matchMedia('(max-width:600px), (max-height:500px) and (pointer:coarse)'), isPhone = () => PHONE.matches;
const afterPaint = work => requestAnimationFrame(() => requestAnimationFrame(work));
function showLoading(el) {
  el.setAttribute('aria-busy', 'true');
  el.replaceChildren($('loading-content').content.cloneNode(true));
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const years = Object.keys(Y).map(Number).sort((a, b) => b - a), Y1 = years[0], Y0 = years.at(-1);
// flags: the emoji character (drawn by the Twemoji Country Flags font); in HTML wrapped so it can sit on the text's x-height
const flagT = a => a && a.length === 2 ? String.fromCodePoint(...[...a.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) : '';
const flag = a => { const f = flagT(a); return f ? `<span class="fl">${f}</span>` : ''; };
let RN; try { RN = new Intl.DisplayNames(['en'], {type: 'region'}); } catch (e) {}
const cname = a => { if (!a) return ''; try { return RN ? RN.of(a) : F.CN[a]; } catch (e) { return F.CN[a] || a; } };
const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 32% 48%)`; };
const col = cid => (C[cid] && C[cid][3]) || hue(cid);
const ecol = eid => (E[eid] && E[eid][2]) || hue(eid);
const lumOf = c => { if (!c.startsWith('#')) return .2; const n = parseInt(c.slice(1), 16); const [r, g, b] = [n >> 16, n >> 8 & 255, n & 255].map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const txtOn = c => lumOf(c) > .42 ? '#111' : '#fff';
// a team's base: one place, or the places of the periods that overlap the given years
const baseOf = (cid, y0, y1) => { const b = C[cid] && C[cid][5]; if (!Array.isArray(b)) return b || ''; return [...new Set(b.filter(([, a, z]) => a <= y1 && (z == null || z >= y0)).map(([p]) => p))].join('; '); };
const cn = cid => C[cid] ? C[cid][0] : cid, en = eid => E[eid] ? E[eid][0] : eid, cfl = cid => C[cid] ? C[cid][1] : null;
const last = n => n.replace(/,?\s+(Jr\.?|Sr\.?|II|III)$/, '').split(' ').at(-1);
// the driver's most recent photo everywhere: the official portrait if there is one, else the Commons photo
const photo = d => { const id = encodeURIComponent(D[d][8]); return D[d][11] ? `assets/images/drivers/${id}.webp` : D[d][9] ? `assets/images/drivers/${id}.jpg` : null; };
const ord = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const standingLabel = p => /^\d+$/.test(p) ? ord(+p) : p;
const SELC0 = ['#ff2d95', '#00d4ff', '#ffd400', '#7dff4d'];
// selected drivers wear their latest team's colour; a clash (team-mates, look-alike liveries) gets a lighter or darker shade
let SELC = SELC0.slice(), SELD = [];
const rgbOf = c => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (m) { const n = parseInt(m[1], 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  const h = /hsl\((\d+)/.exec(c || ''); if (h) { const k = n => (n + h[1] / 30) % 12, f = n => 255 * (.55 - .5 * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))); return [f(0), f(8), f(4)].map(Math.round); } return null; };
const hexOf = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const distC = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function updSel() {
  SELC = []; SELD = [];
  st.sel.forEach((d, i) => {
    let c = rgbOf(col(app[d].at(-1).r[8])) || rgbOf(SELC0[i]);
    if (lumOf(hexOf(c)) > .6) c = mixC(c, [0, 0, 0], .35);  // white or pale liveries stay readable
    let dashed = false;
    for (const alt of [c, mixC(c, [255, 255, 255], .5), mixC(c, [0, 0, 0], .45), rgbOf(SELC0[i])]) {
      if (SELC.every(o => distC(rgbOf(o), alt) > 70)) { dashed = alt !== c; c = alt; break; }
      c = alt;
    }
    SELC.push(hexOf(c)); SELD.push(dashed);
  });
}
const T = F.T || {}, tyn = t => T[t] ? T[t][0] : t, tyc = t => (T[t] && T[t][2]) || hue(t);
const war = y => Y[y] && Y[y].tyres && Y[y].tyres.length > 1;
// a tyre: dark rubber, the supplier's colour band on the sidewall, its initial in the middle
const tyreIcon = (x, y, c, ch) => `<circle cx="${x}" cy="${y}" r="8" fill="#1c1d21" stroke="var(--chipline)" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="5.2" fill="none" stroke="${c}" stroke-width="1.6"/><text x="${x}" y="${y + 2.4}" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff">${esc(ch)}</text>`;
const eraOf = y => (F.eras || []).find(e => e.y0 <= y && y <= e.y1);
const ptsOf = y => (F.points || []).filter(p => p.y <= y).at(-1);
const ptsStart = new Set((F.points || []).map(p => p.y));

/* ---------- indexes ---------- */
const app = {};      // driver -> appearances [{y, l, r}]
const LK = {};
for (const l of L) {
  LK[l.k] = l; l.wins = 0;
  const ys = Object.keys(l.c).map(Number).sort((a, b) => a - b);
  const lastId = l.c[ys.at(-1)].s.at(-1)[0];
  l.main = col(lastId); l.last = lastId; l.ico = l.k === 'indy' ? 'IND' : mono(l.t.replace(/ \(.*\)$/, ''));
  for (const y of ys) {
    const cell = l.c[y], seen = new Set();
    cell.seats = cell.st.map(seat => seat.filter(([d]) => !seen.has(d) && seen.add(d))).filter(s => s.length);
    cell.row = Object.fromEntries(cell.d.map(r => [r[0], r]));
    cell.rounds = {}; for (const seat of cell.st) for (const [d, t] of seat) if (t) cell.rounds[d] = cell.rounds[d] ? cell.rounds[d] + ', ' + t : t;
    for (const r of cell.d) { (app[r[0]] ||= []).push({y, l, r}); l.wins += r[2]; }
  }
}
function mono(t) { const w = t.split(/[\s-]+/).filter(Boolean); return (w.length > 1 ? w.map(x => x[0]).join('').slice(0, 3) : t.slice(0, 3)).toUpperCase(); }
const tcol = (l, cid) => st.cmode === 'lineage' ? l.main : col(cid);
for (const a of Object.values(app)) a.sort((p, q) => p.y - q.y || (p.r[7] < q.r[7] ? -1 : 1));
const mainIn = (d, y) => (app[d] || []).filter(a => a.y === y).sort((a, b) => b.r[1] - a.r[1])[0];
const fatalBy = {}; for (const f of F.fatal) if (f.d != null) fatalBy[f.d + ':' + f.y] = f;
const stories = F.stories || [];
const storiesByYear = {};
for (const story of stories) (storiesByYear[story.y] ||= []).push(story);
const evBy = {}; for (const e of F.contro) (evBy[e.y] ||= {k: [], c: []}).c.push(e);
// accidents at club, historic or hillclimb meetings in old F1 cars stay on the driver's card only
const FATAL = F.fatal.filter(f => !f.outside);
for (const f of FATAL) (evBy[f.y] ||= {k: [], c: []}).k.push(f);
const stand = {}; for (const [d, ys] of Object.entries(P)) for (const [y, v] of Object.entries(ys)) (stand[y] ||= []).push([+d, v[0], v[1]]);
for (const s of Object.values(stand)) s.sort((a, b) => (parseInt(a[1]) || 999) - (parseInt(b[1]) || 999));
const titles = {}; for (const y of years) if (Y[y].wdc != null) (titles[Y[y].wdc] ||= []).push(y);
for (const l of L) {
  l.wcc = years.filter(y => l.c[y] && Y[y].wccLin === l.k);
  l.wdc = years.filter(y => { const w = Y[y].wdc; if (w == null) return false; const m = mainIn(w, y); return m && m.l === l; });
}
const dyears = d => [...new Set((app[d] || []).map(a => a.y))];
const NK = F.nick || {d: {}, c: {}};
const nickHTML = list => list && list.length ? `<div class="nick">${list.map(([n, src, why]) => `<a href="${esc(src)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(n + '. ' + why + ' Open source')}" data-nk="${esc(JSON.stringify([n, src, why]))}">“${esc(n)}”</a>`).join('')}</div>` : '';
const nickTip = ([n, src, why]) => tipHeading(`“${esc(n)}”`) + esc(why) + tipFooter('Source: ' + esc(new URL(src).hostname.replace(/^www\./, '')));
const logo = cid => C[cid]?.[4] ? `assets/images/team-logos/${cid}.png` : null;
const logoImg = src => `<img src="${esc(src)}" alt="">`;
// engine and tyre makers: their mark when we have one (on a light backing in both themes), otherwise the colour dot
const brandLogo = src => `<span class="ico lg sm logo-backed brand">${logoImg(src)}</span>`;
const engLogo = e => E[e] && E[e][3] ? brandLogo(`assets/images/engine-logos/${e}.png`) : '';
const tyLogo = t => T[t] && T[t][3] ? brandLogo(`assets/images/tyre-logos/${t}.png`) : `<span class="dot" style="background:${tyc(t)}"></span>`;
const teamLogo = (cid, size = '') => `<span class="ico lg logo-backed${size}">${logoImg(logo(cid))}</span>`;
function logoSVG(cid, x, y, w, h) {
  return `<rect class="logo-backdrop" x="${x}" y="${y - 1}" width="${w}" height="${h + 2}" rx="3"/><image href="${logo(cid)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
}
// A past name without its own logo gets a monogram in its own colour.
const icoHTML = (l, cid = l.last, big = false) => { if (logo(cid)) return teamLogo(cid, big ? ' big' : '');
  const own = cid !== l.last, bg = own ? tcol(l, cid) : l.main; return `<span class="ico${big ? ' big' : ''}" style="background:${bg};color:${txtOn(bg)}">${esc(own ? mono(cn(cid)) : l.ico)}</span>`; };

/* ---------- state ---------- */
const st = {view: 'teams', sel: [], lab: 'photo', lines: true, small: false, cur: false, from: 2000, country: '', sort: 'recent', tsort: 'span', champs: false, women: false, cmode: 'livery'};
// display preferences are remembered between visits; filters and orders only for this browser tab's session,
// so a later visit starts from the default view instead of an old filter
const PREFS = ['lab', 'lines', 'cmode', 'rail'], FILTERS = ['small', 'cur', 'from', 'country', 'sort', 'tsort', 'champs', 'women'];
const pickKeys = (o, ks) => Object.fromEntries(ks.filter(k => k in o).map(k => [k, o[k]]));
try { Object.assign(st, pickKeys(JSON.parse(localStorage.getItem('f1map2') || '{}'), PREFS)); } catch (e) {}
try { Object.assign(st, pickKeys(JSON.parse(sessionStorage.getItem('f1filters') || '{}'), FILTERS)); } catch (e) {}
if (st.lab === 'flag') st.lab = 'photo';
try { if (!localStorage.getItem('f1lab2')) { st.lab = 'photo'; localStorage.setItem('f1lab2', '1'); } } catch (e) {}  // photo became the default
const save = () => {
  try { localStorage.setItem('f1map2', JSON.stringify(pickKeys(st, PREFS))); } catch (e) {}
  try { sessionStorage.setItem('f1filters', JSON.stringify(pickKeys(st, FILTERS))); } catch (e) {}
};

$('sub').textContent = `${Y0}–${Y1} · ${Object.keys(C).length} teams · ${D.length} drivers`;

/* ---------- TEAMS MAP ---------- */
// cell zones (px from the top of a season row), champion halo included:
// drivers 18–52 · replacements 53–71 · tyre badge 74–86
const RH = 90, CY1 = 35, CY2 = 62, BAND = 84, CW = 34, R = 12, R2 = 9, G = 290, HH = 58, PADX = 14, GX = 18, CG = 104, SEATS = 2, MORE_W = 22;
// the Constructors' trophy: a cup on a stem, drawn in a 14 x 12 box
const trophySVG = (x, y, s = 1, fill = 'var(--gold)') => `<g transform="translate(${x} ${y}) scale(${s})" class="nohit"><path fill="${fill}" d="M3.5 1h7v3.4a3.5 3.5 0 0 1-7 0z"/><path fill="none" stroke="${fill}" stroke-width="1.3" d="M3.5 2.4H1.6v.9a2.1 2.1 0 0 0 2.2 2.1M10.5 2.4h1.9v.9a2.1 2.1 0 0 1-2.2 2.1"/><path fill="${fill}" d="M6.2 7.7h1.6v2.1H6.2zM4 9.8h6V12H4z"/></g>`;
const trophyHTML = `<svg class="trophy" viewBox="0 0 14 13" aria-hidden="true">${trophySVG(0, 0, 1, 'currentColor')}</svg>`;
// the two titles always carry their mark: a star for the drivers' title, the trophy for the constructors'
const starSVG = (cx, cy, r, fill) => `<path d="${Array.from({length: 10}, (_, i) => { const a = Math.PI / 5 * i - Math.PI / 2, q = i % 2 ? r * .45 : r; return `${i ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`; }).join('')}Z" fill="${fill}"/>`;
/* one set of line icons (24px grid, 2px stroke, current text colour) instead of mixed glyphs and emoji */
const ICONS = {
  chev: '<path d="M15 6l-6 6 6 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  bars: '<path d="M3 6h12M3 12h18M3 18h8"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  compare: '<path d="M7 4 3 8l4 4M3 8h18M17 12l4 4-4 4M21 16H3"/>',
  order: '<path d="M3 6h18M6 12h12M9 18h6"/>',
  click: '<path d="m9 9 5 12 1.8-5.2L21 14Z"/><path d="M7.2 2.2 8 5.1M5.1 8l-2.9-.8M14 4.1 12 6M6 12l-1.9 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  cross: '<path d="M12 3v18M7 8h10"/>',
  collapse: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18M8 9l3 3-3 3"/>',
  lines: '<path d="M6 6v12M7.5 5.5C14 8 18 12 18 18"/><circle cx="6" cy="4" r="2"/><circle cx="6" cy="20" r="2"/><circle cx="18" cy="20" r="2"/>',
};
const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const starHTML = `<svg class="star" viewBox="0 0 14 14" aria-hidden="true">${starSVG(7, 7.4, 6.6, 'currentColor')}</svg>`;
const WDC = `<span class="mk">${starHTML}</span> WDC`, WCC = `<span class="mk">${trophyHTML}</span> WCC`;
const TEAM_LABEL_GAP = 22;
const MAP_CHUNK_ROWS = 6, MAP_BUFFER = 2;
let lay, mapScene, expandedCell = null;
const mapChunk = y => Math.floor((Y1 - y) / MAP_CHUNK_ROWS);
function eraLabelId(l, y) {
  if (y === Y1) return null;
  const cid = l.c[y].s.at(-1)[0], newer = l.c[y + 1]?.s.at(-1)[0];
  if (l.k === 'indy') return newer ? null : l.k;
  return !newer || cn(newer) !== cn(cid) ? cid : null;
}
// a long name of several words may take two header lines: it needs the width of its longer line
const NAME_FONT = '700 13.5px "Titillium Web"', WRAP_FROM = 110;
function nameNeed(name) {
  const full = textW(name, NAME_FONT), words = name.split(' ');
  if (full <= WRAP_FROM || words.length < 2) return full;
  return Math.min(...words.slice(1).map((_, i) => Math.max(textW(words.slice(0, i + 1).join(' '), NAME_FONT), textW(words.slice(i + 1).join(' '), NAME_FONT))));
}
// width a column needs so that every name its team raced under, and the line under it, fits the header at full size
function headerWidth(lanes) {
  let w = 0;
  for (const l of lanes) {
    const ids = new Set(); for (const y in l.c) for (const s of l.c[y].s) ids.add(s[0]);
    for (const cid of ids) {
      const name = cn(cid), renamed = name !== l.t.replace(/\s*\(.*\)$/, '');
      w = Math.max(w, nameNeed(name) + (logo(cid) ? 48 : 28) + 12,
        textW(`${yearSpan(l.y0, l.y1, l.y1 === Y1)}${renamed ? ` (${l.t})` : ''}`, '400 11.5px "Titillium Web"') + 32);
    }
  }
  return Math.ceil(w);
}
function layout() {
  const vis = L.filter(l => st.cur ? l.y1 === Y1 : st.small || (l.k !== 'indy' && (l.n >= 60 || l.y1 === Y1)));
  // left to right: teams still racing first, in the chosen order, then retired teams;
  // every team lineage has a column of its own, so a column never reads as one team's history when it is two
  const key = {races: l => -l.n, wcc: l => -l.wcc.length, wdc: l => -l.wdc.length, wins: l => -l.wins,
    span: l => -(l.y1 - l.y0), old: l => l.y0, new: l => -l.y0, az: l => l.t.toLowerCase()}[st.tsort] || (l => -(l.y1 - l.y0));
  const by = (a, b) => { const p = key(a), q = key(b); return p < q ? -1 : p > q ? 1 : b.n - a.n; };
  const cur = vis.filter(l => l.y1 === Y1).sort(by);
  // by default retired teams go by era, the most recently active first, so neighbours raced at the same time
  // and a season shows few empty columns; any other order applies to them as chosen
  const rest = vis.filter(l => l.y1 !== Y1).sort(st.tsort === 'span' ? (a, b) => b.y1 - a.y1 || b.y0 - a.y0 || b.n - a.n : by);
  // every column is two seats wide plus a small reserve for the "+N" mark of years with more cars, so the grid stays even
  const cols = [...cur, ...rest].map(l => ({b: [l], cap: SEATS}));
  // one width for every column: two seats, or wider when a team name on screen needs it
  const colW = Math.max(SEATS * CW + PADX * 2 + MORE_W, headerWidth(vis));
  let x = 0;
  for (const c of cols) {
    c.baseWidth = colW;
    const expandedLane = expandedCell && c.b.find(l => l.k === expandedCell.lane);
    const count = expandedLane ? expandedLane.c[expandedCell.year].seats.length + 1 : c.cap;
    c.w = c.baseWidth + Math.max(0, count - c.cap) * CW;
    c.x = x;
    x += c.w;
    c.b.sort((a, b) => b.y1 - a.y1);
  }
  const labelYears = new Set();
  for (const l of vis) for (const key in l.c) {
    const y = +key;
    if (eraLabelId(l, y)) labelYears.add(y);
  }
  // an era boundary gets the same breathing room as a team name, so its dotted line never touches the cards
  const eraGaps = new Set((F.eras || []).filter(e => e.y0 > Y0).map(e => e.y0 - 1));
  const rows = {};
  let height = 0;
  for (const y of years) {
    if (labelYears.has(y) || eraGaps.has(y)) height += TEAM_LABEL_GAP;
    rows[y] = height;
    height += RH;
  }
  return {cols, W: x, H: height, vis, rows};
}
const rowY = y => lay.rows[y];
// row edges sit in the middle of the gap between two seasons, so every divider lines up across the rail and the map
const rowBottom = y => { const o = years[years.indexOf(y) + 1]; return o == null ? rowY(y) + RH : (rowY(y) + RH + rowY(o)) / 2; };
const rowTop = y => { const n = years[years.indexOf(y) - 1]; return n == null ? rowY(y) : rowBottom(n); };

function seatSlots(l, cap) {
  // a seat keeps its slot from the previous season so career lines stay straight
  const out = {}; let prev = {};
  const priority = new Set([...st.sel, ...(expandedCell?.drivers || [])]);
  for (let y = l.y0; y <= l.y1; y++) {
    const cell = l.c[y]; if (!cell) { prev = {}; continue; }
    const seats = cell.seats, expanded = expandedCell?.lane === l.k && expandedCell.year === y;
    // a third car fits in the column's reserve when the year has five drivers or fewer; bigger line-ups fold into "+N"
    const over = !expanded && seats.length > cap && !(seats.length === cap + 1 && seats.flat().length <= 5);
    const lim = expanded || !over ? seats.length : cap;
    const preferred = over && priority.size ? seats.filter(seat => seat.some(([d]) => priority.has(d))) : [];
    const keep = new Set([...new Set([...preferred, ...seats])].slice(0, lim));
    const shown = seats.filter(seat => keep.has(seat));
    const used = new Set(), slot = new Map();
    for (const seat of shown) for (const [d] of seat.slice().reverse()) { const p = prev[d]; if (p != null && p < lim && !used.has(p) && !slot.has(seat)) { slot.set(seat, p); used.add(p); } }
    let k = 0;
    for (const seat of shown) if (!slot.has(seat)) { while (used.has(k)) k++; slot.set(seat, k); used.add(k); }
    const nowPrev = {}; for (const [seat, s] of slot) for (const [d] of seat) nowPrev[d] = s;
    out[y] = {shown, slot, more: seats.length - shown.length, expanded};
    prev = nowPrev;
  }
  return out;
}

const cutTo = (s, px, cw = 5.9) => { const n = Math.floor(px / cw); return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s; };
function teamEraLabel(l, cid, year, x, y, width) {
  const size = 13, w = 26, h = 16;
  const cw = size * .54;
  const label = cutTo(cid === 'indy' ? 'Indianapolis 500' : cn(cid), width - w - 7, cw);
  const icon = logo(cid) ? logoSVG(cid, x, y, w, h) :
    `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="4" fill="${tcol(l, cid)}"/>`;
  return `<g class="blk" data-l="${esc(l.k)}" data-y="${year}">${icon}<text class="team-era-name" stroke="var(--bg)" stroke-width="4" stroke-linejoin="round" paint-order="stroke" x="${x + w + 6}" y="${y + h / 2 + size * .33}" font-size="${size}">${esc(label)}</text></g>`;
}
function chipSVG(d, y, k, cx, cy, r, cc) {
  const champ = Y[y].wdc === d, ph = st.lab === 'photo' && photo(d);
  const cell = LK[k].c[y], row = cell.row[d];
  const lab = st.lab === 'num' ? (row[6] ?? '') : D[d][1];
  const fs = (String(lab).length > 3 ? .62 : .8) * r;
  return `<g class="chip${expandedCell?.drivers.has(d) ? ' revealed' : ''}" data-d="${d}" data-y="${y}" data-l="${esc(k)}">` +
    (champ ? `<circle cx="${cx}" cy="${cy}" r="${r + 3.2}" fill="none" stroke="var(--gold)" stroke-width="3.6"/>` : '') +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${cc}" stroke="var(--chipline)" stroke-width="1.2"/>` +
    (ph ? `<image href="${ph}" x="${cx - r + 1.5}" y="${cy - r + 1.5}" width="${2 * r - 3}" height="${2 * r - 3}" clip-path="url(#cc)" preserveAspectRatio="xMidYMid slice"/>`
        : `<text x="${cx}" y="${cy + fs * .36}" text-anchor="middle" font-size="${fs}" fill="${txtOn(cc)}">${esc(lab)}</text>`) +
    (champ ? `<g class="nohit"><circle cx="${cx - r}" cy="${cy - r}" r="5.5" fill="var(--gold)" stroke="var(--chipline)" stroke-width="1"/>${starSVG(cx - r, cy - r + .3, 3.6, '#000')}</g>` : '') +
    (fatalBy[d + ':' + y] ? `<g class="halo">${crossSVG(cx + r + 1, cy - r + 1, 10, 'var(--ink)')}</g>` : '') + `</g>`;
}

function drawTeams() {
  const box = $('tv'), keep = [box.scrollLeft, box.scrollTop];
  const previous = lay, anchor = previous && years.find(y => keep[1] < previous.rows[y] + RH);
  lay = layout();
  const {cols, W, H} = lay;
  const chunks = Array.from({length: mapChunk(Y0) + 1}, () => ({cells: '', chips: '', labels: ''}));
  let lines = '', changedSeats = false;
  const pos = {}, paths = {}, hidden = new Set();
  for (const c of cols) for (const l of c.b) {
    const S = seatSlots(l, c.cap);
    const off = c.x + (c.baseWidth - c.cap * CW) / 2 + CW / 2;
    for (let y = l.y0; y <= l.y1; y++) {
      const cell = l.c[y]; if (!cell) continue;
      const segs = cell.s, cid = segs[0][0], top = rowY(y), base = tcol(l, cid);
      const layer = chunks[mapChunk(y)];
      layer.cells += `<rect class="cell tint${st.team === l.k ? ' tsel' : ''}" data-l="${esc(l.k)}" data-y="${y}" x="${c.x + 3}" y="${top + 2}" width="${c.w - 6}" height="${RH - 4}" rx="6" fill="${base}"/>`;
      // colour of the name raced under that year: only worth a mark when the cell itself is the lineage colour
      if (col(cid) !== base) layer.cells += `<rect x="${c.x + 3}" y="${top + 8}" width="3.5" height="${RH - 16}" rx="1.5" fill="${col(cid)}" class="nohit"/>`;
      if (cell.w) layer.cells += `<g class="nohit"><rect x="${c.x + 4}" y="${top + 3}" width="${c.w - 8}" height="${RH - 6}" rx="6" fill="none" stroke="var(--gold)" stroke-width="3.5"/>` +
        `<path d="M${c.x + c.w - 46} ${top + 3}H${c.x + c.w - 4}V${top + 17}H${c.x + c.w - 46}l5 -7z" fill="var(--gold)"/>${trophySVG(c.x + c.w - 39, top + 4, .78, '#000')}<text x="${c.x + c.w - 16}" y="${top + 13.5}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#000">WCC</text></g>`;
      const heading = eraLabelId(l, y);
      if (heading) layer.labels += teamEraLabel(l, heading, y, c.x + 7, top - (TEAM_LABEL_GAP + 16) / 2, c.w - 14);
      if (war(y) && segs.at(-1)[2] && segs.at(-1)[2][0]) { const tk = segs.at(-1)[2][0][0], tc = tyc(tk);
        layer.cells += `<g class="tyb" data-tw="${y}">${tyreIcon(c.x + c.w - 17, top + BAND - 6, tc, tyn(tk)[0])}</g>`; }
      const s = S[y], cy = top + CY1;
      if (s.more) {
        const shown = new Set(s.shown);
        changedSeats ||= s.shown.some((seat, i) => seat !== cell.seats[i]);
        for (const seat of cell.seats) if (!shown.has(seat)) {
          for (const [d] of seat) hidden.add(d);
        }
      }
      for (const seat of s.shown) {
        const k = s.slot.get(seat), extra = !s.expanded && k >= c.cap;
        const cx = extra ? off + (c.cap - 1) * CW + R + 2 + R2 : off + k * CW;
        seat.forEach(([d], i) => {
          const r = cell.row[d]; if (!r) return;
          const sub = i > 0, x = sub ? cx + (seat.length > 2 ? (i === 1 ? -10 : 10) : 0) : cx, yy = sub ? top + CY2 : cy, rr = sub || extra ? R2 : R;
          (pos[d] ||= []).push({y, x, cy: yy, first: r[7], cc: tcol(l, r[8]), l: l.k});
          if (sub) layer.chips += `<path class="seat-swap" d="M${cx} ${cy + R}L${x} ${yy - R2}"/>`;
          layer.chips += chipSVG(d, y, l.k, x, yy, rr, tcol(l, r[8]));
        });
      }
      if (s.more || s.expanded) {
        const cx = s.expanded ? off + s.shown.length * CW : off + (c.cap - 1) * CW + R + 2 + R2;
        const label = s.expanded ? 'Collapse line-up' : 'Expand line-up';
        const icon = s.expanded
          ? `<rect x="${cx - 11}" y="${cy - 11}" width="22" height="22" rx="5"/><path d="M${cx - 4} ${cy - 4}l8 8m0 -8l-8 8"/>`
          : `<circle cx="${cx}" cy="${cy}" r="${R2}" fill="var(--pan)" stroke="var(--mut)" stroke-dasharray="2 2"/><text x="${cx}" y="${cy + 3.2}" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--mut)" class="nohit">+${s.more}</text>`;
        layer.chips += `<g class="lineup-toggle${s.expanded ? ' lineup-close' : ''}" data-l="${esc(l.k)}" data-y="${y}" role="button" tabindex="0" aria-label="${label}" aria-expanded="${s.expanded}">${icon}</g>`;
      }
    }
  }
  const path = (a, b) => { const m = (a.cy + b.cy) / 2; return `M${a.x} ${a.cy}C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.cy}`; };
  for (const [d, ps] of Object.entries(pos)) {
    ps.sort((p, q) => p.y - q.y || (p.first < q.first ? -1 : 1));
    for (let i = 1; i < ps.length; i++) {
      const a = ps[i - 1], b = ps[i], gap = b.y - a.y > 1;
      if (a.y === b.y && a.x === b.x) continue;
      const stay = a.l === b.l, tm = st.team && (a.l === st.team || b.l === st.team);
      const curve = path(a, b);
      (paths[d] ||= []).push([curve, gap]);
      lines += `<path class="ln ${stay ? 'stay' : 'move'}${tm ? ' tm' : ''}${expandedCell?.drivers.has(+d) ? ' revealed' : ''}" data-d="${d}" d="${stay && a.x === b.x ? `M${a.x} ${a.cy}V${b.cy}` : curve}" stroke="${b.cc}"${gap ? ' stroke-dasharray="5 4"' : ''}/>`;
    }
  }
  let eras = '';
  for (const e of F.eras || []) if (e.y0 > Y0) eras += `<path d="M0 ${rowBottom(e.y0)}H${W}" stroke="var(--red)" stroke-width="1.5" stroke-dasharray="2 4" stroke-opacity=".6"/>`;
  box.innerHTML = `<div class="grid" style="grid-template-columns:${railMode() === 'c' ? CG : G}px ${W}px;grid-template-rows:${HH}px ${H}px">
    <div class="corner"><button type="button" id="railbtn" class="railbtn" aria-controls="tgutcol">${icon('chev')}</button></div><div class="hd" id="thd"></div>
    <div class="gut" id="tgutcol"><svg width="${G}" height="${H}" id="tgut" class="gut-wide">${gutter()}</svg><svg width="${CG}" height="${H}" class="gut-compact">${gutterCompact()}</svg></div>
    <div style="position:relative"><svg id="tsvg" width="${W}" height="${H}" class="${st.sel.length ? 'focus' : ''} ${st.lines ? '' : 'nolines'} ${st.team ? 'teamfocus' : ''}"><defs><clipPath id="cc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>${eras}<g data-layer="cells"></g><g>${lines}</g><g id="selected-routes"></g><g data-layer="chips"></g><g data-layer="labels"></g></svg><svg id="thov" width="${W}" height="${H}" aria-hidden="true"></svg></div></div>`;
  hov = null;
  mapScene = {chunks, pos, paths, hidden, changedSeats, layers: [...box.querySelectorAll('#tsvg [data-layer]')], first: -1, last: -1};
  // phones start on the narrow year rail so the team columns get the screen
  box.scrollLeft = keep[0];
  compactRail();
  box.scrollTop = anchor ? keep[1] + rowY(anchor) - previous.rows[anchor] : keep[1];
  renderMapWindow();
  updateMapSelection();
  header();
}
function markSelected(root, selector) {
  for (const el of root.querySelectorAll(`${selector}.on`)) {
    if (!st.sel.includes(+el.dataset.d)) el.classList.remove('on');
  }
  for (const d of st.sel) {
    for (const el of root.querySelectorAll(`${selector}[data-d="${d}"]`)) el.classList.add('on');
  }
}
function updateMapSelection() {
  const svg = $('tsvg');
  svg.classList.toggle('focus', st.sel.length > 0);
  markSelected(svg, '.chip');
  markSelected(svg, '.ln');
  $('selected-routes').innerHTML = st.sel.map((d, i) => (mapScene.paths[d] || []).map(([curve, gap]) =>
    `<path class="sel" d="${curve}" stroke="${SELC[i]}" stroke-width="10" stroke-opacity=".25"/><path class="sel" d="${curve}" stroke="${SELC[i]}" stroke-width="3.5"${gap ? ' stroke-dasharray="7 5"' : ''}/>`
  ).join('')).join('');
}
function renderMapWindow() {
  const box = $('tv'), scene = mapScene;
  if (!scene || !box.clientHeight) return;
  const top = box.scrollTop, bottom = top + box.clientHeight;
  const topRow = years.findIndex(y => rowY(y) + RH > top);
  const bottomRow = years.findIndex(y => rowY(y) + RH >= bottom);
  const first = Math.floor(Math.max(0, topRow - MAP_BUFFER) / MAP_CHUNK_ROWS);
  const last = Math.min(scene.chunks.length - 1, Math.floor(
    (bottomRow < 0 ? years.length - 1 : bottomRow + MAP_BUFFER) / MAP_CHUNK_ROWS
  ));
  if (scene.first === first && scene.last === last) return;
  for (const layer of scene.layers) {
    const mounted = new Set();
    for (const block of [...layer.children]) {
      const index = +block.dataset.chunk;
      if (index < first || index > last) block.remove();
      else mounted.add(index);
    }
    for (let index = first; index <= last; index++) {
      if (mounted.has(index)) continue;
      layer.insertAdjacentHTML('beforeend', `<g data-chunk="${index}">${scene.chunks[index][layer.dataset.layer]}</g>`);
    }
  }
  scene.first = first;
  scene.last = last;
  if (st.sel.length) markSelected($('tsvg'), '.chip');
}
const ek = y => (Y[y] && Y[y].spec || '').replace(/ (L\d+|V\d+|F\d+|W\d+|H\d+)/, '');
const eraEdge = y => Y[y - 1] && Y[y + 1] && ek(y) !== ek(y - 1) && ek(y) === ek(y + 1);

// rail marks: an 18px pill sized to its label; a red ring marks a major controversy
const railPillW = label => 18 + Math.max(0, [...label].length - 1) * 7;
// width of SVG text in the page face, so a mark can sit right after a name
const textW = (() => { const c = document.createElement('canvas').getContext('2d'); return (t, font) => { c.font = font; return c.measureText(t).width; }; })();
// a small Latin cross drawn as lines, centred on (x, y)
const crossSVG = (x, y, h, color) => `<path d="M${x} ${y - h / 2}V${y + h / 2}M${x - h * .3} ${y - h * .18}H${x + h * .3}" stroke="${color}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;
const railPill = (x, y, label, fill, ink, ring) => { const w = railPillW(label), cross = label.startsWith('✝'), rest = cross ? label.slice(1) : label;
  return `<rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="${fill}"${ring ? ' stroke="var(--red)" stroke-width="2.5"' : ''}/>` + (cross ? crossSVG(x + (rest ? 7 : w / 2), y + 9, 10, ink) : '') +
    (rest ? `<text x="${cross ? x + 11 : x + w / 2}" y="${y + 13}"${cross ? '' : ' text-anchor="middle"'} font-size="11" font-weight="700" fill="${ink}">${rest}</text>` : ''); };
const eraStrip = () => (F.eras || []).map((e, i) => {
    const top = rowTop(Math.min(e.y1, Y1)), h = rowBottom(e.y0) - top, cx = 8;
    return `<g class="era" data-era="${i}"><rect x="1" y="${top + 1}" width="14" height="${h - 2}" rx="3" fill="${i % 2 ? 'var(--red)' : 'var(--ink)'}" opacity="${i % 2 ? .85 : .75}"/>` +
      `<text transform="translate(${cx + 3.5} ${top + h - 6}) rotate(-90)" font-size="10" font-weight="700" fill="${i % 2 ? '#fff' : 'var(--bg)'}">${esc(cutTo(e.short || e.t, h - 12, 5.2))}</text></g>`;
}).join('');
// the narrow year rail shown once the map is scrolled sideways: year, World Champion, Constructors' Champion
function gutterCompact() {
  let s = `<defs><clipPath id="gcc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>` + eraStrip();
  for (const y of years) {
    const t = rowY(y), v = Y[y], w = v.wdc, m = w != null ? mainIn(w, y) : null;
    s += `<g class="gy" data-y="${y}"><rect class="year-bg" x="${GX}" y="${rowTop(y)}" width="${CG - GX}" height="${rowBottom(y) - rowTop(y)}" fill="transparent"/>`;
    s += `<text class="display-num" x="${GX + 5}" y="${t + 26}" font-size="18" fill="var(--ink)">${y}</text>`;
    if (v.done < v.total) s += `<text x="${GX + 5}" y="${t + 41}" font-size="9.5" fill="var(--red)">${v.done}/${v.total} rounds</text>`;
    if (w != null) {
      const ph = photo(w);
      s += `<g class="gw" data-d="${w}" data-y="${y}" data-l="${m ? esc(m.l.k) : ''}"><circle cx="${GX + 20}" cy="${t + 62}" r="12" fill="${m ? tcol(m.l, m.r[8]) : '#888'}" stroke="var(--gold)" stroke-width="2.5"/>` +
        (ph ? `<image href="${ph}" x="${GX + 10}" y="${t + 52}" width="20" height="20" clip-path="url(#gcc)"/>` : '') + `</g>`;
    }
    if (v.wcc) {
      const l = LK[v.wccLin];
      s += `<g class="gc" data-l="${esc(v.wccLin || '')}" data-y="${y}"><rect x="${GX + 36}" y="${t + 48}" width="${CG - GX - 37}" height="28" fill="transparent"/>${trophySVG(GX + 38, t + 55.5, .92)}` +
        (logo(v.wcc) ? logoSVG(v.wcc, GX + 54, t + 53, 28, 18) : `<circle cx="${GX + 64}" cy="${t + 62}" r="6" fill="${l ? tcol(l, v.wcc) : '#888'}"/>`) + `</g>`;
    }
    const edge = (F.eras || []).some(e => e.y0 === y && y > Y0);
    s += `<path d="M${GX} ${rowBottom(y)}H${CG}" stroke="${edge ? 'var(--red)' : 'var(--line)'}" stroke-width="${edge ? 2 : 1}"/></g>`;
  }
  return s;
}
function gutter() {
  let s = eraStrip();
  for (const y of years) {
    const t = rowY(y), v = Y[y], w = v.wdc, m = w != null ? mainIn(w, y) : null, ev = evBy[y] || {k: [], c: []};
    const X0 = GX;
    s += `<g class="gy" data-y="${y}"><rect class="year-bg" x="${GX}" y="${rowTop(y)}" width="${G - GX}" height="${rowBottom(y) - rowTop(y)}" fill="transparent"/>`;
    s += `<text class="display-num" x="${X0 + 6}" y="${t + 25}" font-size="20" fill="var(--ink)">${y}</text>`;
    s += `<text x="${X0 + 6}" y="${t + 41}" font-size="10.5" fill="var(--mut)">${esc((v.spec || '').replace(' L ', ' ').replace(' turbo hybrid', ' hybrid').replace(' supercharged', ' s/c'))}</text>`;
    if (v.turbo > 0 && v.turbo < 1) s += `<rect x="${X0 + 6}" y="${t + 46}" width="56" height="4" rx="2" fill="var(--line)"/><rect x="${X0 + 6}" y="${t + 46}" width="${56 * v.turbo}" height="4" rx="2" fill="var(--red)" data-tip="Turbo share: ${Math.round(v.turbo * 100)}%"/>`;
    if (war(y)) { const tot = v.tyres.reduce((a, b) => a + b[1], 0); let xx = X0 + 6;
      s += `<g data-tw="${y}">` + v.tyres.map(([k, n]) => { const w = 56 * n / tot, r = `<rect x="${xx}" y="${t + 54}" width="${Math.max(w - 1, 1)}" height="5" fill="${tyc(k)}"/>`; xx += w; return r; }).join('') + `</g>`; }
    if (w != null) {
      const cc = m ? tcol(m.l, m.r[8]) : '#888', ph = photo(w, y);
      s += `<g class="gw" data-d="${w}" data-y="${y}" data-l="${m ? esc(m.l.k) : ''}"><rect x="${X0 + 84}" y="${t + 6}" width="${G - X0 - 84 - 30}" height="27" fill="transparent"/>`;
      s += `<circle cx="${X0 + 98}" cy="${t + 20}" r="11" fill="${cc}" stroke="var(--gold)" stroke-width="2.5"/>` + (ph ? `<image href="${ph}" x="${X0 + 88.5}" y="${t + 10.5}" width="19" height="19" clip-path="url(#gc)"/>` : '');
      s += `<text x="${X0 + 115}" y="${t + 25}" font-size="13.5" font-weight="700" fill="var(--ink)">${esc(last(D[w][0]))} ${flagT(D[w][2])}</text>`;
      // the champion's own team, right after the name, when it fits left of the event pills
      const pills = (ev.c.length ? railPillW('!' + (ev.c.length > 1 ? ev.c.length : '')) + 5 : 0) + (ev.k.length ? railPillW('✝' + (ev.k.length > 1 ? ev.k.length : '')) + 5 : 0) + (ptsStart.has(y) ? railPillW('pts') + 5 : 0);
      const lx = X0 + 115 + textW(last(D[w][0]) + ' ', '700 13.5px "Titillium Web"') + 22;
      if (m && logo(m.r[8]) && lx + 22 <= G - 5 - pills) s += logoSVG(m.r[8], lx, t + 14, 22, 13);
      s += `</g>`;
    }
    if (v.wcc) s += `<g class="gc" data-l="${esc(v.wccLin || '')}" data-y="${y}"><rect x="${X0 + 84}" y="${t + 34}" width="${G - X0 - 84 - 30}" height="16" fill="transparent"/>${trophySVG(X0 + 86, t + 36.5, .8)}${logo(v.wcc) ? logoSVG(v.wcc, X0 + 100, t + 36, 22, 13) : ''}<text x="${X0 + (logo(v.wcc) ? 127 : 101)}" y="${t + 46}" font-size="11.5" fill="var(--mut)">${esc(cutTo(cn(v.wcc) + (v.wccEng && v.wccEng !== v.wcc ? '-' + en(v.wccEng) : ''), logo(v.wcc) ? 96 : 118, 5.6))} ${flagT(cfl(v.wcc))}</text></g>`;
    if (v.done < v.total) s += `<text x="${X0 + 88}" y="${t + 60}" font-size="10" fill="var(--red-text)">after ${v.done} of ${v.total} rounds</text>`;
    let ex = G - 5;
    // one pill shape for every mark: controversies (! and how many), fatal accidents (✝), a new points system (pts)
    const mark = (sec, label, fill, ink, ring) => { const w = railPillW(label); ex -= w; s += `<g class="gb" data-y="${y}" data-sec="${sec}">${railPill(ex, t + 10, label, fill, ink, ring)}</g>`; ex -= 5; };
    if (ev.c.length) mark('contro', '!' + (ev.c.length > 1 ? ev.c.length : ''), 'var(--swap)', '#000', ev.c.some(c => c.major));
    if (ev.k.length) mark('fatal', '✝' + (ev.k.length > 1 ? ev.k.length : ''), 'var(--ink)', 'var(--bg)');
    if (ptsStart.has(y)) mark('pts', 'pts', 'color-mix(in srgb,var(--mut) 22%,transparent)', 'var(--ink)');
    const edge = (F.eras || []).some(e => e.y0 === y && y > Y0);
    s += `<path d="M${GX} ${rowBottom(y)}H${G}" stroke="${edge ? 'var(--red)' : 'var(--line)'}" stroke-width="${edge ? 2 : 1}"/></g>`;
  }
  return `<defs><clipPath id="gc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>` + s;
}

function header() {
  const box = $('tv'), hd = $('thd'); if (!hd || !lay) return;
  const topY = years.find(y => box.scrollTop + 4 < rowY(y) + RH) ?? Y0;
  if (hd.dataset.year === String(topY)) return;
  hd.dataset.year = topY;
  hd.style.width = lay.W + 'px'; hd.style.height = HH + 'px';
  hd.innerHTML = lay.cols.map(c => {
    const l = c.b.find(b => b.y0 <= topY && topY <= b.y1) || c.b.filter(b => b.y1 < topY).sort((a, b) => b.y1 - a.y1)[0] || c.b.at(-1);
    let yy = Math.min(l.y1, Math.max(l.y0, topY));
    while (!l.c[yy] && yy > l.y0) yy--;
    const cid = l.c[yy].s.at(-1)[0];
    const span = yearSpan(l.y0, l.y1, l.y1 === Y1);
    // the name raced under at the top visible season; the team's present (or final) name goes underneath
    const name = cn(cid), renamed = name !== l.t.replace(/\s*\(.*\)$/, '');
    const sub = `${flag(cfl(cid))} ${esc(span)}${renamed ? ` (${esc(l.t)})` : ''}`;
    // long names shrink to fit the column (down to 11px) before they are cut; the full text is in the tooltip
    const room = c.w - 12, nameRoom = room - (logo(cid) ? 48 : 28), subText = `${span}${renamed ? ` (${l.t})` : ''}`;
    const fit = (t, w, from, to, weight) => { for (let px = from; px >= to; px -= .5) if (textW(t, `${weight} ${px}px "Titillium Web"`) <= w) return px; return to; };
    const wrap = textW(name, NAME_FONT) > nameRoom && nameNeed(name) <= nameRoom;
    const nPx = wrap ? 13.5 : fit(name, nameRoom, 13.5, 11, 700), sPx = fit(subText, room - 20, 11.5, 10, 400);
    const tip = !wrap && textW(name, `700 ${nPx}px "Titillium Web"`) > nameRoom || textW(subText, `400 ${sPx}px "Titillium Web"`) > room - 20 ? ` data-tip="${esc(name)} · ${esc(subText)}"` : '';
    return `<div class="hcol" tabindex="0" role="button" data-l="${esc(l.k)}" data-season="${yy}"${tip} style="left:${c.x}px;width:${c.w}px;--c:${l.main}">${icoHTML(l, cid)}<b${wrap ? ' class="wrap"' : ''} style="font-size:${nPx}px">${esc(name)}</b><small style="font-size:${sPx}px">${sub}</small></div>`;
  }).join('');
}
// year rail: 'c' narrow, 'w' wide, '' narrows exactly when the first team column reaches it (desktop default); phones default to narrow
const railMode = () => st.rail || (isPhone() ? 'c' : '');
function compactRail() {
  const box = $('tv'), grid = box.querySelector('.grid'); if (!grid) return;
  const mode = railMode(), narrow = mode === 'c' || (!mode && box.scrollLeft >= G - CG);
  grid.classList.toggle('compact', narrow);
  const b = $('railbtn'); if (!b) return;
  const t = narrow ? 'Show the full year column' : 'Narrow the year column';
  b.setAttribute('aria-label', t); b.dataset.tip = t; b.setAttribute('aria-expanded', String(!narrow));
}
$('tv').addEventListener('click', e => {
  if (!e.target.closest('#railbtn')) return;
  const box = $('tv'), grid = box.querySelector('.grid'), narrow = grid.classList.contains('compact');
  st.rail = narrow ? 'w' : 'c'; save();
  grid.style.gridTemplateColumns = `${st.rail === 'c' ? CG : G}px ${grid.style.gridTemplateColumns.split(' ')[1]}`;
  compactRail(); hideTip();
}, true);
let mapFrame = 0;
function scheduleMapWindow() {
  if (mapFrame) return;
  mapFrame = requestAnimationFrame(() => {
    mapFrame = 0;
    if (st.view !== 'teams') return;
    compactRail();
    renderMapWindow();
    header();
  });
}
$('tv').addEventListener('scroll', scheduleMapWindow, {passive: true});
addEventListener('resize', scheduleMapWindow);

/* ---------- DRIVERS VIEW ---------- */
const DRH = 28, YW = 26;
const WOMEN = new Set(F.W || []);  // F1DB marks gender: the five women who entered a World Championship race
let NW = 270, drvKey = '';  // name column; narrower on phones, where first names and numbers are dropped
function drawDrivers() {
  const phone = isPhone(); NW = phone ? 180 : 270;
  const allSeasons = Object.keys(app).map(Number).filter(d =>
    (!st.country || D[d][2] === st.country) && (!st.champs || titles[d]) && (!st.women || WOMEN.has(d))
  );
  const currentPeriod = allSeasons.filter(d => dyears(d).at(-1) >= st.from);
  const fallback = !currentPeriod.length && allSeasons.length > 0;
  const list = fallback ? allSeasons : currentPeriod;
  if (!list.length) {
    $('dv').innerHTML = '<div class="drivers-empty" role="status"><p class="note">No drivers match these filters.</p></div>';
    return;
  }
  const ys = d => dyears(d), starts = driverStarts;  // a shared drive counts once, as on the driver card
  const sorters = {
    recent: (a, b) => ys(b).at(-1) - ys(a).at(-1) || ys(b)[0] - ys(a)[0] || starts(b) - starts(a),
    debut: (a, b) => ys(b)[0] - ys(a)[0] || app[b][0].r[7].localeCompare(app[a][0].r[7]),
    starts: (a, b) => starts(b) - starts(a),
    titles: (a, b) => (titles[b] || []).length - (titles[a] || []).length || starts(b) - starts(a),
  };
  list.sort(sorters[st.sort]);
  const x0 = Math.min(...list.map(d => ys(d)[0]), Y1), H = list.length * DRH;
  let W = (Y1 - x0 + 1) * YW + 300, chainEnd = 0;
  const X = y => (y - x0) * YW;
  let axis = '', grid = '', bars = '', names = '';
  for (let y = x0; y <= Y1; y++) {
    const dec = y % 10 === 0;
    if (dec || Y1 - x0 < 40 || y % 5 === 0) axis += `<text x="${X(y) + YW / 2}" y="34" text-anchor="middle" font-size="${dec ? 13 : 11}" font-weight="${dec ? 900 : 600}" fill="${dec ? 'var(--ink)' : 'var(--mut)'}">${dec ? y : "'" + String(y).slice(2)}</text>`;
    grid += `<path d="M${X(y)} 0V${H}" stroke="var(--line)" stroke-width="${dec ? 1.4 : .6}"/>`;
  }
  list.forEach((d, i) => {
    const t = i * DRH, a = app[d], lp = a.at(-1);
    const tt = titles[d] ? titles[d].length : 0, num = F.latestNumbers?.[d]?.[0] ?? lp.r[6] ?? D[d][6] ?? '';
    const nm = D[d][0].split(' '), sur = nm.pop(), cc = tcol(lp.l, lp.r[8]), ph = photo(d);
    names += `<g class="drow" data-d="${d}"><rect x="0" y="${t}" width="${NW}" height="${DRH}" fill="${driverRowFill(d)}"/>` +
      (tt ? `<rect x="6" y="${t + 6}" width="20" height="16" rx="3" fill="var(--gold)"/><text x="16" y="${t + 18}" text-anchor="middle" font-size="12" font-weight="900" fill="#000">${tt}</text>` : '') +
      `<circle cx="42" cy="${t + 14}" r="11" fill="${cc}"/>` + (ph ? `<image href="${ph}" x="32" y="${t + 4}" width="20" height="20" clip-path="url(#dc)"/>` : `<text x="42" y="${t + 17.5}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${txtOn(cc)}">${esc(D[d][1])}</text>`) +
      `<text x="60" y="${t + 19}" font-size="13.5" fill="var(--ink)">${phone ? '' : esc(nm.join(' '))} <tspan font-weight="700">${esc(phone ? last(D[d][0]) : sur)}</tspan> ${flagT(D[d][2])}</text>` +
      (phone ? '' : `<text x="${NW - 8}" y="${t + 19}" text-anchor="end" font-size="13" font-weight="700" font-style="italic" fill="${cc}">${esc(num)}</text>`) + '</g>';
    const byY = {}; for (const p of a) (byY[p.y] ||= []).push(p);
    let endX = 0;
    for (const [yy, ps] of Object.entries(byY)) {
      const tot = ps.reduce((s, p) => s + p.r[1], 0); let xx = X(+yy) + 1;
      ps.forEach((p, j) => {
        const w = (YW - 2) * (tot ? p.r[1] / tot : 1 / ps.length);  // entered but never started (Magnussen 2015, Zonta 2005): an even share
        bars += `<rect class="bar" data-d="${d}" data-y="${yy}" data-l="${esc(p.l.k)}" x="${xx}" y="${t + 6}" width="${Math.max(w, 2)}" height="${DRH - 12}" fill="${tcol(p.l, p.r[8])}" rx="2"/>`;
        if (j) bars += `<path d="M${xx} ${t + 3}V${t + DRH - 3}" stroke="var(--swap)" stroke-width="2"/>`;
        xx += w;
      });
      if (Y[yy].wdc === d) bars += starSVG(X(+yy) + YW / 2, t + 3.5, 4.2, 'var(--gold)');
      if (fatalBy[d + ':' + yy]) bars += crossSVG(X(+yy) + YW + 6, t + 14, 11, 'var(--ink)');
      endX = Math.max(endX, X(+yy) + YW);
    }
    // the career as a chain of team marks: logo (or livery dot) and short name, a chevron between moves
    const teams = []; for (const p of a) if (!teams.length || cn(p.r[8]) !== cn(teams.at(-1).cid)) teams.push({cid: p.r[8], l: p.l});
    let tx = endX + 14;
    teams.forEach(({cid, l}, k) => {
      if (k) { bars += `<path d="M${tx} ${t + 10}l3.5 4l-3.5 4" fill="none" stroke="var(--mut)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`; tx += 11; }
      bars += logo(cid) ? logoSVG(cid, tx, t + 7, 22, 14) : `<circle cx="${tx + 11}" cy="${t + 14}" r="4.5" fill="${tcol(l, cid)}"/>`;
      tx += 26;
      const name = cn(cid);
      bars += `<text x="${tx}" y="${t + 18}" font-size="11.5" fill="var(--mut)">${esc(name)}</text>`;
      tx += name.length * 6.1 + 10;
    });
    chainEnd = Math.max(chainEnd, tx);
    if (i % 2) grid += `<rect x="0" y="${t}" width="100%" height="${DRH}" fill="var(--ink)" opacity=".035"/>`;
  });
  W = Math.max(W, Math.ceil(chainEnd + 16));
  $('dv').innerHTML = `<div class="grid" style="grid-template-columns:${NW}px ${W}px;grid-template-rows:44px ${H}px">
   <div class="corner"><span>${list.length} drivers${fallback ? ', all seasons' : ''}${phone ? '' : ` · ${WDC} · orange tick = team change in the season`}</span></div><div class="hd"><svg width="${W}" height="44">${axis}</svg></div>
   <div class="gut"><svg width="${NW}" height="${H}"><defs><clipPath id="dc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>${names}</svg></div><div><svg width="${W}" height="${H}">${grid}${bars}</svg></div></div>${st.women ? `<p class="note drivers-foot">Susie Wolff is not here: she drove Friday practice for Williams in 2014 but never entered a Grand Prix.</p>` : ''}`;
  // a new list opens on the latest seasons, where most of its drivers raced, with their team chains in view
  const key = [st.from, st.country, st.champs, st.women, st.sort].join('|');
  if (key !== drvKey) requestAnimationFrame(() => { const box = $('dv'); if (!box.clientWidth) return; drvKey = key; const panel = $('panel'), covered = panel.classList.contains('open') && !phone ? panel.offsetWidth : 0;
    const lastX = X(Math.max(...list.map(d => ys(d).at(-1))) + 1), seen = box.clientWidth - NW - covered;
    // a short span fits whole; a long one opens on its last seasons, with room for the team chain
    box.scrollLeft = lastX <= seen ? 0 : Math.max(0, lastX - seen * (phone ? .35 : .3)); });
}

/* ---------- EVENTS VIEW ---------- */
let evFilter = 'all';
function historyLinks(entry) {
  const sources = entry.sources || (entry.u ? [['Wikipedia', entry.u]] : []);
  return sources.map(([name, url]) =>
    `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`
  ).join(' · ');
}
function fatalDetails(entry) {
  return (entry.what ? `<br>${esc(entry.what)}` : "") + (entry.summary ? `<br>${esc(entry.summary)} ${historyLinks(entry)}` : "");
}
function seasonStories(y, heading = 'h3') {
  const list = storiesByYear[y]?.filter(story => story.placement !== 'standings');
  return list?.length ? `<${heading}>Race stories</${heading}>${list.map(story =>
    `<p><b>${esc(evT(story))}</b><br>${esc(story.s)} ${historyLinks(story)}</p>`
  ).join('')}` : '';
}
let evQuery = '', evM = null;
// everything an event can be found by: title, text, people, place, car, session, year
// an event's headline; t stays the source title (often the Grand Prix it happened at)
const evT = e => e.h || e.t;
const evText = e => [e.h, e.t, e.gp, e.ci && CIR[e.ci] ? CIR[e.ci][0] + ' ' + CIR[e.ci][4] : '', e.s, e.name, e.role, e.event, e.circuit, e.car, e.session, e.summary, e.what, e.y, e.d != null ? D[e.d][0] : ''].filter(Boolean).join(' ');
const evMark = text => evM ? evM.mark(text) : esc(text);
function drawEvents() {
  $('ev').innerHTML = `<div class="ev"><p class="note" id="evn"></p><div id="evl"></div></div>`;
  evList();
}
$('evfs').addEventListener('change', e => { evFilter = e.target.value; if ($('evl')) evList(); });
$('evq').addEventListener('input', e => { evQuery = e.target.value; if ($('evl')) evList(); });
// the race an event belongs to: its row in the season, matched by circuit and, when known, by date
const evRaceRow = e => { const rs = e.ci ? (Y[e.y]?.races || []).filter(r => r[11] === e.ci) : []; return rs.find(r => r[3] === e.date) || rs[0]; };
// drivers named in an event's text, matched by full name, longest names first so "Nico Rosberg" is not read as "Keke"
const DRIVER_NAMES = D.map((x, i) => [x[0], i]).filter(([n]) => n.includes(' ')).sort((a, b) => b[0].length - a[0].length);
function evDrivers(e) {
  let text = [e.h, e.s].filter(Boolean).join(' '); const out = [];
  for (const [n, i] of DRIVER_NAMES) if (text.includes(n)) { out.push(i); text = text.split(n).join(' '); }
  return out.filter(d => d !== e.d);
}
// the race or event, the circuit and the car as chips; a Grand Prix and its circuit open the Grand Prix card
function evFacts(e) {
  const c = e.ci && CIR[e.ci], r = evRaceRow(e), gpAttr = r && r[10] ? ` data-gp="${esc(r[10])}" role="button" tabindex="0"` : '';
  const where = c ? `${flag(c[5])} ${evMark(c[1] || c[0])}${c[4] && !(c[1] || c[0]).includes(c[4]) ? ', ' + evMark(c[4]) : ''}` : e.circuit ? evMark(e.circuit) : '';
  const race = e.gp || (e.k === 'k' ? e.event : '');
  const session = e.k === 'k' && e.session && e.session !== e.event ? e.session.toLowerCase() : '';
  const chip = (k, v, attr = '') => v ? `<span class="chip${attr ? ' act' : ''}"${attr}><i>${k}</i>${v}</span>` : '';
  const ds = evDrivers(e);
  const people = ds.length ? `<div class="evc-people">${ds.map(d => `<span class="evp">${face(d, {cls: 'av', empty: 'av ph'})}${dLink(d)}</span>`).join('')}</div>` : '';
  const chips = [chip(race && /Grand Prix|500/.test(race) ? 'Grand Prix' : 'Event', race ? evMark(race) + (session ? ` · ${esc(session)}` : '') : '', race ? gpAttr : ''),
    chip('Circuit', where, gpAttr), chip('Car', e.k === 'k' && e.car ? evMark(e.car) : '')].join('');
  return (chips ? `<div class="evc-facts">${chips}</div>` : '') + people;
}
// the drawing of the layout raced that year, when the event belongs to a race; it opens the Grand Prix card
function evMap(e) {
  const r = evRaceRow(e);
  return r && r[12] ? `<div class="evc-map"${r[10] ? ` data-gp="${esc(r[10])}" role="button" tabindex="0" aria-label="${esc(e.gp || 'Grand Prix')}"` : ''}>${trackSVG(r[12])}</div>` : '';
}
function evList() {
  evM = matcher(evQuery);
  const items = [...F.contro.map(e => ({...e, k: 'c'})), ...FATAL.map(f => ({...f, k: 'k'})), ...stories.map(e => ({...e, k: 's'}))]
    .filter(e => evFilter === 'all' || e.k === evFilter).filter(e => evM.test(evText(e)))
    .sort((a, b) => b.y - a.y || (b.date || '').localeCompare(a.date || '') || a.k.localeCompare(b.k));
  $('evn').textContent = !evM.empty ? `${items.length} event${items.length === 1 ? '' : 's'} match “${evM.q}”` : 'Fatal accidents, controversies and race stories, newest first. Each one has its sources linked.';
  let dec = null, h = '';
  for (const e of items) {
    const dd = Math.floor(e.y / 10) * 10;
    if (dd !== dec) { dec = dd; h += `<div class="dec" data-dd="${dd}">${dd}s</div>`; }
    const top = (badges, title) => `<div class="evc-top">${badges}${e.date ? `<span class="evc-date">${esc(fmtDate(e.date))}</span>` : `<span class="evc-date">${e.y}</span>`}</div><h4>${title}</h4>${evFacts(e)}`;
    if (e.k !== 'k') h += `<article class="evc ev-${e.k}" data-y="${e.y}"><div class="evc-main">${top(`<span class="bd ${e.k}">${e.k === 's' ? 'race story' : 'controversy'}</span>`, evMark(evT(e)))}<p class="evc-s">${evMark(e.s)}</p><p class="evc-src">${historyLinks(e)}</p></div>${evMap(e)}</article>`;
    else {
      const kind = {'non-championship': 'non-championship', test: 'testing'}[e.kind];  // championship events carry no tag
      const who = (e.d != null ? `<span class="evc-who">${face(e.d, {cls: 'av evc-face', empty: 'av evc-face ph'})}<span class="lk" tabindex="0" role="link" data-d="${e.d}">${evMark(e.name)}</span> ${flag(D[e.d][2])}</span>` : evMark(e.name)) + (e.role ? ` <span class="evc-role">${evMark(e.role)}</span>` : e.age ? ` <span class="evc-role">aged ${esc(e.age)}</span>` : '');
      const links = [e.summary && historyLinks(e), e.du && `<a href="${esc(e.du)}" target="_blank" rel="noopener">${esc(e.name)} on Wikipedia</a>`, e.eu && `<a href="${esc(e.eu)}" target="_blank" rel="noopener">${esc(e.event)}</a>`].filter(Boolean).join(' · ');
      h += `<article class="evc ev-k" data-y="${e.y}"><div class="evc-main">${top(`<span class="bd k">${icon('cross')} fatal</span>${kind ? `<span class="bd s">${kind}</span>` : ''}`, who)}${e.what || e.summary ? `<p class="evc-s">${evMark(e.what || e.summary)}</p>` : ''}${links ? `<p class="evc-src">${links}</p>` : ''}</div>${evMap(e)}</article>`;
    }
  }
  loadCircuitLayouts();
  $('evl').innerHTML = h || '<p class="note">Nothing found. Try a driver, a circuit or a word such as “fire” or “stewards”.</p>';
  if (st.view === 'events') buildRail();
}
$('ev').addEventListener('click', e => {
  const d = e.target.closest('[data-d]'); if (d) select(+d.dataset.d, false);
});

/* ---------- SEASONS (study cards) ---------- */
let seasonsBuilt = false, seasonObserver, nextSeason = 0, seasonIdlePending = false, seasonAnchor = null;
const debutDrivers = {}, finalSeasonDrivers = {};
function mountSeason(y) {
  const slot = $('season-' + y);
  if (!slot?.classList.contains('season-placeholder')) return;
  seasonObserver?.unobserve(slot);
  slot.outerHTML = seasonCard(y);
}
function alignSeasonAnchor() {
  if (seasonAnchor == null || st.view !== 'seasons') return;
  const box = $('sv'), card = $('season-' + seasonAnchor);
  if (!card) return;
  const delta = card.getBoundingClientRect().top - box.getBoundingClientRect().top - 6;
  if (Math.abs(delta) > 1) box.scrollTop += delta;
}
function goSeason(y) {
  seasonAnchor = y;
  mountSeason(y);
  alignSeasonAnchor();
  afterPaint(alignSeasonAnchor);
  syncRail();
}
function fillSeasonsInIdleTime() {
  if (!window.requestIdleCallback || seasonIdlePending || nextSeason >= years.length) return;
  seasonIdlePending = true;
  requestIdleCallback(deadline => {
    seasonIdlePending = false;
    if (st.view !== 'seasons') return;
    for (let i = 0; i < 3 && nextSeason < years.length && deadline.timeRemaining() > 8; i++) {
      mountSeason(years[nextSeason++]);
    }
    fillSeasonsInIdleTime();
  });
}
function lineChanges(y) {
  const renamed = [], born = [], gone = [];
  for (const l of L) {
    if (l.k === 'indy') continue;
    if (l.c[y] && l.c[y - 1] && l.c[y - 1].s.at(-1)[0] !== l.c[y].s.at(-1)[0]) renamed.push([l, l.c[y - 1].s.at(-1)[0], l.c[y].s.at(-1)[0]]);
    else if (l.c[y] && l.c[y].s.length > 1) renamed.push([l, l.c[y].s[0][0], l.c[y].s.at(-1)[0]]);
    if (l.y0 === y && l.n >= 10) born.push(l);
    if (l.y1 === y - 1 && l.n >= 10) gone.push(l);
  }
  return {renamed, born, gone};
}
function seasonCard(y) {
  const v = Y[y], w = v.wdc, era = eraOf(y), pts = ptsOf(y), intro = F.intro && F.intro[y], regs = F.regs && F.regs[y], ev = evBy[y] || {k: [], c: []};
  const champ = d => { const m = mainIn(d, y); return `<div class="champ">${face(d, {empty: 'ph0'})}<div><span class="note" data-tip="World Drivers’ Champion">${WDC}${v.done < v.total ? ' (decided)' : ''}</span><b>${dLink(d)}</b>${m ? `${tLink(m.r[8], y, m.l)} · ${P[d] && P[d][y] ? P[d][y][1] + ' pts' : ''}` : ''}</div></div>`; };
  const wins = {}, poles = {}; for (const r of v.races || []) { if (!r[9]) continue; for (const d of r[5]) wins[d] = (wins[d] || 0) + 1; if (r[7] != null) poles[r[7]] = (poles[r[7]] || 0) + 1; }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const tw = top(wins), tp = top(poles);
  const ch = lineChanges(y);
  const debut = debutDrivers[y] || [];
  const lastS = y < Y1 ? finalSeasonDrivers[y] || [] : [];
  return `<article class="sn" id="season-${y}"><h2>${y}${era ? `<small>${esc(era.t)}</small>` : ''}${v.done < v.total ? `<small class="live">in progress: ${v.done}/${v.total} rounds</small>` : ''}</h2>
  <div>${w != null ? champ(w) : ''}
    ${v.wcc ? `<div class="champ wcc">${(() => { const wl = L.find(l => l.k === v.wccLin); return wl ? icoHTML(wl, v.wcc, true) : ''; })()}<div><span class="note" data-tip="World Constructors’ Champion">${WCC}</span><b><span class="hv" data-l="${esc(v.wccLin)}" data-y="${y}">${esc(cn(v.wcc))}</span> ${flag(cfl(v.wcc))}</b>engine ${engLogo(v.wccEng)}<span class="hv" data-te="${esc(v.wccEng)}">${esc(en(v.wccEng))}</span> ${flag(E[v.wccEng] && E[v.wccEng][1])}</div></div>` : ''}
    <div class="facts"><div><b class="display-num">${v.total}</b>Grands Prix</div><div><b class="display-num">${Object.keys(wins).length}</b>different winners</div>
    ${tw[0] ? `<div><b class="display-num">${tw[0][1]}</b>most wins: ${tw.filter(x => x[1] === tw[0][1]).map(x => fxD(x[0])).join('')}</div>` : ''}${tp[0] ? `<div><b class="display-num">${tp[0][1]}</b>most poles: ${tp.filter(x => x[1] === tp[0][1]).map(x => fxD(x[0])).join('')}</div>` : ''}
    <div><b>${esc((v.spec || '—').replace(' L ', ' '))}</b>main engine type</div><div><b>${(v.tyres || []).map(([k]) => `<span class="fx-t">${tyLogo(k)}${esc(tyn(k))}</span>`).join(' ') || '—'}</b>tyres${war(y) ? ' (tyre war)' : ''}</div></div>
    ${pts ? `<h4>Points system${ptsStart.has(y) ? '<span class="new">NEW</span>' : ''}</h4><p><b>${esc(pts.pts)}</b>${pts.fl ? ` · +${esc(pts.fl)} fastest lap` : ''}</p>` : ''}
    <h4>Standings</h4><div class="two">${pRows((stand[y] || []).slice(0, 5).map(([d, p, pt]) => { const m = mainIn(d, y); return pRow({cls: v.wdc === d ? 'ch' : '', lead: posB(p), media: av(d, m ? tcol(m.l, m.r[8]) : ''), title: dLink(d), side: `<b>${pt}</b>`}); }).join(''), 'sm')}
    ${v.cs ? pRows(v.cs.slice(0, 5).map(([c, e, p, pt]) => pRow({cls: v.wcc === c ? 'ch' : '', lead: posB(p), media: tMedia(c, y), title: `${tName(c, y)} ${flag(cfl(c))}`, side: `<b>${pt}</b>`})).join(''), 'sm') : ''}</div>
    ${(storiesByYear[y] || []).filter(story => story.placement === 'standings').map(story => `<p class="note standings-note"><b>${esc(evT(story))}</b><br>${esc(story.s)} ${historyLinks(story)}</p>`).join('')}
    ${v.races ? `<h4>Race winners</h4>${pRows(v.races.map(([rd, gpn, ca, date, circ, ws, wc, pl, fl, ran, gid]) => pRow({cls: ran ? '' : 'nr', lead: rd,
      media: ran && ws[0] != null ? av(ws[0]) : '<span class="av"></span>',
      title: ran ? ws.map(w => dLink(w, false)).join(' / ') : '<span class="m">not run yet</span>',
      sub: `<span data-tip="${esc(circ)} · ${esc(date)}">${flag(ca)} ${gpLink(gid, gpn.replace(/ Grand Prix$/, ' GP'))}</span>`,
      side: ran ? wc.map(c => tMark(c, y)).join('') : ''})).join(''), 'sm')}` : ''}
    <p><button data-year="${y}">Poles, fastest laps and engines</button></p></div>
  <div>${intro ? `<h4>The season in brief</h4><p>${esc(intro.s)} <a href="${esc(intro.u)}" target="_blank" rel="noopener">${esc(intro.label || 'Wikipedia')}</a></p>` : ''}
    ${regs ? `<h4>Regulation changes</h4>${regs.items.map(it => `<div class="reg"><b>${esc(it.h)}</b><p>${esc(it.s)}</p>${it.sources ? `<p class="note">${historyLinks(it)}</p>` : ''}</div>`).join('')}${regs.u ? `<p class="note"><a href="${esc(regs.u)}" target="_blank" rel="noopener">Wikipedia: ${y} regulation changes</a></p>` : ''}` : ''}
    ${era && era.y0 === y ? `<h4>New era begins</h4><p><b>${esc(era.t)}</b> (${eraSpan(era)}). ${esc(era.s)} <a href="${esc(era.u)}" target="_blank" rel="noopener">Wikipedia</a></p>` : ''}
    ${ch.born.length || ch.gone.length || ch.renamed.length ? `<h4>Teams</h4><div class="tags">${ch.born.map(l => { const c = l.c[y].s[0][0]; return `<span class="tag">${tMark(c, y, l)}<span class="lk" tabindex="0" role="link" data-l="${esc(l.k)}" data-y="${y}">${esc(cn(c))}</span> ${flag(cfl(c))}<span class="tag-n">enters</span></span>`; }).join('')}${ch.renamed.map(([l, a, b]) => `<span class="tag">${esc(cn(a))}${stepArrow}${tMark(b, y, l)}<span class="lk" tabindex="0" role="link" data-l="${esc(l.k)}" data-y="${y}">${esc(cn(b))}</span> ${flag(cfl(b))}<span class="tag-n">renamed</span></span>`).join('')}${ch.gone.map(l => { const c = l.c[y - 1].s.at(-1)[0]; return `<span class="tag gone">${tMark(c, y - 1, l)}${esc(cn(c))}<span class="tag-n">last raced ${y - 1}</span></span>`; }).join('')}</div>` : ''}
    ${debut.length ? `<h4>Debuts <span class="h3n">${debut.length}</span></h4>${pChips(debut)}` : ''}
    ${lastS.length ? `<h4>Final season for <span class="h3n">${lastS.length}</span></h4>${pChips(lastS)}` : ''}
    ${seasonStories(y, 'h4')}
    ${ev.k.length || ev.c.length ? `<h4>Events</h4>${ev.k.map(f => `<p>${icon('cross')} <b>${esc(f.name)}</b> — ${esc(f.date)}, ${esc(f.event)}, ${esc(f.circuit)}${fatalDetails(f)}</p>`).join('')}${ev.c.map(c => `<p><svg class="pill-ic" width="18" height="18" aria-hidden="true">${railPill(0, 0, '!', 'var(--swap)', '#000', c.major)}</svg> <b>${esc(evT(c))}</b>: ${esc(c.s)} ${historyLinks(c)}</p>`).join('')}` : ''}
  </div></article>`;
}
function drawSeasons() {
  if (!seasonsBuilt) {
    const byStarts = Object.keys(app).map(Number).map(d => [d, app[d].reduce((n, p) => n + p.r[1], 0)])
      .sort((a, b) => b[1] - a[1]);
    for (const [d] of byStarts) {
      const appearances = app[d];
      (debutDrivers[appearances[0].y] ||= []).push(d);
      (finalSeasonDrivers[appearances.at(-1).y] ||= []).push(d);
    }
    const box = $('sv');
    const slots = years.map(y => `<article class="sn season-placeholder" id="season-${y}" data-y="${y}" aria-busy="true"><h2>${y}</h2><div class="skeleton-block" aria-hidden="true"></div><div class="skeleton-block" aria-hidden="true"></div></article>`).join('');
    box.innerHTML = `<div class="sv">${slots}</div>`;
    seasonObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) mountSeason(+entry.target.dataset.y);
    }, {root: box, rootMargin: '800px 0px'});
    for (const slot of box.querySelectorAll('.season-placeholder')) seasonObserver.observe(slot);
    new ResizeObserver(alignSeasonAnchor).observe(box.firstElementChild);
    for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown']) {
      box.addEventListener(event, () => { seasonAnchor = null; }, {passive:true});
    }
    mountSeason(Y1);
    seasonsBuilt = true;
  }
  fillSeasonsInIdleTime();
}
$('sv').addEventListener('click', e => {
  const b = e.target.closest('[data-year]'); if (b) { open(() => yearPanel(+b.dataset.year)); return; }
  const t = e.target.closest('[data-d],[data-l]'); if (!t) return;
  if (t.dataset.d != null) { select(+t.dataset.d, false); } else pickTeam(t.dataset.l, +t.dataset.y);
});

// season search: each year's champions, teams, winners, Grands Prix, rules, story and events, matched like the events search
let svIdx = null;
function svIndex() {
  return years.map(y => { const v = Y[y], ch = lineChanges(y), era = eraOf(y), regs = F.regs && F.regs[y], intro = F.intro && F.intro[y], ev = evBy[y] || {k: [], c: []};
    const parts = [
      ['Champion', v.wdc != null ? D[v.wdc][0] : ''], ['Constructors’ champion', v.wcc ? cn(v.wcc) : ''],
      ['Race winners', [...new Set((v.races || []).flatMap(r => r[5].map(d => D[d][0])))].join(', ')],
      ['Grands Prix', (v.races || []).map(r => r[1] + ' Grand Prix · ' + r[4]).join(', ')],
      ['Teams', (v.cs || []).map(([c]) => cn(c)).concat(ch.born.map(l => cn(l.c[y].s[0][0]))).join(', ')],
      ['Engine', v.spec || ''], ['Tyres', (v.tyres || []).map(([k]) => tyn(k)).join(', ') + (war(y) ? ' · tyre war' : '')],
      ['Era', era ? era.t : ''], ['In brief', intro ? intro.s : ''],
      ...(regs ? regs.items.map(it => ['Rules', it.h + '. ' + it.s]) : []),
      ['Debuts', (debutDrivers[y] || []).map(d => D[d][0]).join(', ')],
      ...ev.k.map(f => ['Fatal accident', f.name + ', ' + f.event]), ...ev.c.map(c => ['Event', evT(c) + '. ' + c.s]),
      ...(storiesByYear[y] || []).map(e => ['Race story', evT(e) + '. ' + e.s])];
    return {y, parts: parts.map((x, i) => [...x, i]).filter(x => x[1]), all: parts.map(x => x[1]).join(' · ')}; });
}
function svSearch() {
  const q0 = $('svq').value.trim(), box = $('svr');
  if (!q0) { box.classList.add('hide'); box.innerHTML = ''; return; }
  svIdx ||= svIndex();
  const find = m => svIdx.map(it => { if (/^\d{1,4}$/.test(q0)) return String(it.y).includes(q0) ? [it, ['Season', `${it.y}${it.parts[0] ? ' · ' + it.parts[0][0] + ': ' + it.parts[0][1] : ''}`, -1]] : null;  // digits: the years that contain them
    // all words in one part, or spread over the season: then show the part with the first word
    const hit = it.parts.find(p => m.test(p[1])) || (m.test(it.all) ? it.parts.find(p => m.test(p[1], [0])) : null);
    return hit ? [it, hit] : null; }).filter(Boolean);
  let m = matcher(q0), res = find(m);
  if (!res.length) { const who = searchSIDX(q0).slice(0, 1); if (who.length) { m = matcher(who[0].t === 'd' ? last(who[0].name) : who[0].name); res = find(m); } }
  res.sort((a, b) => a[1][2] - b[1][2] || b[0].y - a[0].y);  // champions before winners before the rest, newest first
  const snip = t => { const a = Math.max(0, m.at(t) - 50); return (a ? '…' : '') + m.mark(t.slice(a, a + 150)) + (t.length > a + 150 ? '…' : ''); };
  box.innerHTML = `<p class="note">${res.length ? `${res.length} season${res.length === 1 ? '' : 's'}` : 'No season found. Try a year, a champion, a team or a word such as “turbo” or “refuelling”.'}</p>` +
    res.slice(0, 60).map(([it, [k, t]]) => `<button type="button" class="svh" data-goseason="${it.y}"><b>${it.y}</b><span><span class="svk">${esc(k)}</span> ${snip(t)}</span></button>`).join('');
  box.classList.remove('hide');
  placeFlyout(box);
}
$('svq').addEventListener('input', svSearch);
$('svq').addEventListener('focus', svSearch);
$('svq').addEventListener('keydown', e => { if (e.key === 'Escape') { e.target.value = ''; svSearch(); } if (e.key === 'Enter') { const f = $('svr').querySelector('.svh'); if (f) f.click(); } });
$('svr').addEventListener('click', e => { const g = e.target.closest('.svh'); if (!g) return; e.stopPropagation(); $('svr').classList.add('hide'); if (st.view !== 'seasons') setView('seasons'); goSeason(+g.dataset.goseason); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.vq')) $('svr').classList.add('hide'); });

/* ---------- GRANDS PRIX: every Grand Prix, the circuits and layouts it used, every race ---------- */
const GPS = F.GP || {}, CIR = F.CI || {}, LAY = F.LY || {};
const gpRaces = {};  // Grand Prix id: its races, oldest first
for (const y of [...years].reverse()) for (const r of Y[y].races || []) if (r[10]) (gpRaces[r[10]] ||= []).push({y, r});
// Drawings are shared by the Grands Prix grid and panels opened from season or event links.
const circuitLayoutsURL = document.currentScript.dataset.circuitLayouts;
let circuitLayoutsPending = false;
// drawn length of a layout in its own units, to turn kilometres into drawing units
const pathLen = {};
const drawnLength = lay => pathLen[lay] ??= (() => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', window.F1L[lay][0]); return e.getTotalLength(); })();
// km: the lap length; side: the frame size in km shared by all layouts of one circuit, so their sizes compare
function trackSVG(lay, cls = '', km = 0, side = 0) {
  const t = lay && window.F1L?.[lay];
  if (t) {
    let vb = t[1].split(' ').map(Number);
    if (km && side) { const s = side * drawnLength(lay) / km, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2; vb = [cx - s / 2, cy - s / 2, s, s]; }
    return `<svg class="trk-svg${cls}" viewBox="${vb.map(v => +v.toFixed(1)).join(' ')}" aria-hidden="true"><path d="${t[0]}"${t[2] ? ` transform="rotate(${t[2]})"` : ''} style="stroke-width:${(Math.max(vb[2], vb[3]) / 28).toFixed(1)}"/></svg>`;
  }
  if (lay && !window.F1L) return `<span class="trk-svg skeleton-block${cls}" data-track-layout="${esc(lay)}"${km ? ` data-km="${km}"` : ''} aria-hidden="true"></span>`;
  return `<span class="trk-svg none${cls}">no drawing</span>`;
}
function loadCircuitLayouts() {
  if (window.F1L || circuitLayoutsPending) return;
  circuitLayoutsPending = true;
  const script = document.createElement('script');
  const finish = () => {
    circuitLayoutsPending = false;
    const loaded = Boolean(window.F1L);
    // layouts of one circuit waiting together get their shared km frame now that the drawings are here
    if (loaded) for (const box of document.querySelectorAll('.gp-lays')) {
      const els = [...box.querySelectorAll('[data-track-layout][data-km]')].filter(el => window.F1L[el.dataset.trackLayout]);
      const side = Math.max(0, ...els.map(el => { const vb = window.F1L[el.dataset.trackLayout][1].split(' ').map(Number); return Math.max(vb[2], vb[3]) * el.dataset.km / drawnLength(el.dataset.trackLayout); }));
      for (const el of els) el.dataset.side = side;
    }
    for (const el of document.querySelectorAll('[data-track-layout]')) {
      if (loaded) {
        const cls = el.classList.contains('big') ? ' big' : '';
        el.outerHTML = trackSVG(el.dataset.trackLayout, cls, +el.dataset.km || 0, +el.dataset.side || 0);
      } else {
        el.classList.replace('skeleton-block', 'none');
        el.removeAttribute('aria-hidden');
        el.textContent = 'drawing unavailable';
      }
    }
    if (!loaded) script.remove();
  };
  script.onload = finish;
  script.onerror = finish;
  script.src = circuitLayoutsURL;
  document.head.append(script);
}
const gpName = id => GPS[id] ? GPS[id][0] : id;
const gpLink = (id, label = gpName(id)) => `<span class="lk" tabindex="0" role="link" data-gp="${esc(id)}">${esc(label)}</span>`;
function gpWins(rs) {
  const dw = {}, tw = {};
  for (const {y, r} of rs) if (r[9]) {
    for (const d of r[5]) (dw[d] ||= []).push(y);
    for (const c of r[6]) { const t = tw[cn(c)] ||= {c, y, ys: []}; t.ys.push(y); t.c = c; t.y = y; }
  }
  return {drivers: Object.entries(dw).map(([d, ys]) => [+d, ys]).sort((a, b) => b[1].length - a[1].length || b[1].at(-1) - a[1].at(-1)),
    teams: Object.values(tw).sort((a, b) => b.ys.length - a.ys.length || b.y - a.y)};
}
let gpFilter = 'all', gpQuery = '';
// what a Grand Prix can be found by: its names, every circuit it used, their towns and countries, named corners
const gpIndex = id => { const g = GPS[id] || [], out = [['', g[0]], ['', g[1]], ['country', cname(g[2])]];
  for (const cid of new Set(gpRaces[id].map(x => x.r[11]))) { const c = CIR[cid] || [];
    out.push(['circuit', c[0]], ['circuit', c[1]], ['city', c[4]], ['country', cname(c[5])]);
    // the circuit's common name, as its Wikipedia article is titled ("Interlagos Circuit" for Autódromo José Carlos Pace)
    const wiki = ((F.CNOTE || {})[cid] || {}).wiki;
    if (wiki) { let t = wiki.split('/wiki/')[1] || ''; try { t = decodeURIComponent(t); } catch (e) {} out.push(['circuit', t.replace(/_/g, ' ')]); }
    for (const k of ((F.CNOTE || {})[cid] || {}).corners || []) out.push(['corner', k]); }
  return out.filter(x => x[1]); };
function drawGP() {
  $('gv').innerHTML = `<div class="gp-wrap"><div class="gp-top"><p class="note" id="gpn"></p></div><div class="gp-grid" id="gpg"></div></div>`;
  gpGrid();
}
$('gpfs').options[1].text = `On the ${Y1} calendar`;
$('gpfs').addEventListener('change', e => { gpFilter = e.target.value; if ($('gpg')) gpGrid(); });
$('gpq').addEventListener('input', e => { gpQuery = e.target.value; if ($('gpg')) gpGrid(); });
function gpGrid() {
  const now = new Set((Y[Y1].races || []).map(r => r[10])), m = matcher(gpQuery);
  const hits = {};
  const ids = Object.keys(gpRaces).filter(id => gpFilter === 'all' || (gpFilter === 'now') === now.has(id)).filter(id => {
      if (m.empty) return true; const h = gpIndex(id).find(([, v]) => m.test(v)); if (h) hits[id] = h; return !!h; })
    .sort((a, b) => gpRaces[b].length - gpRaces[a].length || gpName(a).localeCompare(gpName(b)));
  $('gpn').textContent = !m.empty ? `${ids.length} match${ids.length === 1 ? '' : 'es'} for “${m.q}”` : `${ids.length} Grands Prix, most races first. Open one for its circuits, every layout and every race.`;
  $('gpg').innerHTML = ids.map(id => gpCard(id, hits[id])).join('') || '<p class="note">Nothing found. Try a town, a country or a corner such as “Eau Rouge”.</p>';
  if (ids.length) loadCircuitLayouts();
}
function gpCard(id, hit) {
  const rs = gpRaces[id], a = rs[0], b = rs.at(-1), g = GPS[id] || [id, id, ''];
  const top = gpWins(rs).drivers[0], won = [...rs].reverse().find(x => x.r[9] && x.r[5].length);
  const person = (d, label) => `<span class="gpc-w"><span class="gpc-l">${label}</span>${av(d)}<span>${esc(last(D[d][0]))}</span>`;
  return `<button type="button" class="gpc" data-gp="${esc(id)}"><span class="gpc-t">${trackSVG(b.r[12])}</span><span class="gpc-b">
    <b class="gpc-n">${flag(g[2] || (CIR[b.r[11]] || [])[5])} ${esc(g[1] || g[0])}</b>
    <span class="gpc-c">${esc((CIR[b.r[11]] || [b.r[11]])[0])}</span>
    <span class="gpc-p">${(() => { const c = CIR[b.r[11]] || []; return `${esc(c[4] || '')}${c[5] ? `, ${flag(c[5])} ${esc(cname(c[5]))}` : ''}`; })()}</span>
    <span class="gpc-m">${yearSpan(a.y, b.y, b.y === Y1)} · ${rs.length} race${rs.length > 1 ? 's' : ''}</span>
    ${won ? `${person(won.r[5][0], 'Last win')}<span class="m">${won.y}</span></span>` : ''}
    ${top ? `${person(top[0], 'Most wins')}<span class="m">${top[1].length}</span></span>` : ''}
    ${hit && hit[0] && hit[0] !== 'circuit' ? `<span class="gpc-hit">${esc(hit[0])}: <b>${esc(hit[1])}</b></span>` : ''}</span></button>`;
}
function gpPanel(id) {
  const g = GPS[id] || [id, id, ''], rs = gpRaces[id] || [], latest = rs.at(-1), w = gpWins(rs);
  const circ = new Map();
  for (const {y, r} of rs) {
    const c = circ.get(r[11]) || {id: r[11], ys: [], lays: new Map()}; c.ys.push(y);
    const k = r[12] || '?', l = c.lays.get(k) || {lay: r[12], ys: []}; l.ys.push(y); c.lays.set(k, l); circ.set(r[11], c);
  }
  const layOf = (cid, ys) => Object.values(LAY[cid] || {}).find(x => x[2].includes(ys.at(-1)));
  // every layout of a circuit is drawn at the same km scale: the frame fits the largest one
  const sideKm = c => window.F1L ? Math.max(0, ...[...c.lays.values()].map(l => { const t = window.F1L[l.lay], km = layOf(c.id, l.ys)?.[0];
    if (!t || !km) return 0; const vb = t[1].split(' ').map(Number); return Math.max(vb[2], vb[3]) * km / drawnLength(l.lay); })) : 0;
  const spec = (cid, ys) => { const v = layOf(cid, ys); return v ? [v[0] ? `${v[0].toFixed(3)} km` : '', v[1] ? `${v[1]} turns` : ''].filter(Boolean).join(' · ') : ''; };
  const kind = c => [{RACE: 'permanent circuit', STREET: 'street circuit', ROAD: 'road course'}[c[2]], {CLOCKWISE: 'clockwise', ANTI_CLOCKWISE: 'anticlockwise'}[c[3]]].filter(Boolean).join(', ');
  const circuits = [...circ.values()].map(c => { const ci = CIR[c.id] || [c.id, c.id, '', '', '', '']; return `<div class="gp-ci">
      <div class="gp-ci-h"><b>${esc(ci[1])}</b><span class="note">${esc(ci[4])}, <span class="hv nw" data-cty="${esc(ci[5] || '')}">${flag(ci[5])} ${esc(cname(ci[5]))}</span>${kind(ci) ? ' · ' + esc(kind(ci)) : ''}</span></div>
      ${yearStrip(c.ys, rs[0].y, rs.at(-1).y)}
      ${(() => { const n = (F.CNOTE || {})[c.id]; return n ? `<p class="gp-note">${esc(n.note)} <a href="${esc(n.wiki)}" target="_blank" rel="noopener">Wikipedia</a></p>${n.corners.length ? `<div class="gp-corners"><span class="who-cap">Named corners</span>${n.corners.map(x => `<span class="tag sm">${esc(x)}</span>`).join('')}</div>` : ''}` : ''; })()}
      <div class="gp-lays">${(() => { const many = c.lays.size > 1, side = many ? sideKm(c) : 0; return [...c.lays.values()].map(l => `<figure class="gp-lay">${trackSVG(l.lay, '', many ? layOf(c.id, l.ys)?.[0] || 0 : 0, side)}<figcaption><b>${l.ys.length > 1 ? yearsShort(l.ys, 'race') : l.ys[0]}</b><span>${spec(c.id, l.ys)}</span></figcaption></figure>`).join(''); })()}</div></div>`; }).join('');
  const races = rs.slice().reverse().map(({y, r}) => { const [rd, , , date, cName, ws, wc, pl, fl, ran, , , , laps] = r; return pRow({cls: ran ? '' : 'nr',
    lead: `<button type="button" class="ychip" data-goseason="${y}" data-tip="Open the ${y} season">${y}</button>`,
    media: ran && ws[0] != null ? av(ws[0]) : '<span class="av"></span>',
    title: ran ? ws.map(x => dLink(x)).join(' / ') : '<span class="m">not run yet</span>',
    // team on one line; date, round, circuit and laps on the next, in view rather than in a tooltip
    sub: `${ran ? `<span class="pr-tm">${wc.map(c => tLink(c, y)).join(' / ')}</span>` : ''}<span class="pr-m">${[fmtDate(date).replace(/ \d{4}$/, ''), `round ${rd}`, cName, laps ? `${laps} laps` : ''].filter(Boolean).map(esc).join(' · ')}</span>`,
    side: ran ? `${pl != null ? `<span class="pr-s">pole ${dCode(pl)}</span>` : ''}${flHTML(fl)}` : ''}); }).join('');
  const ran = rs.filter(x => x.r[9]);
  return {title: `${flag(g[2] || (CIR[latest.r[11]] || [])[5])} ${esc(g[1])}`, body: `<div class="gp-h">${trackSVG(latest && latest.r[12], ' big')}<div class="who-b">
      <div class="who-nat"><span class="who-cap">Held in</span> ${[...new Map([...circ.keys()].map(cid => CIR[cid] || []).map(c => [c[4] + c[5], c])).values()].map(c => `<span class="nw">${esc(c[4] || '')}, <span class="hv" data-cty="${esc(c[5] || '')}">${flag(c[5])} ${esc(cname(c[5]))}</span></span>`).join(' · ')}</div>
      <div class="who-born">${rs.length ? `${yearSpan(rs[0].y, rs.at(-1).y, rs.at(-1).y === Y1)}` : ''} · held ${new Set(rs.map(x => x.y)).size} season${rs.length > 1 ? 's' : ''}</div>
      ${g[3] ? `<div class="who-born gp-off"><span class="who-cap">Official name, ${latest.y}</span> ${esc(g[3])}</div>` : ''}
      <div class="who-born">Latest layout: ${esc((CIR[latest.r[11]] || [''])[0])}${spec(latest.r[11], [latest.y]) ? ' · ' + spec(latest.r[11], [latest.y]) : ''}</div></div></div>
    ${statTiles([[ran.length, 'races run'], [circ.size, circ.size > 1 ? 'circuits' : 'circuit'], [w.drivers.length, 'different winners']])}
    <h3>Circuits and layouts</h3>${circuits}<p class="note">Layout drawings: <a href="https://github.com/MisterSix2295/f1-circuits-svg" target="_blank" rel="noopener">f1-circuits-svg</a> (MIT). Length and turns: F1DB.</p>
    ${w.drivers.length ? `<h3>Most wins</h3><div class="two">${pRows(w.drivers.slice(0, 6).map(([d, ys], i) => pRow({lead: i + 1, media: av(d), title: dLink(d), sub: `<span class="m">${yearsShort(ys)}</span>`, side: `<b>${ys.length}</b>`})).join(''), 'sm')}
      ${pRows(w.teams.slice(0, 6).map((t, i) => pRow({lead: i + 1, media: tMedia(t.c, t.y), title: `${tName(t.c, t.y)} ${flag(cfl(t.c))}`, sub: `<span class="m">${yearsShort(t.ys)}</span>`, side: `<b>${t.ys.length}</b>`})).join(''), 'sm')}</div>` : ''}
    <h3>Every race <span class="h3n">${rs.length}</span></h3>${pRows(races, 'yr')}<p class="note">Newest first. Data: F1DB.</p>`};
}
// A Grand Prix name anywhere on the site opens the same card.
document.addEventListener('click', e => {
  const c = e.target.closest('[data-gp]'); if (!c) return;
  e.stopPropagation();
  hideTip();
  open(() => gpPanel(c.dataset.gp), false, loadCircuitLayouts);
});

/* ---------- HELP ---------- */
function helpPanel() {
  const ic = [...document.querySelectorAll('#legend i')].map(i => i.innerHTML);
  const row = (icon, title, text) => `<div class="hl"><i>${icon}</i><p><b>${title}</b><br>${text}</p></div>`;
  return {title: 'How to read this map', body: `<h3>Tabs</h3>
  ${row(icon('grid'), 'Teams', 'One column per team <b>lineage</b> (a team through all its names: Toleman, Benetton, Renault, Alpine). Rows are years, newest at the top. Each cell shows that team’s drivers in that season.')}
  ${row(icon('bars'), 'Drivers', 'One bar per driver across the years they raced, coloured by team. Most recent drivers first.')}
  ${row(icon('book'), 'Seasons', `A study card per year: ${WDC} and ${WCC}, key numbers, what changed in the rules (from Wikipedia), new and departed teams and drivers, events.`)}
  ${row(icon('alert'), 'Events', 'Fatal accidents, controversies and race stories on one timeline.')}
  <h3>Marks on the Teams map</h3>
  ${row(ic[0], `${WDC} · World Drivers’ Champion`, `Gold ring and ${starHTML} around the driver who won the Drivers’ title that year.`)}
  ${row(ic[1], `${WCC} · World Constructors’ Champion`, 'Gold frame and the trophy “WCC” flag on the cell of the team that won the Constructors’ title. Beside the year: the WDC photo on top, the WCC team below.')}
  ${row(ic[2], 'Mid-season seat swap', 'A short dashed link joins drivers who shared a seat during the season.')}
  ${row(ic[3], 'Team names', 'A logo and name mark the start of a team’s time under that name. Hover the label to see when the team changed names, or click it for the team’s history.')}
  ${row(ic[4], 'Gap', 'Dashed line: the lineage skipped seasons.')}
  ${row(ic[5], 'Tyre supplier', 'A tyre with the maker’s colour and initial, shown only in “tyre war” years, when more than one tyre maker supplied the grid. Hover it to see which teams ran on whose tyres.')}
  ${row(icon('lines'), 'Lines', 'Straight line: the driver stayed in the team. Curve: the driver moved to another team. Turn “All moves” off to see lines only for what you select.')}
  <h3>Left column (years)</h3>
  ${row('<svg width="14" height="34" aria-hidden="true"><rect x="0" y="0" width="14" height="34" rx="3" fill="var(--red)" opacity=".85"/></svg>', 'Era strip', 'Coloured strip = regulation era. Hover it for what changed and who won in it, click it for the season.')}
  ${row('<svg width="32" height="18" aria-hidden="true">' + railPill(0, 0, 'pts', 'color-mix(in srgb,var(--mut) 22%,transparent)', 'var(--ink)') + '</svg>', 'New points system', 'From this year a different points table applies. Hover it for the table, click to open the year.')}
  ${row('<svg width="18" height="18" aria-hidden="true">' + railPill(0, 0, '✝', 'var(--ink)', 'var(--bg)') + '</svg>', 'Fatal accident', 'A driver or track worker died in a motorsport accident. Hover it for what happened; a number means several that year.')}
  ${row('<svg width="18" height="18" aria-hidden="true">' + railPill(0, 0, '!', 'var(--swap)', '#000') + '</svg>', 'Controversy', 'A disputed race or scandal that year; hover it for the story. A red ring marks the major ones (Spygate, Crashgate…).')}
  <h3>Doing things</h3>
  ${row(icon('click'), 'Click a driver', 'Highlights their whole career and opens their card: teams, numbers, results each season.')}
  ${row(icon('collapse'), 'Collapse the card', 'This button in a driver’s card hides the card and keeps their path highlighted; their chip in the toolbar opens the card again. × (or Esc) closes the card and clears the driver.')}
  ${row(icon('plus'), 'Expand a line-up', 'Click a + badge to reveal the rest of the line-up and their paths. Click × or press Escape to collapse it.')}
  ${row(icon('compare'), 'Compare drivers', 'Open a driver and press “Compare with another driver”, then pick the next one on the map or in the search. In the comparison, “+ Add a driver” adds more (up to 4), “remove” takes one out. (Shift+click on the map does the same.)')}
  ${row(icon('order'), 'Team order', 'Left to right, teams still racing come first, by default the one with the longest history; retired teams follow, each in a column of its own, the most recently active first, so teams of the same years stand together. Change it with the “Order” menu: titles, wins, history length, age, A–Z. “Current teams only” keeps just the teams on today’s grid, with all their earlier names.')}
  ${row(icon('calendar'), 'Click a year', 'The full season: standings, every race winner, pole and fastest lap, engines, rule changes.')}
  ${row(icon('info'), 'Data', `F1DB${F.meta.f1db ? ' ' + esc(F.meta.f1db) : ''} (results through ${esc(F.meta.lastRace)}, ${esc(F.meta.lastDate)}), Wikipedia, FIA, Formula 1 and Formula 1 Wiki (events and rules), Wikipedia and Wikidata (bases), linked sources (nicknames), formula1.com (current team emblems and driver portraits), Wikimedia Commons and linked archives (historical portraits and emblems), F1Technical and linked sources (archival emblems). Flags: <a href="https://github.com/twitter/twemoji" target="_blank" rel="noopener">Twemoji</a>, CC BY 4.0.`)}
  ${row(icon('link'), 'Share', 'The address bar keeps the selected driver, e.g. #lewis-hamilton. Esc clears everything.')}`};
}
// Legend toggles: a second press closes the panel while it shows the legend
$('help').onclick = () => { const p = $('panel'); if (p.classList.contains('open') && p.dataset.card === 'help') { p.classList.remove('open'); return; } open(helpPanel()); p.dataset.card = 'help'; };
$('theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('f1theme', t); } catch (e) {} };

/* ---------- PANEL ---------- */
let panelRequest = 0;
// true while the panel shows the selected driver (or the comparison), so closing it also clears that selection
let selPanel = false;
// Pin the phone card to the visible screen even when mobile Safari zooms the page.
function fitPhonePanel() {
  const panel = $('panel'), viewport = window.visualViewport;
  if (!isPhone() || !viewport) return;
  for (const [key, value] of Object.entries({
    x: viewport.offsetLeft, y: viewport.offsetTop, width: viewport.width, height: viewport.height
  })) panel.style.setProperty(`--panel-${key}`, `${value}px`);
}
window.visualViewport?.addEventListener('resize', fitPhonePanel);
window.visualViewport?.addEventListener('scroll', fitPhonePanel);
PHONE.addEventListener('change', fitPhonePanel);
function open(content, wide = false, onReady) {
  selPanel = false;
  $('pmin').classList.add('hide');
  const panel = $('panel'), body = $('pc'), title = $('panel-title'), request = ++panelRequest;
  panel.dataset.card = '';
  fitPhonePanel();
  panel.classList.add('open');
  panel.classList.toggle('wide', wide);
  const deferred = typeof content === 'function';
  const render = () => {
    if (request !== panelRequest || !panel.classList.contains('open')) return;
    const card = deferred ? content() : content;
    title.innerHTML = card.title;
    body.innerHTML = card.body;
    body.removeAttribute('aria-busy');
    body.scrollTop = 0;
    onReady?.();
  };
  if (deferred) {
    title.textContent = '';
    showLoading(body);
    body.scrollTop = 0;
    afterPaint(render);
  } else render();
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtDate = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : v; };
const ranges = ys => { const out = []; for (const y of ys) { const l = out.at(-1); if (l && l[1] === y - 1) l[1] = y; else out.push([y, y]); } return out.map(([a, b]) => a === b ? a : `${a}–${b}`).join(', '); };
// years with gaps, kept short: the span (and how many, with a unit), the full list in a tooltip
const yearsShort = (ys, unit = '') => { const r = ranges(ys); if (!r.includes(',')) return unit ? `${r} · ${ys.length} ${unit}${ys.length > 1 ? 's' : ''}` : r;
  return `<span class="hv" data-tip="${r}">${Math.min(...ys)}–${Math.max(...ys)}${unit ? ` · ${ys.length} ${unit}${ys.length > 1 ? 's' : ''}` : ''}</span>`; };
// F1DB family relationship types, as read from the driver whose card is open
const FAM = {SIBLING: 'Sibling', HALF_SIBLING: 'Half-sibling', CHILD: 'Child', PARENT: 'Parent', GRANDCHILD: 'Grandchild', GRANDPARENT: 'Grandparent',
  SIBLINGS_CHILD: 'Nephew / niece', PARENTS_SIBLING: 'Uncle / aunt', PARENTS_SIBLINGS_CHILD: 'Cousin', COUSIN: 'Cousin',
  SIBLINGS_GRANDCHILD: 'Great-nephew / great-niece', GRANDPARENTS_SIBLING: 'Great-uncle / great-aunt',
  SIBLING_IN_LAW: 'Brother- / sister-in-law', CHILD_IN_LAW: 'Son- / daughter-in-law', PARENT_IN_LAW: 'Father- / mother-in-law',
  SIBLINGS_CHILD_IN_LAW: 'Nephew- / niece-in-law'};
// a type F1DB adds later still reads as words: GREAT_THING becomes "Great thing"
const famLabel = t => FAM[t] || (t.charAt(0) + t.slice(1).toLowerCase().replace(/_/g, ' '));
const tdot = (l, cid) => `<span class="dot" style="background:${tcol(l, cid)}"></span>`;
// a team's mark: its logo, or the livery dot of its lineage when there is no logo
const mark = (c, l, size = ' sm') => logo(c) ? teamLogo(c, size) : l ? tdot(l, c) : '';
// a team in one line: mark, name, flag
const teamNm = (c, l, fl = true) => `<span class="tt-nw">${mark(c, l)}${esc(cn(c))}${fl ? ' ' + flag(cfl(c)) : ''}</span>`;
// a driver's photo, or an empty placeholder of the given class (none when empty is '')
const face = (d, {cls = '', empty = cls, c, alt = '', lazy = true} = {}) => { const ph = photo(d), st = c ? ` style="--c:${c}"` : '';
  return ph ? `<img${cls ? ` class="${cls}"` : ''} src="${ph}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}${st}>` : empty ? `<span class="${empty}"${st}></span>` : ''; };
const carNumber = (n, color) => `<span class="car-number" style="--number-color:${color}">${esc(n)}</span>`;

// list rows: lead (position, round, year), media (portrait or team mark), name link with a sub-line, numbers on the right
const av = (d, c) => face(d, {cls: 'av', c});
const fxD = d => `<span class="fx-d">${av(d)}<span class="lk" tabindex="0" role="link" data-d="${d}">${esc(last(D[d][0]))}</span></span>`;
// fastest lap: one driver, or a list when several set the same time
// drivers who shared the fastest time: two fit as codes; more show the first and "+N", all named in the tip
const flHTML = fl => {
  const ds = fl == null ? [] : [].concat(fl);
  if (!ds.length) return '';
  const all = ds.map(d => D[d][0]).join(', '), more = ds.length > 2 ? ds.length - 1 : 0;
  return `<span class="pr-s">${ds.length > 1 ? 'joint fastest lap' : 'fastest lap'} ${(more ? ds.slice(0, 1) : ds).map(dCode).join(' ')}${more ? ` <span class="fl-more" data-tip="Joint fastest lap: ${esc(all)}" aria-label="and ${more} more: ${esc(all)}">+${more}</span>` : ''}</span>`;
};
const dLink = (d, fl = true) => `<span class="lk" tabindex="0" role="link" data-d="${d}">${esc(D[d][0])}</span>${fl ? ' ' + flag(D[d][2]) : ''}`;
const dCode = d => `<span class="mini">${av(d)}<span class="lk" tabindex="0" role="link" data-d="${d}" data-tip="${esc(D[d][0])}">${esc(D[d][1])}</span></span>`;
const linOf = (c, y) => L.find(l => l.c[y] && l.c[y].s.some(s => s[0] === c));
const tName = (c, y, lin = linOf(c, y)) => lin ? `<span class="lk" tabindex="0" role="link" data-l="${esc(lin.k)}" data-y="${y}">${esc(cn(c))}</span>` : esc(cn(c));
const tMark = (c, y, lin = linOf(c, y)) => mark(c, lin);
const tLink = (c, y, lin = linOf(c, y)) => `<span class="tn">${tMark(c, y, lin)}${tName(c, y, lin)}</span>`;
const tMedia = (c, y, lin = linOf(c, y)) => `<span class="av tm">${mark(c, lin, '')}</span>`;
const pRow = ({lead, media = '', title, sub = '', side = '', cls = ''}) => `<div class="pr${cls ? ' ' + cls : ''}">${lead != null ? `<span class="pr-i">${lead}</span>` : ''}${media}<span class="pr-n"><span class="pr-t">${title}</span>${sub ? `<span class="pr-s">${sub}</span>` : ''}</span><span class="pr-v">${side}</span></div>`;
const pRows = (html, cls = '') => `<div class="prs${cls ? ' ' + cls : ''}">${html}</div>`;
const pChips = (arr, n = 12) => `<div class="pchips">${arr.slice(0, n).map(d => `<span class="pchip">${av(d)}${dLink(d, false)}</span>`).join('')}${arr.length > n ? `<span class="note">and ${arr.length - n} more</span>` : ''}</div>`;
const stepArrow = '<i class="cha" aria-hidden="true"></i>';
const chipSequence = chips => chips.map((chip, i) =>
  i ? `<span class="chip-step">${stepArrow}${chip}</span>` : chip
).join('');
function driverPanel(d) {
  const a = app[d], dd = D[d], ys = dyears(d), lp = a.at(-1);
  const tot = k => a.reduce((s, p) => s + p.r[k], 0);
  const nums = []; for (const p of a) { const n = p.r[6]; if (n == null) continue; const l = nums.at(-1); if (l && l.n === n) l.b = p.y; else nums.push({n, a: p.y, b: p.y}); }
  const latest = F.latestNumbers?.[d];
  if (latest && (nums.at(-1)?.n !== latest[0] || nums.at(-1)?.b !== latest[1])) {
    nums.push({n: latest[0], a: latest[1], b: latest[1]});
  }
  const stints = []; for (const p of a) { const l = stints.at(-1); if (l && l.cid === p.r[8] && l.y1 >= p.y - 1) l.y1 = p.y; else stints.push({cid: p.r[8], l: p.l, y0: p.y, y1: p.y}); }
  const nat = [dd[2], dd[3]].filter(Boolean);
  const f = F.fatal.find(x => x.d === d);
  const rel = F.family[d] || [];
  const color = tcol(lp.l, lp.r[8]);
  const number = nums.at(-1)?.n ?? dd[6];
  return {title: `${esc(dd[0])}${number != null ? ` ${carNumber(number, color)}` : ''}`, body: `<div class="who who-d">${face(d, {alt: dd[0], c: color, lazy: false})}<div class="who-b">${nickHTML(NK.d[dd[8]])}
  <div class="who-nat"><span class="who-cap">${ys.at(-1) === Y1 ? 'Represents' : 'Represented'}</span><span>${nat.map(x => `<span class="hv" data-cty="${esc(x)}">${flag(x)} ${esc(cname(x))}</span>`).join(' / ')}</span></div>
  ${dd[4] ? `<div class="who-born">Born ${esc(fmtDate(dd[4]))}${dd[7] || dd[10] ? ` in ${[dd[7] ? esc(dd[7]) : '', dd[10] ? `<span class="nw hv" data-cty="${esc(dd[10])}">${flag(dd[10])} ${esc(cname(dd[10]))}</span>` : ''].filter(Boolean).join(', ')}` : ''}${dd[5] ? `<br>Died ${esc(fmtDate(dd[5]))}` : ''}</div>` : ''}
  <div class="who-born">In F1 ${yearSpan(ys[0], ys.at(-1))}</div>
  <div class="who-team"><span class="team-pill">${mark(lp.r[8], lp.l)}<span class="lk" tabindex="0" role="link" data-l="${esc(lp.l.k)}" data-y="${lp.y}">${esc(cn(lp.r[8]))}</span><span class="m">${lp.y < Y1 ? `until ${lp.y}` : `since ${stints.at(-1).y0}`}</span></span></div>
  </div></div>
  ${statTiles([
    [titles[d]?.length || 0, WDC], [tot(2), 'wins'], [(F.TOT[d] || [0])[0], 'poles'], [tot(3), 'podiums'],
    [driverStarts(d), 'starts'], [ys.length, 'seasons', `${ys[0]}–${ys.at(-1)}`],
    [(F.TOT[d] || [0, 0])[1], 'fastest laps'], [Math.round(tot(4)), 'points'],
  ], 'kv kv8')}
  ${titles[d] ? `<div class="wdc-band"><span class="wdc-l">${WDC}</span>${yearChips(titles[d].slice().sort((a, b) => a - b), ' gold')}</div>` : ''}

  <p><button class="cmpb" data-cmp="${d}">${icon('compare')} Compare with another driver</button></p>
  ${f ? `<h3>Fatal accident</h3><p>${f.what ? `${esc(f.what)}<br>` : ''}<span class="note">${esc(fmtDate(f.date))} · ${[f.event, f.circuit, f.car, f.session].filter(Boolean).map(esc).join(' · ')}</span>${f.summary ? `<br>${esc(f.summary)} ${historyLinks(f)}` : ''}</p>` : ''}
  <h3>Team moves</h3><p class="chips">${chipSequence(stints.map(s => `<span class="chipn">${mark(s.cid, s.l)}<b class="hv" data-l="${esc(s.l.k)}" data-y="${s.y1}">${esc(cn(s.cid))}</b><span>${s.y0 === s.y1 ? s.y0 : s.y0 + '–' + s.y1}</span></span>`))}</p>
  <h3>Car numbers</h3><p class="chips">${chipSequence(nums.map((n, i) => `<span class="chipn${i === nums.length - 1 ? ' latest' : ''}"><b class="hv" data-tn="${esc(n.n)}">${esc(n.n)}</b><span>${n.a === n.b ? n.a : n.a + '–' + n.b}</span>${i === nums.length - 1 ? '<em>latest</em>' : ''}</span>`)) || '—'}</p>
  ${rel.length ? `<h3>Family in F1</h3>${pRows((F.family[d] || []).map(([o, t]) => (() => { const c = careerStats(o); return pRow({media: av(o), title: dLink(o), sub: `${esc(famLabel(t))} · <span class="m">${c.first === c.last ? c.first : c.first + '–' + c.last}</span>`, side: c.titles ? `<span class="pr-s">${c.titles}× ${WDC}</span>` : c.wins ? `<span><b>${c.wins}</b> win${c.wins > 1 ? 's' : ''}</span>` : `<span><b>${c.starts}</b> start${c.starts === 1 ? '' : 's'}</span>`}); })()).join(''), 'nolead')}` : ''}
  <h3>Season by season</h3>${pRows(a.slice().reverse().map(p => { const cell = p.l.c[p.y], seg = cell.s.find(s => s[0] === p.r[8]) || cell.s[0], eng = seg[1][0], ps = P[d] && P[d][p.y];
    const seat = cell.seats.find(s => s.some(([x]) => x === d)), swap = seat && seat.length > 1 ? seat.filter(([x]) => x !== d).map(([x]) => D[x][1]).join(', ') : '';
    const part = cell.rounds[d] ? `Rounds ${cell.rounds[d]}${swap ? ' · shared the seat with ' + swap : ''}` : '';
    const champ = Y[p.y].wdc === d, pos = ps ? standingLabel(ps[0]) : '';
    return pRow({cls: champ ? 'ch' : '', lead: `<button type="button" class="ychip" data-goseason="${p.y}" data-tip="${esc(`Open the ${p.y} season${part ? ' · ' + part : ''}`)}">${p.y}</button>`,
      media: `<span class="av tm">${mark(p.r[8], p.l, '')}</span>`,
      title: `<span class="lk" tabindex="0" role="link" data-l="${esc(p.l.k)}" data-y="${p.y}">${esc(cn(p.r[8]))}</span>${eng && en(eng[0]) !== cn(p.r[8]) ? ` <span class="m">· <span class="hv" data-te="${esc(eng[0])}">${esc(en(eng[0]))}</span></span>` : ''}`,
      sub: [p.r[6] != null ? `car <span class="hv" data-tn="${esc(p.r[6])}">${esc(p.r[6])}</span>` : '', `${p.r[1]} start${p.r[1] === 1 ? '' : 's'}`, p.r[2] ? `${p.r[2]} win${p.r[2] > 1 ? 's' : ''}` : '', p.r[3] ? `${p.r[3]} podium${p.r[3] > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · '),
      side: `<span><b>${p.r[4]}</b> pts</span>${pos ? `<span class="pr-s">${champ ? WDC : pos}</span>` : ''}`}); }).join(''), 'yr')}<p class="note">Click a year to open that season; hover it for the rounds driven.</p>
  <p class="note">Data: F1DB. Points include sprints and are counted per team. Pos = final championship position.${dd[11] ? ` Portrait: formula1.com (${dd[11]}).` : ''}${dd[12] ? ` Photo · <a href="${esc(dd[12][1])}" target="_blank" rel="noopener noreferrer">${esc(dd[12][0])}</a>.` : typeof dd[9] === 'string' ? ` Photo · <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(dd[9].replace(/^File:/i, ''))}" target="_blank" rel="noopener">Wikimedia Commons</a>.` : ''}</p>`};
}

const driverStarts = d => (F.RR[d]?.length ?? 0) / 4;
function careerStats(d) {
  const a = app[d], tot = F.TOT[d] || [0, 0, 0, 0, 0, 0], ys = dyears(d);
  const sum = k => a.reduce((s, p) => s + p.r[k], 0), starts = driverStarts(d);
  const best = Math.min(...Object.values(P[d] || {}).map(v => parseInt(v[0]) || 999));
  return {titles: (titles[d] || []).length, seasons: ys.length, first: ys[0], last: ys.at(-1), starts, wins: sum(2), podiums: sum(3),
    poles: tot[0], fl: tot[1], slams: tot[2], pts: Math.round(sum(4)), best: best === 999 ? null : best,
    teams: new Set(a.map(p => p.r[8])).size, winp: starts ? sum(2) / starts * 100 : 0, podp: starts ? sum(3) / starts * 100 : 0, ...raceStats(d)};
}
let RDATE = null;  // year * 100 + round to race date
const ageAt = (born, date) => { if (!born || !date) return null; const b = new Date(born), t = new Date(date); let n = t.getFullYear() - b.getFullYear(); if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) n--; return n; };
function raceStats(d) {
  if (!RDATE) { RDATE = {}; for (const y of years) for (const r of Y[y].races || []) RDATE[y * 100 + r[0]] = r[3]; }
  const rr = F.RR[d] || [], tot = F.TOT[d] || [], born = D[d][4]; let n = 0, fin = 0, fsum = 0, q = 0, qsum = 0, front = 0, win1 = null;
  for (let i = 0; i < rr.length; i += 4) { n++; if (rr[i + 3]) { fin++; fsum += rr[i + 1]; } if (rr[i + 2]) { q++; qsum += rr[i + 2]; if (rr[i + 2] <= 2) front++; } if (rr[i + 1] === 1 && rr[i + 3] && win1 == null) win1 = rr[i]; }
  const t1 = (titles[d] || []).slice().sort((x, y) => x - y)[0], tdate = t1 && (Y[t1].races || []).at(-1);
  return {finp: n ? fin / n * 100 : null, avgF: fin ? fsum / fin : null, avgQ: q ? qsum / q : null, front, frontp: n ? front / n * 100 : 0, flp: n ? (tot[1] || 0) / n * 100 : 0, polep: n ? (tot[0] || 0) / n * 100 : 0, ppr: n ? sum4(d) / n : 0,
    dotd: dyears(d).at(-1) >= 2016 ? tot[3] || 0 : null, ageDeb: rr.length ? ageAt(born, RDATE[rr[0]]) : null, ageWin: win1 ? ageAt(born, RDATE[win1]) : null, ageTitle: tdate ? ageAt(born, tdate[3]) : null};
}
const sum4 = d => app[d].reduce((s, p) => s + p.r[4], 0);
function h2h(a, b) {
  const ra = F.RR[a] || [], rb = F.RR[b] || [], mb = {};
  for (let i = 0; i < rb.length; i += 4) mb[rb[i]] = [rb[i + 1], rb[i + 2], rb[i + 3]];
  let n = 0, fa = 0, fb = 0, qa = 0, qb = 0; const yr = {};  // race key = year * 100 + round
  for (let i = 0; i < ra.length; i += 4) { const o = mb[ra[i]]; if (!o) continue; n++;
    const finishOrder = o[2] - ra[i + 3] || ra[i + 1] - o[0];
    if (finishOrder) {
      const t = yr[Math.floor(ra[i] / 100)] ||= [0, 0];
      if (finishOrder < 0) { fa++; t[0]++; } else { fb++; t[1]++; }
    }
    const qaHere = ra[i + 2], qbHere = o[1];
    if (qaHere && qbHere && qaHere !== qbHere) { if (qaHere < qbHere) qa++; else qb++; } }
  return {n, fa, fb, qa, qb, yr};
}
function comparePanel() {
  const ds = st.sel, S = ds.map(careerStats); const pct = v => v.toFixed(1) + '%';
  const rows = [['World titles', 'titles', 1], ['Seasons', 'seasons', 1], ['Starts', 'starts', 1], ['Win rate', 'winp', 1, pct, ['wins', 'wins']],
    ['Podium rate', 'podp', 1, pct, ['podiums', 'podiums']], ['Pole rate', 'polep', 1, pct, ['poles', 'poles']], ['Front-row rate', 'frontp', 1, pct, ['front', 'front rows']], ['Fastest-lap rate', 'flp', 1, pct, ['fl', 'fastest laps']],
    ['Grand slams', 'slams', 1], ['Points', 'pts', 1], ['Points per start', 'ppr', 1, v => v.toFixed(2)], ['Finish rate', 'finp', 1, v => v == null ? '—' : pct(v)],
    ['Average qualifying', 'avgQ', -1, v => v == null ? '—' : v.toFixed(1)], ['Average finish', 'avgF', -1, v => v == null ? '—' : v.toFixed(1)], ['Driver of the Day', 'dotd', 1, v => v ?? '—'],
    ['Age at debut', 'ageDeb', 0, v => v ?? '—'], ['Age at first win', 'ageWin', -1, v => v ?? '—'], ['Age at first title', 'ageTitle', -1, v => v ?? '—'], ['Best championship', 'best', -1, v => v == null ? '—' : ord(v)], ['Teams', 'teams', 0], ['Career', 'first', 0, (v, x) => `${x.first}–${x.last}`]];
  const head = ds.map((d, i) => { const lp = app[d].at(-1);
    return `<th scope="col"><div class="hd2" style="--c:${SELC[i]}">${face(d, {lazy: false})}<span class="lk" tabindex="0" role="link" data-d="${d}">${esc(D[d][0])}</span><span class="cmpt"><span class="cmpt-marks">${flag(D[d][2])} ${mark(lp.r[8], lp.l)}</span><span>${esc(cn(lp.r[8]))}</span><span class="m">${lp.y}</span></span><button class="rmb" data-rm="${d}" aria-label="Remove ${esc(D[d][0])}">${icon('close')} remove</button></div></th>`; }).join('');
  const body = rows.map(([lab, k, dir, fmt, cnt]) => { const vals = S.map(x => x[k]);
    const ok = vals.filter(v => v != null), bestV = dir > 0 ? Math.max(...ok) : dir < 0 ? Math.min(...ok) : null;
    const bars = dir > 0 && ok.length && Math.max(...ok) > 0;  // a bar under each number, scaled to the row's best
    return `<tr><th scope="row">${lab}</th>${S.map((x, i) => { const best = dir && vals[i] === bestV && ok.length > 1 && new Set(ok).size > 1;
      return `<td class="${best ? 'best' : ''}"><span class="v">${fmt ? fmt(vals[i], x) : vals[i]}</span>${bars ? `<i class="cb" style="--w:${(vals[i] || 0) / Math.max(...ok) * 100}%;--c:${SELC[i]}"></i>` : ''}${cnt ? `<small class="cnt">${x[cnt[0]]} ${cnt[1]}</small>` : ''}</td>`; }).join('')}</tr>`; }).join('');
  let duels = '';
  for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
    const a = ds[i], b = ds[j], h = h2h(a, b); if (!h.n) { duels += `<p class="note">${esc(D[a][1])} and ${esc(D[b][1])} never raced in the same Grand Prix.</p>`; continue; }
    const pc = (x, y) => Math.round(x / (x + y) * 100);
    const bar = (x, y, ci, cj) => `<div class="bar"><span style="width:${x / (x + y || 1) * 100}%;background:${SELC[ci]}"></span><span style="width:${y / (x + y || 1) * 100}%;background:${SELC[cj]}"></span><i class="mid"></i></div>`;
    const yrs = Object.keys(h.yr).map(Number).sort((p, q) => p - q);
    const seasons = yrs.length > 1 ? `<figure class="h2-chart"><div class="h2y">${yrs.map(yy => {
      const [x, z] = h.yr[yy], total = x + z || 1;
      const year = yrs.length > 14 && yy % 5 ? '' : "'" + String(yy).slice(2);
      return `<div data-tip="${yy}: ${esc(D[a][1])} ahead ${x}, ${esc(D[b][1])} ahead ${z}">
        <div class="stack"><span style="height:${x / total * 100}%;background:${SELC[i]}"></span><span style="height:${z / total * 100}%;background:${SELC[j]}"></span></div>
        ${year ? `<small>${year}</small>` : ''}
      </div>`;
    }).join('')}</div><figcaption class="note">Finished ahead by season · ${esc(D[a][1])} above · ${esc(D[b][1])} below</figcaption></figure>` : '';
    const result = (label, x, y, empty) => `<span>${label}</span>${x + y
      ? `<b>${x} : ${y} <span class="m">(${pc(x, y)}% : ${100 - pc(x, y)}%)</span></b>${bar(x, y, i, j)}`
      : `<span class="note h2-empty">${empty}</span>`}`;
    duels += `<p class="h2h-t"><b>${esc(D[a][1])} vs ${esc(D[b][1])}</b> <span class="note">· ${h.n} races both started</span></p>
    <div class="h2h">${result('Finished ahead', h.fa, h.fb, 'No finish-order difference')}${result('Qualified ahead', h.qa, h.qb, 'No comparable qualifying positions')}</div>${seasons}`;
  }
  // championship position by season
  const x0 = Math.min(...S.map(x => x.first)), x1 = Math.max(...S.map(x => x.last)), W = 760, H = 220, ml = 30, mb = 22, mt = 8;
  const maxP = Math.min(25, Math.max(5, ...ds.flatMap(d => Object.values(P[d] || {}).map(v => parseInt(v[0]) || 0))));
  const X = y => ml + (x1 === x0 ? (W - ml - 10) / 2 : (y - x0) / (x1 - x0) * (W - ml - 10)), Yp = p => mt + (Math.min(p, maxP) - 1) / (maxP - 1) * (H - mt - mb);
  let ch = '';
  for (let p = 1; p <= maxP; p += maxP > 12 ? 5 : 2) ch += `<path d="M${ml} ${Yp(p)}H${W - 10}" stroke="var(--line)"/><text x="${ml - 6}" y="${Yp(p) + 4}" text-anchor="end" font-size="11" fill="var(--mut)">P${p}</text>`;
  const step = x1 - x0 > 30 ? 10 : x1 - x0 > 12 ? 5 : x1 - x0 > 5 ? 2 : 1;
  for (let y = Math.ceil(x0 / step) * step; y <= x1; y += step) ch += `<text x="${X(y)}" y="${H - 4}" text-anchor="middle" font-size="11" fill="var(--mut)">${y}</text>`;
  ds.forEach((d, i) => { const pts = Object.entries(P[d] || {}).map(([y, v]) => [+y, parseInt(v[0])]).filter(v => v[1]).sort((a, b) => a[0] - b[0]);
    let path = ''; pts.forEach(([y, p], k) => { path += (k && y - pts[k - 1][0] === 1 ? 'L' : 'M') + X(y) + ' ' + Yp(p); });
    ch += `<path d="${path}" fill="none" stroke="${SELC[i]}" stroke-width="2.5"${SELD[i] ? ' stroke-dasharray="7 4"' : ''}/>` + pts.map(([y, p]) => `<circle cx="${X(y)}" cy="${Yp(p)}" r="${p === 1 ? 5.5 : 3.5}" fill="${p === 1 ? 'var(--gold)' : SELC[i]}" stroke="${SELC[i]}" stroke-width="${p === 1 ? 2 : 0}" data-tip="${esc(D[d][1])} ${y}: P${p}"/>`).join(''); });
  return {title: 'Compare drivers', body: `<p class="cmpbar">${ds.length < 4 ? `<button class="cmpb" data-cmp="add">+ Add a driver</button>` : ''}<span class="note">Up to 4 drivers. The leader of each row is marked; bars show each value against the best.</span></p>
  <div class="scroll" tabindex="0" role="region" aria-label="Driver comparison table"><table class="cmp" style="--drivers:${ds.length}"><thead><tr><th scope="col"></th>${head}</tr></thead><tbody>${body}</tbody></table></div>
  <h3>Championship position by season</h3><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Championship positions">${ch}</svg>
  <h3>Head to head (every Grand Prix both started)</h3>${duels}
  <p class="note">Data: F1DB. Poles, fastest laps and grand slams are F1DB career totals; Head to head counts each common start once. Finishing order includes retirements. Qualifying uses recorded positions for both drivers. Ties count for neither driver.</p>`};
}

// the years something happened as a strip over a span, instead of a long list of years: a filled cell opens that season
function yearStrip(ys, y0, y1) {
  const on = new Set(ys), cells = []; for (let y = y0; y <= y1; y++) cells.push(on.has(y) ? `<i class="on" data-goseason="${y}" data-tip="${y}"></i>` : `<i data-tip="${y}: elsewhere or not held"></i>`);
  return `<div class="ystrip"><div class="ystrip-c">${cells.join('')}</div><div class="ystrip-a"><span>${y0}</span><b>${ys.length} race${ys.length === 1 ? '' : 's'}</b><span>${y1 === Y1 ? 'now' : y1}</span></div></div>`;
}
// panel building blocks: year chips that jump to the season, supplier tracks across a team's years, people rows
const yearChips = (ys, cls = '') => `<div class="ychips">${ys.map(y => `<button type="button" class="ychip${cls}" data-goseason="${y}" data-tip="Open the ${y} season">${y}</button>`).join('')}</div>`;
function supplyTrack(rows, y0, y1) {
  const n = y1 - y0 + 1, pos = y => (y - y0) / n * 100;
  // every tick for a wide panel; the ones a narrow screen drops carry .wd and CSS hides them, so a resize needs no redraw
  const step = n > 40 ? 10 : 5, ticks = [];
  for (let t = Math.ceil((y0 + 1) / step) * step; t < y1; t += step) if (pos(t) > 12 && pos(t) < 86) ticks.push([t, t % (step * 2) || pos(t) <= 22 || pos(t) >= 80 ? ' wd' : '']);
  const grid = ticks.map(([t, w]) => `<b class="${w}" style="left:${pos(t)}%"></b>`).join('');
  return `<div class="trk"><div class="trk-axis"><span>${y0}</span>${ticks.map(([t, w]) => `<span class="tk${w}" style="left:${pos(t)}%">${t}</span>`).join('')}<span>${y1 === Y1 ? 'now' : y1}</span></div>${rows.map(({name, label, color, fl, ys, mark}) => {
    const runs = []; for (const y of ys) { const r = runs.at(-1); if (r && r[1] === y - 1) r[1] = y; else runs.push([y, y]); }
    return `<div class="trk-r"><span class="trk-n">${mark || `<span class="dot" style="background:${color}"></span>`}<span class="trk-nm">${label || `${esc(name)} ${flag(fl)}`}</span></span><span class="trk-bar">${grid}${runs.map(([a, b]) =>
      `<i style="left:${pos(a)}%;width:${pos(b + 1) - pos(a)}%;background:${color}"></i>`).join('')}</span><span class="trk-y">${yearsShort(ys)}</span></div>`; }).join('')}</div>`;
}
// team principals and technical directors: [role, name, from, to, driver index | photo slug | '', wiki title]
const staffOf = (k, role, y) => (F.staff?.[k] || []).filter(r => r[0] === role && (y == null || (r[2] <= y && y <= r[3])));
const staffFace = r => typeof r[4] === 'number' ? face(r[4], {cls: 'trk-av', empty: 'trk-av ph'}) : r[4] ? `<img class="trk-av" src="assets/images/staff/${r[4]}.jpg" alt="" loading="lazy">` : `<span class="trk-av ph">${esc(r[1].split(/\s+/).map(w => w[0]).filter(ch => /\p{Lu}/u.test(ch)).slice(0, 2).join(''))}</span>`;
const staffName = r => typeof r[4] === 'number' ? dLink(r[4]) : r[5] ? `<a href="https://en.wikipedia.org/wiki/${encodeURIComponent(r[5].replace(/ /g, '_'))}" target="_blank" rel="noopener noreferrer">${esc(r[1])}</a>` : esc(r[1]);
function staffTrack(l, role) {
  const rows = staffOf(l.k, role).map(r => ({label: staffName(r), mark: staffFace(r), color: l.main, ys: Object.keys(l.c).map(Number).filter(y => y >= r[2] && y <= r[3]).sort((a, b) => a - b)})).filter(r => r.ys.length);
  return rows.length ? `<h3>${role ? 'Technical directors' : 'Team principals'}</h3>${supplyTrack(rows, l.y0, l.y1)}` : '';
}
const personRow = (d, side) => `<div class="prow">${face(d, {empty: 'prow-ph'})}<span class="prow-n">${dLink(d)}</span>${side}</div>`;
function teamPanel(k, y) {
  const l = LK[k]; if (!l) return {title: '', body: ''};
  const archive = F.teamArchive?.[k];
  const ids = []; for (const yy of Object.keys(l.c).map(Number).sort((a, b) => a - b)) for (const s of l.c[yy].s) { const p = ids.at(-1); if (p && p.cid === s[0]) p.y1 = yy; else ids.push({cid: s[0], y0: yy, y1: yy}); }
  const engY = {}; for (const [yy, cell] of Object.entries(l.c)) for (const s of cell.s) for (const [e] of s[1]) (engY[e] ||= []).push(+yy);
  const ds = {}; for (const cell of Object.values(l.c)) for (const r of cell.d) { const o = ds[r[0]] ||= [0, 0, 0]; o[0] += r[1]; o[1] += r[2]; o[2] += r[3]; }
  const top = Object.entries(ds).sort((a, b) => b[1][0] - a[1][0]).slice(0, 15);
  let yhtml = '';
  if (y && l.c[y]) {
    const cell = l.c[y];
    const swaps = cell.seats.some(seat => seat.length > 1);
    const names = cell.s.map(([cid, es]) => `<span class="sea-name">${mark(cid, l)}<b>${esc(C[cid] ? C[cid][2] : cid)}</b> ${flag(cfl(cid))}${es.length ? `<span class="tag">${es.map(e => `${esc(en(e[0]))} ${flag(E[e[0]] && E[e[0]][1])}`).join(' / ')}<span class="tag-n">engine</span></span>` : ''}</span>`).join(stepArrow);
    yhtml = `<h3>${y} season</h3><div class="sea-h">${names}</div>${cell.w ? `<span class="badge gold" data-tip="World Constructors’ Champion">${WCC}</span>` : ''}
    <div class="lineup">${cell.seats.map(seat => seat.map(([d], j) => { const r = cell.row[d], ps = P[d] && P[d][y], pos = ps ? standingLabel(ps[0]) : '';
      const sub = [r[6] != null ? `car ${esc(r[6])}` : '', swaps && cell.rounds[d] ? `rounds ${esc(cell.rounds[d])}` : ''].filter(Boolean).join(' · ');
      return `<div class="lu${j ? ' swap' : ''}">${j ? stepArrow : ''}${face(d, {empty: 'lu-ph', c: tcol(l, r[8])})}<span class="lu-n"><span>${dLink(d)}</span>${sub ? `<span class="note">${sub}</span>` : ''}</span><span class="lu-s"><span><b>${r[4]}</b> pts</span><span class="note">${[pos, r[2] ? `${r[2]} win${r[2] > 1 ? 's' : ''}` : '', `${r[1]} start${r[1] === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}</span></span></div>`; }).join('')).join('')}</div>
    ${[[0, 'Team principal'], [1, 'Technical director']].map(([role, t]) => { const ps = staffOf(k, role, y); return ps.length ? `<div class="sea-staff"><span class="note">${t}${ps.length > 1 ? 's' : ''}</span><span class="sea-staff-n">${ps.map(r => `<span class="sea-p">${staffFace(r)}${staffName(r)}</span>`).join('')}</span></div>` : ''; }).join('')}
    ${swaps ? '<p class="note">Indented drivers took over the same car later in the season (F1DB entry lists).</p>' : ''}`;
  }
  return {title: esc(C[l.last]?.[2] || l.t), body: `<div class="who">${icoHTML(l, l.last, true)}<div>${nickHTML([...new Set(nameHist(l).map(x => x.cid))].flatMap(c => NK.c[c] || []).filter((x, i, a) => a.findIndex(y => y[0].toLowerCase() === x[0].toLowerCase()) === i))}<div class="note">${yearSpan(l.y0, l.y1, l.y1 === Y1)} · ${l.n} car start${l.n === 1 ? '' : 's'} · ${l.wins} win${l.wins === 1 ? '' : 's'}</div><div class="note">Licence ${flag(cfl(l.last))} <b>${esc(cname(cfl(l.last)))}</b> (anthem)${baseOf(l.last, l.y1, l.y1) ? ` · base <b>${esc(baseOf(l.last, l.y1, l.y1))}</b>` : ''}</div></div></div>
  ${statTiles([[l.wcc.length, `${WCC} titles`], [l.wdc.length, `${WDC} titles`], [Object.keys(ds).length, 'drivers']])}
  ${yhtml}
  ${archive ? `<h3>From the archive</h3><figure class="archive-photo"><img src="assets/images/team-archive/${esc(archive.image)}" alt="${esc(archive.caption)}" width="${archive.width}" height="${archive.height}" loading="lazy"><figcaption>${esc(archive.caption)}<br><span class="note">${esc(archive.author)} · <a href="${esc(archive.page)}" target="_blank" rel="noopener noreferrer">Original photo</a> · <a href="${esc(archive.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(archive.license)}</a></span></figcaption></figure>` : ''}
  <h3>Names, licence and base</h3><ol class="tl tl2">${ids.map((x, i) => { const f = cfl(x.cid), chg = i && cfl(ids[i - 1].cid) !== f, base = baseOf(x.cid, x.y0, x.y1);
    return `<li${i === ids.length - 1 ? ' class="cur"' : ''} style="--c:${tcol(l, x.cid)}"><span class="tl-y">${yearSpan(x.y0, x.y1, x.y1 === Y1)}</span><span class="tl-d"></span><span class="tl-m">${mark(x.cid)}</span><span class="tl-n"><b>${esc(C[x.cid]?.[2] || cn(x.cid))}</b><span class="note">${flag(f)} ${esc(cname(f))} licence${chg ? ` (was ${esc(cname(cfl(ids[i - 1].cid)))})` : ''}${base ? ` · ${esc(base)}` : ''}</span></span></li>`; }).join('')}</ol>
  <p class="note">Licence: the country a team is entered under, whose anthem plays when it wins (F1DB). Base: where the factory is (Wikipedia). Red Bull, for example, races under an Austrian licence from Milton Keynes.</p>
  ${(() => { const tyY = {}; for (const [yy, cell] of Object.entries(l.c)) for (const s of cell.s) for (const [t] of s[2] || []) (tyY[t] ||= []).push(+yy);
    const tyres = Object.entries(tyY).sort((a, b) => a[1][0] - b[1][0]).map(([t, ys]) => ({name: tyn(t), color: tyc(t), mark: T[t] && T[t][3] ? tyLogo(t) : '', fl: T[t] && T[t][1], ys: [...new Set(ys)].sort((a, b) => a - b)}));
    return tyres.length ? `<h3>Tyres</h3>${supplyTrack(tyres, l.y0, l.y1)}` : ''; })()}
  <h3>Engines</h3>${supplyTrack(Object.entries(engY).sort((a, b) => a[1][0] - b[1][0]).map(([e, ys]) => ({name: en(e), color: ecol(e), mark: engLogo(e), fl: E[e] && E[e][1], ys: [...new Set(ys)].sort((a, b) => a - b)})), l.y0, l.y1)}
  ${staffTrack(l, 0)}${staffTrack(l, 1)}${F.staff?.[k] ? '<p class="note">Team principals and technical directors (or chief designers, in the years before the title existed) from Wikipedia and team announcements. Early years are approximate.</p>' : ''}
  ${l.wcc.length ? `<h3>${WCC} titles <span class="h3n">${l.wcc.length}</span></h3>${yearChips(l.wcc.slice().sort((a, b) => a - b), ' gold')}` : ''}
  ${l.wdc.length ? `<h3>${WDC} titles with this team <span class="h3n">${l.wdc.length}</span></h3><div class="plist">${(() => { const by = new Map(); for (const yy of l.wdc.slice().sort((a, b) => a - b)) { const d = Y[yy].wdc; by.has(d) ? by.get(d).push(yy) : by.set(d, [yy]); }
    return [...by].map(([d, ys]) => personRow(d, yearChips(ys, ' gold'))).join(''); })()}</div>` : ''}
  <h3>Most starts</h3><div class="rank"><div class="rank-h"><span></span><span>Starts</span><span>Wins</span><span>Podiums</span></div>${top.map(([d, v], i) => {
    return `<div class="rank-r"><span class="rank-i">${i + 1}</span>${face(d, {empty: 'rank-ph'})}<span class="rank-n"><span>${dLink(d)}</span><i style="width:${v[0] / top[0][1][0] * 100}%;background:${l.main}"></i></span><b>${v[0]}</b><span>${v[1]}</span><span>${v[2]}</span></div>`; }).join('')}</div>
  <p class="note">Lineage from the F1DB constructors chronology. Icon colour = the team's current (or last) livery.</p>`};
}

function yearPanel(y) {
  const v = Y[y], s = (stand[y] || []).slice(0, 10), ev = evBy[y] || {k: [], c: []};
  return {title: `<span class="display-num">${y}</span> season`, body: `<p><button data-goseason="${y}">Open the full ${y} season card</button></p><div class="note">${v.done < v.total ? `in progress: ${v.done} of ${v.total} rounds run` : `${v.total} rounds`}</div>
  <h3>${WDC} standings${v.done < v.total && v.wdc != null ? ' (title already decided)' : ''}</h3>${pRows(s.map(([d, p, pts]) => { const m = mainIn(d, y); return pRow({cls: v.wdc === d ? 'ch' : '', lead: posB(p), media: av(d, m ? tcol(m.l, m.r[8]) : ''), title: dLink(d), sub: m ? tLink(m.r[8], y, m.l) : '', side: `<span><b>${pts}</b> pts</span>`}); }).join(''))}
  ${v.cs ? `<h3>${WCC} standings${v.done < v.total && v.wcc ? ' (title already decided)' : ''}</h3>${pRows(v.cs.map(([c, e, p, pts]) => { const lin = linOf(c, y); return pRow({cls: v.wcc === c ? 'ch' : '', lead: posB(p), media: tMedia(c, y, lin), title: `${tName(c, y, lin)} ${flag(cfl(c))}`, sub: `<span class="hv" data-te="${esc(e)}">${esc(en(e))}</span> ${flag(E[e] && E[e][1])} engine`, side: `<span><b>${pts}</b> pts</span>`}); }).join(''))}` : '<p class="note">The Constructors’ Championship started in 1958.</p>'}
  ${v.races ? `<h3>Races</h3>${pRows(v.races.map(([rd, gpn, ca, date, circ, ws, wc, pl, fl, ran, gid]) => pRow({cls: ran ? 'pr-race-result' : 'pr-race-result nr', lead: rd,
    media: ran && ws[0] != null ? av(ws[0]) : '<span class="av"></span>',
    title: `<span data-tip="${esc(circ)} · ${esc(date)}">${flag(ca)} ${gpLink(gid, gpn)}</span>`,
    sub: ran ? `${ws.map(w => dLink(w, false)).join(' / ')}${wc.length ? ' · ' + wc.map(c => tLink(c, y)).join(' / ') : ''}` : `${esc(date)} · not run yet`,
    side: ran ? `${pl != null ? `<span class="pr-s">pole ${dCode(pl)}</span>` : ''}${flHTML(fl)}` : ''})).join(''))}<p class="note">Hover a Grand Prix for circuit and date. Data: F1DB.</p>` : ''}
  ${eraOf(y) ? `<h3>Era</h3><div class="callout"><b>${esc(eraOf(y).t)}</b> <span class="note">${eraSpan(eraOf(y))}</span><p>${esc(eraOf(y).s)} <a href="${esc(eraOf(y).u)}" target="_blank" rel="noopener">Wikipedia</a></p></div>` : ''}
  ${ptsOf(y) ? `<h3 id="ys-pts">Points system</h3><p><b>${esc(ptsOf(y).pts)}</b>${ptsOf(y).fl ? ` · +${esc(ptsOf(y).fl)} for fastest lap` : ''} <span class="note">(${esc(ptsOf(y).seasons)}; positions 1st, 2nd, …)</span> <a href="${esc(ptsOf(y).u)}" target="_blank" rel="noopener">Wikipedia</a></p>` : ''}
  ${v.tyres ? `<h3>Tyres${war(y) ? ' (tyre war)' : ''}</h3><div class="tags">${v.tyres.map(([k, n]) => `<span class="tag">${tyLogo(k)}${esc(tyn(k))} ${flag(T[k] && T[k][1])}<span class="tag-n">${n} team${n > 1 ? 's' : ''}</span></span>`).join('')}</div>` : ''}
  <h3>Engines on the grid</h3><div class="tags">${(v.specs || []).map(([sp, n]) => `<span class="tag">${esc(sp)}<span class="tag-n">${n} entr${n > 1 ? 'ies' : 'y'}</span></span>`).join('')}</div><p class="note">Engine specifications by number of entries (F1DB).</p>
  ${seasonStories(y)}
  ${ev.k.length ? `<h3 id="ys-fatal">Fatal accidents</h3>${ev.k.map(f => `<p>${icon('cross')} <b>${f.d != null ? `<span class="lk" tabindex="0" role="link" data-d="${f.d}">${esc(f.name)}</span>` : esc(f.name)}</b>: ${esc(f.date)}, ${esc(f.event)}, ${esc(f.circuit)}${fatalDetails(f)}</p>`).join('')}` : ''}
  ${ev.c.length ? `<h3 id="ys-contro">Controversies</h3>${ev.c.map(e => `<p><b>${esc(evT(e))}</b><br>${esc(e.s)} ${historyLinks(e)}</p>`).join('')}` : ''}`};
}
$('pc').addEventListener('click', e => {
  const gs = e.target.closest('[data-goseason]'); if (gs) { setView('seasons'); goSeason(+gs.dataset.goseason); return; }
  const cb = e.target.closest('[data-cmp]');
  if (cb) {
    cmpMode = true;
    if (!['teams', 'drivers'].includes(st.view)) setView('teams');
    if (isPhone()) collapseSelectionPanel();
    else cb.outerHTML = `<p class="cmphint">Now pick the ${st.sel.length > 1 ? 'next' : 'second'} driver: click one on the map or type a name in the search box.</p>`;
    $('q').focus();
    return;
  }
  const rm = e.target.closest('[data-rm]');
  if (rm) { removeSelectedDriver(+rm.dataset.rm); return; }
  const t = e.target.closest('[data-d],[data-l]'); if (!t) return;
  if (t.dataset.d != null) select(+t.dataset.d, e.shiftKey); else pickTeam(t.dataset.l, +t.dataset.y);
});

/* ---------- selection & interaction ---------- */
let cmpMode = false;
function showSelectionPanel() {
  if (st.sel.length >= 2) open(comparePanel, true);
  else if (st.sel.length) open(driverPanel(st.sel[0]));
  else if (selPanel) $('panel').classList.remove('open');
  selPanel = st.sel.length > 0;
  $('pmin').classList.toggle('hide', !selPanel);
}
function driverRowFill(d) {
  const index = st.sel.indexOf(d);
  return index < 0 ? 'transparent' : SELC[index] + '33';
}
function updateSelection(previous) {
  hideTip();
  if (st.view === 'drivers') {
    const list = $('dv');
    for (const d of new Set([...previous, ...st.sel])) {
      const background = list.querySelector(`.drow[data-d="${d}"] > rect`);
      const fill = driverRowFill(d);
      if (background && background.getAttribute('fill') !== fill) background.setAttribute('fill', fill);
    }
  } else if (st.view === 'teams') {
    // Hidden seats or changed seat positions need a new map layout.
    if (!mapScene || mapScene.changedSeats || st.sel.some(d => mapScene.hidden.has(d))) return false;
    setHov(null);
    updateMapSelection();
  }
  return true;
}
function removeSelectedDriver(d) {
  const previous = st.sel;
  st.sel = previous.filter(x => x !== d);
  cmpMode = false;
  if (selPanel) showSelectionPanel();
  renderPick();
  if (!updateSelection(previous)) redraw();
  setHash();
}
function select(d, add, behavior = 'smooth') {
  const previous = st.sel;
  if (cmpMode && previous.length && !previous.includes(d)) add = true;
  cmpMode = false;
  if (add) st.sel = previous.includes(d) ? previous.filter(x => x !== d) : [...previous, d].slice(-4);
  else st.sel = previous.length === 1 && previous[0] === d ? [] : [d];
  renderPick();
  showSelectionPanel();
  setHash();

  const view = st.view, selection = st.sel;
  if (updateSelection(previous)) {
    if (selection.includes(d)) reveal(d, behavior);
    return;
  }
  const updateMap = () => {
    if (st.view !== view || st.sel !== selection) return;
    redraw();
    if (selection.includes(d)) reveal(d, behavior);
  };
  // Give the browser a frame to paint the panel before updating the map.
  if (behavior === 'auto') updateMap();
  else afterPaint(updateMap);
}
const VIEWS = ['teams', 'drivers', 'seasons', 'gp', 'events'];
const byRef = Object.create(null);
D.forEach((x, i) => { if (app[i]) byRef[x[8]] = i; });
function hashRef() {
  const raw = location.hash.slice(1);
  try { return decodeURIComponent(raw); } catch { return raw; }
}
function setHash() {
  const h = st.sel.length === 1 && ['teams', 'drivers'].includes(st.view) ? D[st.sel[0]][8] : st.view;
  if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h);
}
function route(h = hashRef()) {
  if (VIEWS.includes(h)) { if (h !== st.view) setView(h); return; }
  const driver = byRef[h];
  if (driver == null) return;
  if (!['teams', 'drivers'].includes(st.view)) setView('teams');
  if (st.sel.length === 1 && st.sel[0] === driver) return;
  cmpMode = false;
  select(driver, false, 'auto');
}
function renderPick() { updSel();
  $('pick').classList.toggle('hide', !st.sel.length); // keep a way to reopen a collapsed card in every view
  $('pick').innerHTML = st.sel.map((d, i) => `<span style="background:${SELC[i]};color:${txtOn(SELC[i])}" data-o="${d}" title="Open ${esc(D[d][0])}">${esc(D[d][1])} <button data-x="${d}" aria-label="Remove">${icon('close')}</button></span>`).join('') + (st.sel.length >= 2 ? `<button id="cmpbtn">Compare ${st.sel.length}</button>` : ''); }
$('pick').onclick = e => {
  if (e.target.id === 'cmpbtn') { showSelectionPanel(); return; }
  const b = e.target.closest('[data-x]');
  if (b) { removeSelectedDriver(+b.dataset.x); return; }
  const o = e.target.closest('[data-o]');
  if (o) {
    open(() => driverPanel(+o.dataset.o));
    selPanel = true;
    $('pmin').classList.remove('hide');
  }
};
function reveal(d, behavior) {
  if (st.view === 'teams') {
    const point = mapScene?.pos[d]?.at(-1);
    if (!point) return;
    const box = $('tv');
    // centre the driver in the part of the map the open panel leaves visible
    const panel = $('panel'), covered = panel.classList.contains('open') && !isPhone() ? panel.offsetWidth : 0, seen = Math.max(G + 80, box.clientWidth - covered);
    box.scrollTo({left: Math.max(0, point.x - (seen - G) / 2), top: Math.max(0, point.cy - 140), behavior});
    if (behavior === 'auto') {
      renderMapWindow();
      header();
    }
  } else if (st.view === 'drivers') {
    const el = document.querySelector(`#dv .drow[data-d="${d}"]`); if (el) $('dv').scrollTo({top: Math.max(0, el.getBBox().y - 140), behavior});
  }
}
const tip = $('tip');
// One hovercard system: heading (media, title, meta), optional badge and stat strip, label/value rows, quiet hint.
const tipHeading = (name, subtitle = '', image = '') =>
  `<div class="tt-h">${image}<div class="tt-hd"><div class="tt-n">${name}</div>${subtitle ? `<div class="tt-s">${subtitle}</div>` : ''}</div></div>`;
const tipRow = (label, value) => `<div class="tt-r"><span class="tt-l">${label}</span><span class="tt-v">${value}</span></div>`;
const tipTable = rows => rows ? `<div class="tt-t">${rows}</div>` : '';
const tipFooter = text => `<div class="tt-foot">${text}</div>`;
const statTiles = (items, className = 'kv') => `<div class="${className}">${items.map(([value, label, tip]) =>
  `<div${tip ? ` data-tip="${esc(tip)}"` : ''}><b>${value}</b><span>${label}</span></div>`
).join('')}</div>`;
const tipBadge = (text, kind = 'gold') => `<span class="tt-badge ${kind}">${text}</span>`;
const eraSpan = e => e.y1 === Y1 ? `${e.y0}–now` : yearSpan(e.y0, e.y1);  // the latest era is still running
const yearSpan = (a, b, open) => a === b ? `${a}` : `${a}–${open ? 'now' : b}`;
let tipMarkup = '', tipWidth = 0, tipHeight = 0, tipVisible = false;
function showTip(e, html) {
  if (lastPT === 'touch' && !tapping) return;
  if (!tipVisible || html !== tipMarkup) {
    if (html !== tipMarkup) tip.innerHTML = tipMarkup = html;
    tip.style.display = 'block';
    tipWidth = tip.offsetWidth;
    tipHeight = tip.offsetHeight;
    tipVisible = true;
  }
  const x = Math.max(8, Math.min(innerWidth - tipWidth - 8, e.clientX + 14));
  const y = Math.max(8, Math.min(innerHeight - tipHeight - 8, e.clientY + 14));
  tip.style.transform = `translate(${x}px, ${y}px)`;
}
function hideTip() {
  if (!tipVisible) return;
  tip.style.display = 'none';
  tipVisible = false;
}
new ResizeObserver(([entry]) => {
  if (!tipVisible) return;
  const size = entry.borderBoxSize[0];
  tipWidth = size.inlineSize;
  tipHeight = size.blockSize;
}).observe(tip);
addEventListener('resize', hideTip);
// standings: medal badges for the podium, a small emblem (or the livery dot) before team names
const posB = p => /^[123]$/.test(String(p)) ? `<span class="pb p${p}">${p}</span>` : esc(p);
const tipFace = d => `<span class="tt-nw">${face(d, {cls: 'tt-avatar', lazy: false})}${esc(last(D[d][0]))}</span>`;
const teamCell = (l, cid, y) => `${mark(cid, l)}<span class="hv" data-l="${esc(l.k)}" data-y="${y}">${esc(cn(cid))}</span>`;
function chipTip(d, y, k) {
  const l = LK[k], cell = l.c[y], r = cell.row[d], seg = cell.s.find(s => s[0] === r[8]) || cell.s[0], eng = seg[1][0] && seg[1][0][0];
  const seat = cell.seats.find(s => s.some(([x]) => x === d));
  const swap = seat && seat.length > 1 ? seat.map(([x]) => `${tipFace(x)} <span class="m">R${esc(cell.rounds[x] || '?')}</span>`).join(stepArrow) : '';
  const mates = cell.seats.filter(s => s !== seat).slice(0, 3).map(s => s.map(([x]) => tipFace(x)).join(stepArrow)).join(' ');
  const ps = P[d] && P[d][y];
  const badge = ps ? (Y[y].wdc === d ? tipBadge(WDC) : tipBadge(`${esc(standingLabel(ps[0]))} in the championship`, 'plain')) : '';
  const f = fatalBy[d + ':' + y];
  const meta = `<span class="tt-season">${y}</span><span class="m">season</span>${r[6] != null ? `<span class="tt-sep"></span><span class="m">car</span>${carNumber(r[6], tcol(l, r[8]))}` : ''}`;
  return `${tipHeading(esc(D[d][0]) + ' ' + flag(D[d][2]), meta, face(d, {cls: 'tt-ph', empty: '', lazy: false}))}${badge}
  ${statTiles([[r[1], 'starts'], [r[2], 'wins'], [r[3], 'podiums'], [r[4], 'points']], 'tt-k')}
  ${tipTable(`${tipRow('Team', teamNm(r[8], l))}${eng && en(eng) !== cn(r[8]) ? tipRow('Engine', `<span class="tt-nw">${engLogo(eng)}${esc(en(eng))} ${flag(E[eng] && E[eng][1])}</span>`) : ''}${war(y) && seg[2] && seg[2][0] ? tipRow('Tyres', `<span class="tt-nw">${tyLogo(seg[2][0][0])}${esc(tyn(seg[2][0][0]))}</span>`) : ''}${mates ? tipRow('Team-mates', mates) : ''}${swap ? tipRow('Seat swap', swap) : ''}${f ? tipRow(`${icon('cross')} Fatal`, `${esc(f.date)}, ${esc(f.event)}`) : ''}`)}`;
}
/* hover histories: team names, car numbers, engines */
function nameHist(l) {
  const seg = [];
  for (let y = l.y0; y <= l.y1; y++) { const c = l.c[y]; if (!c) continue; for (const [cid] of c.s) { const last = seg.at(-1); if (last && last.cid === cid) last.b = y; else seg.push({cid, a: y, b: y}); } }
  return seg;
}
// a team in one season, like a driver's season card: WCC badge or championship place, season numbers, engine, drivers
function teamSeasonTip(l, y) {
  const cell = y && l.c[y];
    const single = cell && cell.s.length === 1, cur = cell ? cell.s.at(-1)[0] : l.last;
    const engs = es => es.map(([id]) => `<span class="tt-nw">${engLogo(id)}${esc(en(id))}</span>`).join(' / ');
    const rows = cell ? (single ? (cell.s[0][1].length ? tipRow('Engine', engs(cell.s[0][1])) : '')
      : cell.s.map(([cid, es]) => tipRow(teamNm(cid, l), es.length ? engs(es) + ' <span class="m">engine</span>' : '')).join('')) +
      (cell.d.length ? tipRow(`Driver${cell.d.length === 1 ? '' : 's'}`, cell.seats.map(s => s.map(([x]) => tipFace(x)).join(stepArrow)).join(' ')) : '') : '';
    const subtitle = cell ? `<span class="tt-season">${y}</span> <span class="m">season</span>` : '';
    const name = esc(cell ? cn(cur) : l.t) + (cell ? ' ' + flag(cfl(cur)) : '');
  const v = Y[y], cs = cell && v && v.cs ? v.cs.find(x => cell.s.some(([cid]) => cid === x[0])) : null;
  const wins = cell && v && v.races ? v.races.filter(r => r[9] && r[6].some(c => cell.s.some(([cid]) => cid === c))).length : 0;
  const pos = cs ? standingLabel(cs[2]) : '';
  const badge = cell && cell.w ? tipBadge(WCC) : cs ? tipBadge(`${esc(pos)} in the WCC standings`, 'plain') : '';
  const stats = cs || wins ? statTiles([[wins, 'wins'], ...(cs ? [[cs[3], 'points']] : [])], 'tt-k') : '';
  return tipHeading(name, subtitle, icoHTML(l, cur)) + badge + stats + tipTable(rows);
}
function lineTip(k) {
  const l = LK[k]; if (!l) return '';
  const seg = nameHist(l);
  const meta = [yearSpan(l.y0, l.y1, l.y1 === Y1), l.wins ? `${l.wins} wins` : '', l.wcc.length ? `${l.wcc.length} ${WCC} title${l.wcc.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');
  return tipHeading(esc(l.t), meta, icoHTML(l)) + timeline(l, seg);
}
// a lineage as a vertical story: one stop per name, oldest first, the current name emphasised
const timeline = (l, seg, cur = seg.length - 1) => seg.length < 2 ? '' : `<ol class="tl">${seg.map((x, i) =>
  `<li${i === cur ? ' class="cur"' : ''} style="--c:${tcol(l, x.cid)}"><span class="tl-y">${yearSpan(x.a, x.b, x.b === Y1 && l.y1 === Y1)}</span><span class="tl-d"></span><span class="tl-m">${mark(x.cid)}</span><span class="tl-n">${esc(cn(x.cid))} ${flag(cfl(x.cid))}</span></li>`).join('')}</ol>`;
let numIdx = null, engIdx = null;
function buildIdx() {
  numIdx = {}; engIdx = {};
  for (const l of L) for (const y in l.c) { const c = l.c[y];
    for (const r of c.d) if (r[6] != null) { const m = numIdx[r[6]] ||= {}; (m[r[0]] ||= new Set()).add(+y); }
    for (const [cid, en2] of c.s) for (const [e] of en2 || []) { const m = engIdx[e] ||= {}; (m[cid] ||= new Set()).add(+y); } }
}
function holdersTip(map, title, label, limit = 18) {
  const rows = Object.entries(map).map(([k, ys]) => [k, [...ys].sort((a, b) => a - b)]).sort((a, b) => b[1].at(-1) - a[1].at(-1) || b[1].length - a[1].length);
  return tipHeading(title, `${rows.length} ${label}`) +
    tipTable(rows.slice(0, limit).map(([k, ys]) => tipRow(ranges(ys), k)).join('')) +
    (rows.length > limit ? tipFooter(`and ${rows.length - limit} more`) : '');
}
// a country, like a team or a car number: who raced for it, titles and wins
// hovercard list entries: a small portrait (driver) or team mark beside the name
const tipPerson = (d, extra = '') => `<span class="tt-nw">${face(d, {cls: 'tt-avatar', lazy: false})}<span>${esc(D[d][0])}${extra}</span></span>`;
const tipTeam = (c, extra = '') => { const l = L.find(x => Object.values(x.c).some(cell => cell.s.some(s => s[0] === c))); return `<span class="tt-nw">${mark(c, l)}<span>${esc(cn(c))}${extra}</span></span>`; };
function countryTip(c) {
  const ds = Object.keys(app).map(Number).filter(d => D[d][2] === c);
  if (!ds.length) return tipHeading(`${flag(c)} ${esc(cname(c))}`, 'No Formula 1 drivers yet');
  const sum = k => ds.reduce((n, d) => n + app[d].reduce((m, p) => m + p.r[k], 0), 0);
  const wdc = ds.reduce((n, d) => n + (titles[d] ? titles[d].length : 0), 0), wins = sum(2);
  const rows = ds.map(d => [d, dyears(d)]).sort((a, b) => b[1].at(-1) - a[1].at(-1) || b[1].length - a[1].length);
  const limit = 12;
  return tipHeading(`${flag(c)} ${esc(cname(c))}`, [`${ds.length} driver${ds.length === 1 ? '' : 's'}`, wdc ? `${wdc} ${WDC} title${wdc === 1 ? '' : 's'}` : '', wins ? `${wins} win${wins === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ')) +
    tipTable(rows.slice(0, limit).map(([d, ys]) => tipRow(yearSpan(ys[0], ys.at(-1)), tipPerson(d, titles[d] ? ` <span class="m">${starHTML} ${titles[d].length}</span>` : ''))).join('')) +
    (() => { const gps = Object.keys(gpRaces).filter(id => GPS[id] && GPS[id][2] === c).sort((x, y) => gpRaces[y].length - gpRaces[x].length);
      return gps.length ? tipTable(tipRow('Grands Prix', gps.map(id => `${esc(gpName(id))} <span class="m">${gpRaces[id].length}</span>`).join(', '))) : ''; })() +
    tipFooter(`${rows.length > limit ? `and ${rows.length - limit} more · ` : ''}Click to see all drivers from ${esc(cname(c))}`);
}
function numTip(n) {
  if (!numIdx) buildIdx(); const m = numIdx[n]; if (!m) return '';
  const lab = {}; for (const d in m) lab[tipPerson(d, ` ${flag(D[d][2])}${D[d][6] == n ? ' <span class="m">personal</span>' : ''}`)] = m[d];
  return holdersTip(lab, `Car ${esc(n)}`, 'drivers') + tipFooter('Drivers choose a personal number. The reigning champion can race with 1.');
}
function engTip(e) {
  if (!engIdx) buildIdx(); const m = engIdx[e]; if (!m) return '';
  const lab = {}; for (const c in m) lab[tipTeam(c, ` ${flag(cfl(c))}`)] = m[c];
  return holdersTip(lab, `<span class="tt-nw">${engLogo(e)}${esc(en(e))} engines ${flag(E[e] && E[e][1])}</span>`, 'teams');
}
// the name era a label or header points at: its years, its full names, and where it sits in the lineage
function eraTip(l, y) {
  if (!l || l.k === 'indy' || !l.c[y]) return '';
  const seg = [];
  for (const x of nameHist(l)) { const p = seg.at(-1); if (p && cn(p.cid) === cn(x.cid)) { p.b = x.b; p.cid = x.cid; p.ids.push(x.cid); } else seg.push({...x, ids: [x.cid]}); }
  if (seg.length < 2) return lineTip(l.k);
  const i = seg.findIndex(x => x.a <= y && y <= x.b), s = seg[i];
  if (!s) return '';
  const short = cn(s.cid), fullName = cid => C[cid]?.[2] || cn(cid);
  const fulls = [...new Set(s.ids.map(fullName))].filter(n => n !== short);
  const span = yearSpan(s.a, s.b, s.b === Y1 && l.y1 === Y1);
  return tipHeading(esc(short) + ' ' + flag(cfl(s.cid)), `<span class="tt-season">${span}</span>${seg.length > 1 ? `<span class="m">· name ${i + 1} of ${seg.length}</span>` : ''}`, icoHTML(l, s.cid)) +
    tipTable(fulls.length ? tipRow(`Full name${fulls.length > 1 ? 's' : ''}`, fulls.map(esc).join('<br>')) : '') +
    timeline(l, seg, i) + tipFooter('Click to open');
}
// tyre-war bar: each supplier with its logo and the teams on its tyres
function tyreWarTip(y) {
  const by = {};
  for (const l of L) { const cell = l.c[y]; if (!cell) continue;
    for (const sg of cell.s) for (const [t] of sg[2] || []) { const m = by[t] ||= new Map(); if (!m.has(cn(sg[0]))) m.set(cn(sg[0]), [l, sg[0]]); } }
  const team = ([l, cid]) => teamNm(cid, l, false);
  return tipHeading('Tyre war', `<span class="tt-season">${y}</span>`) + tipTable(Y[y].tyres.map(([k, n]) =>
    tipRow(`<span class="tt-nw">${tyLogo(k)}${esc(tyn(k))}</span>`, `<span class="tt-value">${n} team${n > 1 ? 's' : ''}</span><div class="tt-teams">${[...(by[k] || new Map()).values()].map(team).join('')}</div>`)).join('')) + tipFooter('Click the year for the full season');
}
// an era as a card: what changed, then who won in it
function eraCard(x) {
  const ys = years.filter(y => y >= x.y0 && y <= x.y1).reverse();
  const tally = ks => [...ks.filter(k => k != null).reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
  const times = n => n > 1 ? ` <span class="m">×${n}</span>` : '';
  const wdc = tally(ys.map(y => Y[y].wdc)), wcc = tally(ys.map(y => Y[y].wcc)), specs = [...new Set(ys.map(y => Y[y].spec).filter(Boolean))];
  const races = ys.reduce((n, y) => n + (Y[y].races || []).length, 0);
  return `<div class="tt-wide">${tipHeading(esc(x.t), `<span class="tt-season">${yearSpan(x.y0, x.y1)}</span>`)}${x.s ? `<p class="tt-p">${esc(x.s)}</p>` : ''}` +
    tipTable((wdc.length ? tipRow('Champions', `<div class="tt-teams">${wdc.map(([d, n]) => tipFace(d) + times(n)).join('')}</div>`) : '') +
      (wcc.length ? tipRow('Constructors', `<div class="tt-teams">${wcc.map(([c, n]) => teamNm(c, null, false) + times(n)).join('')}</div>`) : '') +
      (specs.length ? tipRow('Engines', esc(specs.slice(0, 3).join(' · ') + (specs.length > 3 ? ' …' : ''))) : '') +
      (races ? tipRow('Races', `<span class="tt-value">${races}</span> <span class="m">in ${ys.length} season${ys.length > 1 ? 's' : ''}</span>`) : '')) +
    tipFooter('Click for the season') + '</div>';
}
// a season's fatal accidents or controversies as cards: what happened, without following the links
function eventsTip(y, sec) {
  const ev = evBy[y] || {k: [], c: []}, card = (h, meta, text) => `<div class="tt-ev"><div class="tt-evh">${h}</div>${meta ? `<div class="m">${meta}</div>` : ''}${text ? `<p>${esc(text)}</p>` : ''}</div>`;
  let title, body;
  if (sec === 'fatal') { title = ev.k.length > 1 ? 'Fatal accidents' : 'Fatal accident';
    body = ev.k.map(f => card(`${icon('cross')} ${f.d != null && photo(f.d) ? `<img class="tt-avatar" src="${photo(f.d)}" alt="">` : ''}<b>${esc(f.name)}</b>`, [f.date, f.event, f.session].filter(Boolean).map(esc).join(' · '), f.what || f.summary)).join(''); }
  else if (sec === 'contro') { title = ev.c.length > 1 ? 'Controversies' : 'Controversy';
    body = ev.c.map(c => card(`<b>${esc(evT(c))}</b>${c.major ? ' ' + tipBadge('major', 'plain') : ''}`, esc(c.date || ''), c.s)).join(''); }
  else { const p = ptsOf(y); if (!p) return ''; title = 'New points system';
    body = tipTable(tipRow('Points', `<span class="tt-value">${esc(p.pts)}</span>`) + (p.fl ? tipRow('Fastest lap', `+${esc(p.fl)}`) : '')); }
  return `<div class="tt-wide">${tipHeading(title, `<span class="tt-season">${y}</span>`)}${body}${tipFooter('Click for the full season')}</div>`;
}
function yearTip(y) {
  const v = Y[y], ev = evBy[y], er = eraOf(y), rows = [];
  const row = (label, value) => rows.push(tipRow(label, value));
  if (v.wdc != null) {
    const d = v.wdc;
    row(WDC, `<span class="tt-nw">${face(d, {cls: 'tt-avatar', empty: '', lazy: false})}<b>${esc(D[d][0])}</b> ${flag(D[d][2])}</span>`);
  }
  if (v.wcc) {
    const team = LK[v.wccLin];
    row(WCC, `<span class="tt-nw">${team ? icoHTML(team, v.wcc) : ''}<b>${esc(cn(v.wcc))}</b> ${flag(cfl(v.wcc))}</span>`);
  }
  if (ptsStart.has(y)) {
    const points = ptsOf(y);
    row('New points', `<span class="tt-value">${esc(points.pts)}</span>${points.fl ? ` <span class="m">+${esc(points.fl)} fastest lap</span>` : ''}`);
  }
  if (war(y)) row('Tyre war', `<div class="tt-tags">${v.tyres.map(([k, n]) =>
    `<span class="tt-tag">${tyLogo(k)}${esc(tyn(k))} <span class="tt-value">${n}</span></span>`
  ).join('')}</div>`);
  if (ev) { const d = t => t ? `<div class="tt-d">${esc(t)}</div>` : '';
    for (const f of ev.k) row(`${icon('cross')} Fatal`, esc(f.name) + d(f.what || f.summary)); for (const c of ev.c) row(c.major ? 'Major controversy' : 'Controversy', esc(evT(c)) + d(c.s)); }
  return tipHeading(`<span class="tt-season big display-num">${y}</span>`, er ? esc(er.t) : '') + tipTable(rows.join('')) + tipFooter('Click for the full season');
}
let myTip = false;
// a tooltip never outlives the pointer: gone on click, scroll, or when the pointer leaves the window
for (const ev of ['pointerdown', 'wheel', 'blur']) addEventListener(ev, () => { hideTip(); myTip = false; }, {passive: true});
document.documentElement.addEventListener('mouseleave', () => { hideTip(); myTip = false; });
const bigLogo = el => `<span class="big-logo${el.classList.contains('logo-backed') ? ' logo-backed' : ''}">${logoImg(el.querySelector('img').getAttribute('src'))}</span>`;
const icoName = el => { const h = el.closest('[data-l]'); return h && LK[h.dataset.l] ? esc(LK[h.dataset.l].t) : ''; };
function hoverTip(e) {
  const header = e.target.closest?.('.hcol');
  if (header) {
    const detail = eraTip(LK[header.dataset.l], +header.dataset.season);
    if (detail) { showTip(e, detail); myTip = true; return true; }
  }
  const ic = e.target.closest && e.target.closest('.ico.lg');
  if (ic && !ic.closest('#tip')) { showTip(e, bigLogo(ic) + `<b>${icoName(ic)}</b>`); myTip = true; return true; }
  const ph = e.target.closest && e.target.closest('.qres .it>img, .qc>img, .who>img, .champ>img, .cmp .hd2>img');
  if (ph) { showTip(e, `<img class="big-ph" src="${ph.getAttribute('src')}" alt="">`); myTip = true; return true; }
  const tw = e.target.closest && e.target.closest('[data-tw]');
  if (tw) { showTip(e, tyreWarTip(+tw.dataset.tw)); myTip = true; return true; }
  const tp = e.target.closest && e.target.closest('[data-tip]');
  if (tp && !tp.closest('#tip')) { showTip(e, esc(tp.dataset.tip)); myTip = true; return true; }
  const nk = e.target.closest && e.target.closest('[data-nk]');
  if (nk) { showTip(e, nickTip(JSON.parse(nk.dataset.nk))); myTip = true; return true; }
  const cty = e.target.closest && e.target.closest('[data-cty]');
  if (cty) { showTip(e, countryTip(cty.dataset.cty)); myTip = true; return true; }
  const t = e.target.closest && e.target.closest('[data-tn],[data-te],[data-l]');
  if (t && !t.closest('svg')) {
    const h = t.dataset.tn != null ? numTip(t.dataset.tn) : t.dataset.te != null ? engTip(t.dataset.te) : lineTip(t.dataset.l);
    if (h) { showTip(e, h); myTip = true; return true; }
  }
  if (myTip) { hideTip(); myTip = false; }
  return false;
}
document.addEventListener('mousemove', e => { if (lastPT !== 'touch') hoverTip(e); });
// phones have no hover: a tap on anything that only explains itself (dotted words, numbers, flags, bars) shows its card
let lastPT = '', tapping = false, tapEl = null;
addEventListener('pointerdown', e => { lastPT = e.pointerType; }, true);
addEventListener('click', e => {
  if (lastPT !== 'touch') return;
  // Season links sit inside a circuit/date tooltip; the link, not the wrapper, owns the tap.
  if (e.target.closest?.('[data-gp]')) { tapEl = null; return; }
  const t = e.target.closest && e.target.closest('.hv, [data-tw], [data-cty], [data-tip], [data-nk], [data-tn], [data-te], .ico.lg, .who>img');
  if (!t || t.closest('#tip')) { tapEl = null; return; }
  // things whose tap is a plain action (open a card, a season, a Grand Prix) just act
  const acts = t.closest('button, .lk, [data-goseason], [data-gp], .hcol, .gpc') || (t.closest('[data-l], [data-d]') && !t.matches('.hv'));
  if (acts && !t.matches('[data-nk], [data-cty], .ico.lg')) { tapEl = null; return; }
  if (tapEl === t) { tapEl = null; return; }  // second tap on the same thing: let it do what it does
  e.preventDefault(); e.stopPropagation();
  tapping = true; const shown = hoverTip(e); tapping = false;
  tapEl = shown ? t : null;
}, true);
// the hovered driver is drawn again on a layer of its own above the map, so the big map is never repainted on hover
let hov = null;
function setHov(d) {
  if (hov === d) return;
  hov = d;
  const layer = $('thov'); if (!layer) return;
  if (d == null) { layer.textContent = ''; return; }
  const svg = $('tsvg'), lines = st.lines ? [...svg.querySelectorAll(`.ln[data-d="${d}"]`)] : [], chips = [...svg.querySelectorAll(`.chip[data-d="${d}"]`)];
  // chips the highlighted route passes over are drawn again on top of it, as on the map itself
  const boxes = lines.map(n => n.getBBox()), near = (cx, cy) => boxes.some(b => cx > b.x - 13 && cx < b.x + b.width + 13 && cy > b.y - 13 && cy < b.y + b.height + 13);
  const over = lines.length ? [...svg.querySelectorAll('.chip')].filter(n => n.dataset.d != d && near(+n.firstChild.getAttribute('cx'), +n.firstChild.getAttribute('cy'))) : [];
  layer.setAttribute('class', svg.getAttribute('class'));
  layer.replaceChildren(...lines.map(n => { const c = n.cloneNode(false); c.classList.add('hov'); return c; }),
    ...over.map(n => n.cloneNode(true)), ...chips.map(n => n.cloneNode(true)),
    ...chips.map(n => { const c = n.querySelector('circle').cloneNode(false); c.setAttribute('class', 'hov-ring'); return c; }));
}
function toggleLineup(button = null) {
  const lane = button?.dataset.l ?? expandedCell.lane;
  const year = button ? +button.dataset.y : expandedCell.year;
  if (expandedCell?.lane === lane && expandedCell.year === year) {
    expandedCell = null;
  } else {
    const l = LK[lane], col = lay.cols.find(c => c.b.includes(l));
    const shown = new Set(seatSlots(l, col.cap)[year].shown);
    const hidden = l.c[year].seats.filter(seat => !shown.has(seat));
    expandedCell = {lane, year, drivers: new Set(hidden.flatMap(seat => seat.map(([d]) => d)))};
  }
  hideTip();
  drawTeams();
  [...$('tv').querySelectorAll('.lineup-toggle')].find(el =>
    el.dataset.l === lane && +el.dataset.y === year
  )?.focus({preventScroll: true});
}
$('tv').addEventListener('mousemove', e => {
  myTip = false;
  const c = e.target.closest('.chip');
  if (c) { setHov(+c.dataset.d); showTip(e, chipTip(+c.dataset.d, +c.dataset.y, c.dataset.l)); return; }
  setHov(null);
  const lineup = e.target.closest('.lineup-toggle');
  if (lineup) { showTip(e, esc(lineup.getAttribute('aria-label'))); return; }
  const er = e.target.closest('.era');
  if (er) { showTip(e, eraCard(F.eras[+er.dataset.era])); return; }
  const gb = e.target.closest('.gb');
  if (gb) { const h = eventsTip(+gb.dataset.y, gb.dataset.sec); if (h) { showTip(e, h); return; } }
  const gw = e.target.closest('.gw');
  if (gw && gw.dataset.l) { setHov(+gw.dataset.d); showTip(e, chipTip(+gw.dataset.d, +gw.dataset.y, gw.dataset.l) + tipFooter('Click to open')); return; }
  const gc = e.target.closest('.gc');
  if (gc && gc.dataset.l) { showTip(e, teamSeasonTip(LK[gc.dataset.l], +gc.dataset.y) + tipFooter('Click to open')); return; }
  const g = e.target.closest('.gy');
  if (g) { showTip(e, yearTip(+g.dataset.y)); return; }
  const cl = e.target.closest('.cell,.blk');
  if (cl) {
    const l = LK[cl.dataset.l], y = +cl.dataset.y, cell = y && l.c[y];
    if (cl.matches('.blk')) {
      const detail = eraTip(l, y);
      if (detail) { showTip(e, detail); return; }
    }
    showTip(e, teamSeasonTip(l, y) + tipFooter('Click to open'));
    return;
  }
  hideTip();
});
$('tv').addEventListener('mouseleave', () => { setHov(null); hideTip(); });
$('tv').addEventListener('click', e => {
  const lineup = e.target.closest('.lineup-toggle');
  if (lineup) { toggleLineup(lineup); return; }
  const c = e.target.closest('.chip'); if (c) { select(+c.dataset.d, e.shiftKey || e.metaKey); return; }
  const er = e.target.closest('.era'); if (er) { const x = F.eras[+er.dataset.era]; open(() => yearPanel(Math.min(x.y1, Y1))); return; }
  const gb = e.target.closest('.gb'); if (gb) { open(() => yearPanel(+gb.dataset.y), false, () => flashSec('ys-' + gb.dataset.sec)); return; }
  const gw = e.target.closest('.gw'); if (gw) { select(+gw.dataset.d, e.shiftKey || e.metaKey); return; }
  const gc = e.target.closest('.gc'); if (gc && gc.dataset.l) { pickTeam(gc.dataset.l, +gc.dataset.y); return; }
  const g = e.target.closest('.gy'); if (g) { open(() => yearPanel(+g.dataset.y)); return; }
  const t = e.target.closest('.cell,.blk,.hcol'); if (t) pickTeam(t.dataset.l, +t.dataset.y);
});
$('tv').addEventListener('keydown', e => {
  const lineup = e.target.closest('.lineup-toggle');
  if (lineup && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    toggleLineup(lineup);
  }
});
/* click a big logo or a portrait: show it full size */
document.addEventListener('click', e => {
  const z = $('zoom');
  if (!z.classList.contains('hide')) { z.classList.add('hide'); return; }
  const ic = e.target.closest('.ico.big'), ph = e.target.closest('.who>img, .champ>img');
  if (!ic && !ph) return;
  const name = (ic || ph).closest('.who') ? $('panel-title') : e.target.closest('.champ')?.querySelector('b');
  z.innerHTML = `<div class="zb">${ic ? (ic.classList.contains('lg') ? bigLogo(ic) : ic.outerHTML) : `<img class="ph" src="${ph.getAttribute('src')}" alt="">`}${name ? `<b>${esc(name.textContent)}</b>` : ''}</div>`;
  z.classList.remove('hide'); hideTip();
}, true);
/* scroll the panel to a section and blink it: the heading and everything up to the next heading */
function flashSec(id) {
  const h = document.getElementById(id); if (!h) return;
  const els = [h]; for (let n = h.nextElementSibling; n && n.tagName !== 'H3'; n = n.nextElementSibling) els.push(n);
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  $('pc').scrollTo({top: h.offsetTop - 12, behavior});
  for (const el of els) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
}
function pickTeam(k, y) {
  st.team = k;
  open(() => teamPanel(k, y), false, () => afterPaint(() => {
    if (st.view === 'teams' && st.team === k) drawTeams();
  }));
}
// closing the panel ends what it showed: a driver's card (or the comparison) also clears that selection and its toolbar chip
function closePanel() {
  $('panel').classList.remove('open');
  const previous = st.sel;
  const hadSelection = selPanel && previous.length, hadTeam = st.team != null;
  selPanel = false;
  if (hadSelection) { st.sel = []; cmpMode = false; renderPick(); setHash(); }
  st.team = null;
  if (hadTeam && st.view === 'teams') redraw();
  else if (hadSelection && !updateSelection(previous)) redraw();
}
$('px').addEventListener('click', closePanel);
// hide the card but keep the selected drivers and their lines on the map; their chip in the toolbar opens it again
$('pmin').innerHTML = icon('collapse');
$('px').innerHTML = icon('close');
document.querySelector('#champs + .mk').innerHTML = starHTML;
$('lgev').innerHTML = `<svg class="pill-ic" width="18" height="18" aria-hidden="true">${railPill(0, 0, '✝', 'var(--ink)', 'var(--bg)')}</svg> fatal accident · <svg class="pill-ic" width="18" height="18" aria-hidden="true">${railPill(0, 0, '!', 'var(--swap)', '#000')}</svg> controversy (red ring = major) · <svg class="pill-ic" width="32" height="18" aria-hidden="true">${railPill(0, 0, 'pts', 'color-mix(in srgb,var(--mut) 22%,transparent)', 'var(--ink)')}</svg> new points system · left strip = era`;
function collapseSelectionPanel() {
  $('panel').classList.remove('open');
  selPanel = false;
  if (st.team) { st.team = null; redraw(); }
}
$('pmin').addEventListener('click', collapseSelectionPanel);
$('dv').addEventListener('mousemove', e => { myTip = false; const b = e.target.closest('.bar'); if (b) showTip(e, chipTip(+b.dataset.d, +b.dataset.y, b.dataset.l)); else hideTip(); });
$('dv').addEventListener('mouseleave', hideTip);
$('dv').addEventListener('click', e => { const r = e.target.closest('.drow,.bar'); if (r) select(+r.dataset.d, e.shiftKey || e.metaKey); });
// text links to drivers, teams and Grands Prix, and the team column headers, open with Enter or Space like real links and buttons
addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.lk, .hcol')) { e.preventDefault(); e.target.click(); } });
addEventListener('keydown', e => { if (e.key === 'Escape') {
  const zoom = $('zoom');
  if (!zoom.classList.contains('hide')) { zoom.classList.add('hide'); return; }
  if ($('panel').classList.contains('open')) { closePanel(); return; }
  if (expandedCell && st.view === 'teams') { toggleLineup(); return; }
  if (st.sel.length) {
    const previous = st.sel;
    st.sel = [];
    renderPick();
    if (!updateSelection(previous)) redraw();
    setHash();
  }
} });

/* ---------- controls ---------- */
const fold = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/* transliteration + sound skeleton: "Хэмилтон" -> hamilton, "Шумахер" ~ Schumacher, "shumaher" ~ Schumacher */
const CYR = {а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', і: 'i', ї: 'i', є: 'e', ґ: 'g'};
const translit = s => [...s].map(c => CYR[c] ?? c).join('');
// Ch, Sch and similar groups are folded before the consonant and vowel rules.
function searchSounds(word, alt, leadingW) {
  let w = word.replace(/^ch/, 's').replace(/tsch|sch|sh|zh|ts|tz|cz|sz|z/g, 's').replace(/ch/g, '');
  if (alt === 1) w = w.replace(/^w/, leadingW); // Williams → Уильямс
  if (alt === 2) w = w.replace(/g(?=[ie])/g, ''); // Fangio → Фанхио
  return w.replace(/ph|v|w/g, 'f').replace(/ck|q|c|x/g, 'k');
}
const skel = (w, alt = 0) => searchSounds(w, alt, '').replace(/[aeiouyhj'’.\-]/g, '').replace(/(.)\1+/g, '$1');
const loose = (w, alt = 0) => searchSounds(w, alt, 'u').replace(/[hj'’.\-]/g, '').replace(/[aeiouy]+/g, 'a').replace(/(.)\1+/g, '$1');
function lev(a, b) { const m = a.length, n = b.length; let p = Array.from({length: n + 1}, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
/* one search rule for Events, Seasons and Grands Prix: every word of the query must be in the text, accents ignored,
   Cyrillic transliterated; a Cyrillic word may also match a word of the text by sound ("макс" ~ Max, "сенна" ~ Senna):
   a short one the whole word, one of six sounds or more its start */
const sndCache = new Map();
const sndToks = text => { let t = sndCache.get(text); if (t) return t;
  t = [...new Set(String(text).split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 1))].map(o => { const f = translit(fold(o)); return [o, [loose(f), loose(f, 1), loose(f, 2)]]; });
  sndCache.set(text, t); return t; };
const reEsc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function matcher(q0) {
  const q = String(q0 ?? '').trim(), words = translit(fold(q)).split(/\s+/).filter(Boolean), cyr = /[Ѐ-ӿ]/.test(q);
  const snd = words.map(w => cyr && w.length > 2 ? loose(w.replace(/ks/g, 'x')) : '');
  const found = new Set();  // words of the text matched by sound, to highlight them too
  const test = (text, only) => { if (!words.length) return true; const f = translit(fold(text)), got = [];
    for (const i of only || words.keys()) { if (f.includes(words[i])) continue; const s = snd[i]; if (!s) return false;
      const m = sndToks(text).filter(([, l]) => l.some(x => x === s || (s.length > 5 && x.startsWith(s)))); if (!m.length) return false; got.push(...m.map(x => x[0])); }
    got.forEach(o => found.add(o)); return true; };
  const marks = () => [...words, ...found].sort((a, b) => b.length - a.length);
  // escape, then mark the matched words (accents ignored: "perez" marks "Pérez")
  const mark = text => { const t = String(text ?? ''); if (!words.length) return esc(t);
    const f = fold(t), ms = marks().map(w => fold(w)), hit = new Uint8Array(t.length);
    if (f.length === t.length) for (const w of ms) { let i = f.indexOf(w); while (w && i >= 0) { hit.fill(1, i, i + w.length); i = f.indexOf(w, i + w.length); } }
    let out = '', on = 0; for (let i = 0; i < t.length; i++) { if (hit[i] !== on) { out += on ? '</mark>' : '<mark>'; on = hit[i]; } out += esc(t[i]); }
    return out + (on ? '</mark>' : ''); };
  // where the first matched word sits, for snippets
  const at = text => { const f = fold(text), i = Math.min(...marks().map(w => f.indexOf(fold(w))).filter(i => i >= 0)); return isFinite(i) ? i : 0; };
  return {q, words, empty: !words.length, test, mark, at};
}
const SIDX = [];
for (const d of Object.keys(app).map(Number)) {
  const ys = dyears(d), nk = (NK.d[D[d][8]] || []).map(x => x[0]);
  SIDX.push({t: 'd', id: d, name: D[d][0], keys: [D[d][0], D[d][1] || '', ...nk].map(fold), nk, w: careerStats(d).starts + (titles[d] ? 1000 * titles[d].length : 0), sub: `${flag(D[d][2])} ${ys[0]}–${ys.at(-1)}${titles[d] ? ` · ${titles[d].length}× champion` : ''}`});
}
for (const l of L) { if (l.k === 'indy') continue; const names = [...new Set(nameHist(l).map(x => x.cid))];
  SIDX.push({t: 't', id: l.k, name: l.t, keys: [l.t, ...names.map(cn), ...names.flatMap(c => (NK.c[c] || []).map(x => x[0]))].map(fold), w: l.n, sub: `team · ${yearSpan(l.y0, l.y1, l.y1 === Y1)}${names.length > 1 ? ' · ' + names.map(cn).join(', ') : ''}`, l}); }
for (const it of SIDX) it.lo = [...new Set(it.keys.flatMap(k => k.split(/[\s\-()]+/)).filter(Boolean).flatMap(t => [loose(t), loose(t, 1), loose(t, 2)]).filter(Boolean))];
for (const it of SIDX) it.sk = [...new Set(it.keys.flatMap(k => k.split(/[\s\-()]+/)).filter(Boolean).flatMap(t => [skel(t), skel(t, 1), skel(t, 2)]).filter(Boolean))];
function goTeam(k) {
  if (st.view !== 'teams') setView('teams');
  const shown = () => layout().cols.some(c => c.b.some(b => b.k === k));
  if (lay && !shown()) {
    if (st.cur) { st.cur = false; $('cur').checked = false; }
    if (!shown()) { st.small = true; $('small').checked = true; }
    save(); drawTeams();
  }
  pickTeam(k);
  const c = lay && lay.cols.find(c => c.b.some(b => b.k === k));
  if (c) $('tv').scrollTo({left: Math.max(0, c.x - 40), top: Math.max(0, rowY(LK[k].y1) - 30), behavior: 'smooth'});
}
// drivers and teams for a query: exact, prefix, transliterated Cyrillic and sound-alike matches
function searchSIDX(v0, pool = SIDX) { const cyr = /[\u0400-\u04ff]/.test(v0); let v = translit(fold(v0.trim())); if (!v) return [];
    const words = v.split(/\s+/);
    const score = it => { let best = 0; for (const k of it.keys) { if (!words.every(w => k.includes(w))) continue;
      best = Math.max(best, k === v ? 4 : k.startsWith(v) ? 3 : words.every(w => new RegExp('(^|[\\s\\-\'(])' + reEsc(w)).test(k)) ? 2 : 1); } return best; };
    // fuzzy by sound skeleton: every query word must start some name word, up to 1 slip per 4 letters
    const qs = words.map(w => skel(w)).filter(Boolean);
    const fuzzy = it => { if (!qs.length || qs.every(q => q.length < 2)) return 0;
      let tot = 0; for (const q of qs) { let best = 9; const tol = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
        for (const t of it.sk) { if (t.length < q.length - 1) continue; const d = t.startsWith(q) ? 0 : lev(q, t.slice(0, q.length)); if (d < best) best = d; }
        if (best > tol) return 0; tot += best; } return 0.9 - tot * 0.1; };
    const ql = words.map(w => loose(w)).filter(Boolean);
    const pref = it => ql.length && ql.every(q => it.lo.some(t => t.startsWith(q))) ? (cyr ? 2.5 : 1.5) : 0;
    let res = pool.map(it => [it, Math.max(cyr ? Math.min(score(it), 1) * 0.5 : score(it), pref(it))]).filter(x => x[1]);
    if (cyr || res.length < 4) { const seen = new Set(res.map(x => x[0])); res = res.concat(pool.filter(it => !seen.has(it)).map(it => [it, fuzzy(it)]).filter(x => x[1] > 0)); }
    res.sort((a, b) => b[1] - a[1] || b[0].w - a[0].w);
    const ds = res.filter(x => x[0].t === 'd').slice(0, 7), ts = res.filter(x => x[0].t === 't').slice(0, 5);
    const g = ts.length && (!ds.length || ts[0][1] > ds[0][1]) ? [ts, ds] : [ds, ts];
    return g.flat().map(x => x[0]); }
function placeFlyout(menu) {
  const anchor = menu.previousElementSibling;
  if (!anchor?.getClientRects().length) return;
  const viewport = window.visualViewport;
  const left = (viewport?.offsetLeft ?? 0) + 8, top = (viewport?.offsetTop ?? 0) + 8;
  const right = left + (viewport?.width ?? innerWidth) - 16;
  const bottom = top + (viewport?.height ?? innerHeight) - 16;
  const bounds = anchor.getBoundingClientRect();
  menu.style.minWidth = Math.min(bounds.width, right - left) + 'px';
  menu.style.maxWidth = (right - left) + 'px';
  menu.style.maxHeight = '';
  menu.style.left = left + 'px';
  const size = menu.getBoundingClientRect();
  const below = bottom - bounds.bottom - 4, above = bounds.top - top - 4;
  const opensAbove = size.height > below && above > below;
  menu.style.maxHeight = Math.max(0, Math.min(size.height, opensAbove ? above : below)) + 'px';
  menu.style.left = Math.max(left, Math.min(bounds.left, right - size.width)) + 'px';
  menu.style.top = (opensAbove ? bounds.top - 4 - menu.offsetHeight : bounds.bottom + 4) + 'px';
}
function refitFlyouts() {
  document.querySelectorAll('.qres:not(.hide), .nsm:not(.hide)').forEach(placeFlyout);
}
addEventListener('resize', refitFlyouts);
window.visualViewport?.addEventListener('resize', refitFlyouts);

function makeSearch(inp, box) {
  const I = $(inp), B = $(box), pool = SIDX;
  let hits = [], on = 0, quick = false;
  const search = searchSIDX;
  const curD = () => (stand[Y1] || []).map(([d]) => pool.find(it => it.t === 'd' && it.id === d)).filter(Boolean);
  const curT = () => (Y[Y1].cs || []).map(([c]) => L.find(l => l.y1 === Y1 && l.c[Y1] && l.c[Y1].s.some(s => s[0] === c))).filter(Boolean).map(l => pool.find(it => it.t === 't' && it.id === l.k)).filter(Boolean);
  const row = (it, i) => { const v = I.value.trim(), nk = it.t === 'd' && v && it.nk.find(n => fold(n).includes(fold(v)));
    return `<div class="it${i === on ? ' on' : ''}" role="option" data-i="${i}">${it.t === 'd' ? face(it.id, {empty: 'ph0', lazy: false}) : icoHTML(it.l)}<div><b>${esc(it.name)}</b>${nk ? ` <i>“${esc(nk)}”</i>` : ''}<small>${it.sub}</small></div></div>`; };
  const render = () => {
    const v = I.value.trim();
    if (!v && !quick) { B.classList.add('hide'); I.setAttribute('aria-expanded', 'false'); return; }
    const cell = (it, i) => `<div class="qc${i === on ? ' on' : ''}" role="option" data-i="${i}">${it.t === 'd' ? face(it.id, {empty: 'ph0', lazy: false}) + `<span>${esc(last(it.name))}</span>` : icoHTML(it.l) + `<span>${esc(it.name)}</span>`}</div>`;
    if (!v) { const cd = curD(), ct = curT(); hits = [...cd, ...ct];
      B.innerHTML = `<div class="qh">Drivers · ${Y1} grid, by championship position</div><div class="qgrid">${cd.map((it, i) => cell(it, i)).join('')}</div><div class="qh">Teams · ${Y1}, by Constructors’ standings</div><div class="qgrid">${ct.map((it, i) => cell(it, cd.length + i)).join('')}</div>`;
    } else B.innerHTML = hits.length ? hits.map((it, i) => (i === 0 || hits[i - 1].t !== it.t ? `<div class="qh">${it.t === 'd' ? 'Drivers' : 'Teams'}</div>` : '') + row(it, i)).join('') : `<div class="none">No driver or team matches.</div>`;
    B.classList.remove('hide'); I.setAttribute('aria-expanded', 'true');
    placeFlyout(B);
  };
  const go = i => { const it = hits[i]; if (!it) return; I.value = ''; quick = false; hits = []; render(); I.blur();
    if (it.t === 'd') select(it.id, false); else goTeam(it.id); };
  I.addEventListener('input', () => { quick = !I.value.trim(); hits = search(I.value); on = 0; render(); });
  I.addEventListener('focus', () => { quick = true; if (!I.value.trim()) on = -1; else hits = search(I.value); render(); });
  I.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { on = Math.min(on + 1, hits.length - 1); render(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { on = Math.max(on - 1, 0); render(); e.preventDefault(); }
    else if (e.key === 'Enter') { go(Math.max(on, 0)); e.preventDefault(); }
    else if (e.key === 'Escape') {
      I.value = ''; quick = false; hits = []; render(); I.blur(); e.stopPropagation();
      if (cmpMode) { cmpMode = false; showSelectionPanel(); }
    }
  });
  B.addEventListener('mousedown', e => { const r = e.target.closest('[data-i]'); if (r) { e.preventDefault(); go(+r.dataset.i); } });
  I.addEventListener('blur', () => setTimeout(() => { quick = false; B.classList.add('hide'); I.setAttribute('aria-expanded', 'false'); }, 120));
}
makeSearch('q', 'qres');
// phones: secondary controls fold behind one button
$('opts').addEventListener('click', () => { const o = document.querySelector('.tb').classList.toggle('open'); $('opts').setAttribute('aria-expanded', o); });
$('from').innerHTML = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, Y1].map(y => `<option value="${y}">${y === Y1 ? 'Current grid' : y === Y0 ? 'All seasons' : 'Since ' + y}</option>`).join('');
const driverCountries = [...new Set(Object.keys(app).map(d => D[d][2]).filter(Boolean))];
driverCountries.sort((a, b) => cname(a).localeCompare(cname(b)));
for (const country of driverCountries) {
  $('country').add(new Option(`${flagT(country)} ${cname(country)}`, country));
}
if (!driverCountries.includes(st.country)) st.country = '';
const bind = (id, key) => { const el = $(id); if (el.type === 'checkbox') el.checked = st[key]; else el.value = st[key]; el.addEventListener('change', () => { st[key] = el.type === 'checkbox' ? el.checked : (typeof st[key] === 'number' ? +el.value : el.value); save(); redraw(); }); };
['lab', 'lines', 'small', 'cur', 'tsort', 'from', 'country', 'sort', 'champs', 'women', 'cmode'].forEach(k => bind(k, k));
$('country').addEventListener('change', () => { $('dv').scrollTop = 0; });
document.addEventListener('click', e => {
  const cty = e.target.closest('[data-cty]'); if (!cty) return;
  const sel = $('country'); if (![...sel.options].some(o => o.value === cty.dataset.cty)) return;
  hideTip();
  // a country link means its whole history: every season, every driver
  const from = $('from'); if (from.value !== String(Y0)) { from.value = String(Y0); from.dispatchEvent(new Event('change')); }
  for (const id of ['champs', 'women']) if ($(id).checked) { $(id).checked = false; $(id).dispatchEvent(new Event('change')); }
  sel.value = cty.dataset.cty; sel.dispatchEvent(new Event('change')); setView('drivers'); $('panel').classList.remove('open');
});
// the browser's own select menu opens on top of the field (macOS); a menu that drops below it instead
function niceSelect(sel) {
  const wrap = document.createElement('span'); wrap.className = 'ns';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'nsb'; btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-label', sel.getAttribute('aria-label') || '');
  btn.setAttribute('aria-expanded', 'false');
  const menu = document.createElement('div'); menu.className = 'nsm hide'; menu.setAttribute('role', 'listbox');
  sel.parentNode.insertBefore(wrap, sel); wrap.append(sel, btn, menu); sel.classList.add('nsel');
  let on = -1;
  const opts = () => [...sel.options];
  const cap = sel.dataset.cap;
  const label = () => { const o = sel.options[sel.selectedIndex]; btn.innerHTML = (cap ? `<span class="cap">${esc(cap)}</span>` : '') + `<span>${o ? esc(o.text) : ''}</span>`; };
  const draw = () => { menu.innerHTML = (cap ? `<div class="qh">${esc(cap)}</div>` : '') + opts().map((o, i) => `<div class="nso${o.selected ? ' sel' : ''}${i === on ? ' on' : ''}" role="option" aria-selected="${o.selected}" data-i="${i}">${esc(o.text)}</div>`).join(''); };
  const show = v => {
    menu.classList.toggle('hide', !v);
    btn.setAttribute('aria-expanded', v);
    if (v) { on = sel.selectedIndex; draw(); placeFlyout(menu); menu.querySelector('.on')?.scrollIntoView({block: 'nearest'}); }
  };
  const pick = i => { if (i < 0) return; if (sel.selectedIndex !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event('change')); } label(); show(false); btn.focus(); };
  btn.onclick = () => show(menu.classList.contains('hide'));
  menu.addEventListener('mousedown', e => { const o = e.target.closest('[data-i]'); if (o) { e.preventDefault(); pick(+o.dataset.i); } });
  btn.addEventListener('keydown', e => {
    const open = !menu.classList.contains('hide'), n = sel.options.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!open) show(true); else { on = (on + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; draw(); menu.querySelector('.on')?.scrollIntoView({block: 'nearest'}); } e.preventDefault(); }
    else if ((e.key === 'Enter' || e.key === ' ') && open) { pick(on); e.preventDefault(); }
    else if (e.key === 'Escape' && open) { show(false); e.stopPropagation(); }
  });
  btn.addEventListener('blur', () => setTimeout(() => show(false), 120));
  sel.addEventListener('change', label);
  label();
}
document.querySelectorAll('.tb select').forEach(niceSelect);
const BOX = {teams: 'tv', drivers: 'dv', events: 'ev', seasons: 'sv', gp: 'gv'};
let viewRequest = 0;
function setView(v, defer = false) {
  const request = ++viewRequest;
  if (v !== 'teams') expandedCell = null;
  if (v !== 'seasons') seasonAnchor = null;
  if (v !== st.view && !['teams', 'drivers'].includes(v) && st.sel.length) {  // a selected driver means nothing outside the two maps
    st.sel = [];
    cmpMode = false;
    renderPick();
    $('panel').classList.remove('open');
    selPanel = false;
  }
  st.view = v;
  const collapseLabel = ['teams', 'drivers'].includes(v) ? 'Collapse the card, keep the lines' : 'Collapse the driver card';
  $('pmin').setAttribute('aria-label', collapseLabel);
  $('pmin').dataset.tip = collapseLabel;
  $('opts').classList.toggle('hide', v === 'gp');
  renderPick();
  for (const k of VIEWS) { $('v-' + k).setAttribute('aria-pressed', k === v); $(BOX[k]).classList.toggle('hide', k !== v); }
  document.querySelector('.tv-only').classList.toggle('hide', v !== 'teams');
  document.querySelector('.dv-only').classList.toggle('hide', v !== 'drivers');
  $('q').parentElement.classList.toggle('hide', v !== 'teams' && v !== 'drivers');  // the other views have their own search and filters in the toolbar
  for (const el of document.querySelectorAll('.tb [data-view]')) el.classList.toggle('hide', el.dataset.view !== v);
  $('cmode').classList.toggle('hide', !['teams', 'drivers'].includes(v));

  $('decs').classList.toggle('hide', !['teams', 'events', 'seasons'].includes(v));
  RAIL.classList.toggle('hide', !['seasons', 'events'].includes(v));
  const box = $(BOX[v]);
  const render = () => {
    if (request !== viewRequest) return;
    redraw();
    box.removeAttribute('aria-busy');
    setHash();
    if (['seasons', 'events'].includes(v)) buildRail();
  };
  if (defer && (!box.firstElementChild || box.hasAttribute('aria-busy'))) {
    showLoading(box);
    afterPaint(render);
  } else render();
}
for (const k of VIEWS) $('v-' + k).onclick = () => setView(k, true);
/* ---------- year rail (Seasons, Events): click or drag to move through the years ---------- */
const RAIL = $('yrail');
function buildRail() {
  const ev = st.view === 'events' ? new Set([...$('ev').querySelectorAll('.evc')].map(x => +x.dataset.y)) : null;
  RAIL.innerHTML = '<b class="tr"></b><b class="pg"></b>' + years.map(y => `<i data-y="${y}" class="${y % 10 === 0 ? 'd' : ''}${ev && ev.has(y) ? ' e' : ''}" ><span>${y}</span></i>`).join('');
  syncRail();
}
function jumpYear(y) {
  if (st.view === 'seasons') goSeason(y);
  else if (st.view === 'events') {  // newest first: the first event in that year or earlier
    const el = [...$('ev').querySelectorAll('.evc')].find(x => +x.dataset.y <= y);
    if (el) $('ev').scrollTo({top: el.offsetTop - 8, behavior: 'auto'});
  }
}
function syncRail() {
  let y = null;
  if (st.view === 'seasons') { const top = $('sv').scrollTop + 30; for (const yy of years) { const el = $('season-' + yy); if (el && el.offsetTop <= top) y = yy; } y ??= Y1; }
  else if (st.view === 'events') { const top = $('ev').scrollTop + 30; for (const el of $('ev').querySelectorAll('.evc')) if (el.offsetTop <= top) y = +el.dataset.y; y ??= Y1; }
  for (const i of RAIL.querySelectorAll('.on')) i.classList.remove('on');
  const on = RAIL.querySelector(`[data-y="${y}"]`); if (on) on.classList.add('on');
  const pg = RAIL.querySelector('.pg'); if (pg && on) pg.style.height = Math.max(0, on.offsetTop + on.offsetHeight / 2 - 14) + 'px';
  // hide a decade label that would sit on top of the current year
  RAIL.classList.toggle('near', y % 10 !== 0);
  for (const i of RAIL.querySelectorAll('.d')) i.classList.toggle('keep', Math.abs(+i.dataset.y - y) > 2);
}
const railYear = e => { const r = RAIL.getBoundingClientRect(); const k = Math.floor((e.clientY - r.top - 8) / (r.height - 16) * years.length); return years[Math.max(0, Math.min(years.length - 1, k))]; };
let railDrag = false;
RAIL.addEventListener('pointerdown', e => { railDrag = true; RAIL.setPointerCapture(e.pointerId); jumpYear(railYear(e)); });
RAIL.addEventListener('pointermove', e => { if (railDrag) jumpYear(railYear(e)); });
RAIL.addEventListener('pointerup', () => { railDrag = false; });
$('sv').addEventListener('scroll', syncRail, {passive: true});
$('ev').addEventListener('scroll', syncRail, {passive: true});
// the drivers map drops first names and numbers on phones: redraw it when the window crosses that width, nothing else depends on it
PHONE.addEventListener('change', () => { drvKey = ''; if (st.view === 'drivers' || (st.view === 'teams' && !st.rail)) redraw(); });
// the year rail measures names in the page face: if it was still loading at the first draw, draw the map once more when it arrives
if (!document.fonts.check('700 13.5px "Titillium Web"')) document.fonts.load('700 13.5px "Titillium Web"').then(() => { if (st.view === 'teams') redraw(); });
function redraw() { hideTip(); hov = null; ({teams: drawTeams, drivers: drawDrivers, events: drawEvents, seasons: drawSeasons, gp: drawGP})[st.view](); }
// decade jump buttons
const decs = []; for (let d = Math.floor(Y0 / 10) * 10; d <= Y1; d += 10) decs.push(d);
$('decs').innerHTML = decs.map(d => `<button data-dec="${d}" data-tip="Jump to the ${d}s">${String(d).slice(2)}s</button>`).join('');
$('decs').onclick = e => {
  const b = e.target.closest('[data-dec]'); if (!b) return; const d = +b.dataset.dec;
  if (st.view === 'teams') $('tv').scrollTo({top: rowY(Math.min(d + 9, Y1)), behavior: 'smooth'});
  else if (st.view === 'events') { const h = [...document.querySelectorAll('#ev .dec')].find(x => x.dataset.dd == d); if (h) $('ev').scrollTo({top: h.offsetTop - 8, behavior: 'smooth'}); }
  else if (st.view === 'seasons') goSeason(Math.min(d + 9, Y1));
};
addEventListener('hashchange', () => route());
const h0 = hashRef();
if (byRef[h0] != null) { st.view = 'teams'; route(h0); }
else {
  setView(VIEWS.includes(h0) ? h0 : 'teams');
  try { if (!localStorage.getItem('f1help')) { localStorage.setItem('f1help', '1'); open(helpPanel()); } } catch (e) {}
}
$('startup-loading').remove();
document.querySelector('main').removeAttribute('aria-busy');
document.querySelector('.tb').inert = false;
}
