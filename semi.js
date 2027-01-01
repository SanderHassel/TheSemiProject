// The two screens of the Semi, drawn on canvases. One Semi object is one truck: it drives, learns roads, plans trips and charges.
// Layout, sizes, colours and words follow the Space Engineers scripts (512 by 512 units a screen).
(() => {
'use strict';
const WHITE = '#fff', GREY = '#808080', BLACK = '#000', PANEL = '#0a0a0a', EDGE = '#242424', DARK = '#282828', BLUE = '#1e6ee6', RED = '#e63232', GREEN = '#46f096', ORANGE = '#ffd650', YELLOW = '#f5be1e', ICON = '#bebebe';
const LOW = [GREY, '#9b7d00', '#af4600', '#be1e1e'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
const wrap = a => a - TAU * Math.round(a / TAU);
const cut = (s, n) => s.length <= n ? s : s.slice(0, n - 3) + '...';
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const two = n => String(n).padStart(2, '0');

// ---------- drawing ----------
class Pen {
  constructor(ctx) { this.c = ctx; }
  box(x, y, w, h, col) { this.c.fillStyle = col; this.c.fillRect(x - w / 2, y - h / 2, w, h); }
  dot(x, y, d, col) { this.c.fillStyle = col; this.c.beginPath(); this.c.arc(x, y, d / 2, 0, TAU); this.c.fill(); }
  ring(x, y, d, w, col) { this.c.strokeStyle = col; this.c.lineWidth = w; this.c.beginPath(); this.c.arc(x, y, d / 2, 0, TAU); this.c.stroke(); }
  text(s, x, y, size, col, al = 'left') { const c = this.c, px = size * 20.8; c.font = `500 ${px}px Inter, system-ui, sans-serif`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(s, x, y + px * 1.128); }
  line(a, b, w, col) { const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  path(pts, w, col) { if (pts.length < 2) return; const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
  poly(pts, col) { const c = this.c; c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.fill(); }
  tri(x, y, w, h, col, rot = 0) { const s = Math.sin(rot), k = Math.cos(rot), q = (u, v) => [x + u * k - v * s, y + u * s + v * k]; this.poly([q(0, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2)], col); }
  card(x, y, w, h, col = EDGE, fill = PANEL) { this.box(x + w / 2, y + h / 2, w, h, col); this.box(x + w / 2, y + h / 2, w - 2, h - 2, fill); }
  at(x, y, k, draw) { this.c.save(); this.c.translate(x, y); this.c.scale(k, k); draw(); this.c.restore(); }
  arrow(x, y, w, rot, col) { const h = w * 1.27, a = w / 2, s = Math.sin(rot), k = Math.cos(rot), q = (u, v) => [x + u * k - v * s, y + u * s + v * k]; this.poly([q(0, -h / 2), q(a, h / 2), q(0, h * .29), q(-a, h / 2)], col); }
  // a turn sign: 0 is straight on, 90 to the right, 180 a U-turn
  turn(x, y, size, deg) {
    const w = Math.max(3, size / 9);
    if (Math.abs(deg) >= 170) {
      const sd = deg < 0 ? -1 : 1, r = size * .2, top = y - size * .1, p = [[x - sd * r, y + size * .44]];
      for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; p.push([x - sd * r * Math.cos(a), top - r * Math.sin(a)]); }
      p.push([x + sd * r, y + size * .2]); this.c.save(); this.path(p, w, WHITE); this.c.restore(); this.tri(x + sd * r, y + size * .25, size * .36, size * .3, WHITE, Math.PI); return;
    }
    const a = deg * Math.PI / 180, l = size * .42, e = [x + Math.sin(a) * l, y - Math.cos(a) * l];
    this.path([[x, y + size * .44], [x, y], e], w, WHITE); this.tri(e[0] + Math.sin(a) * size * .1, e[1] - Math.cos(a) * size * .1, size * .36, size * .3, WHITE, a);
  }
  battery(x, y, pct, col) { const f = clamp(pct / 100, 0, 1); this.box(x, y, 20, 10, GREY); this.box(x, y, 18, 8, PANEL); this.box(x - 8 + 8 * f, y, 16 * f, 6, col); this.box(x + 11, y, 2, 4, GREY); }
}

// the tractor from above, as rectangles: x, y (two signs), width, height, shade
const TRUCK = "&##&$'m##&$'%#$*$'j#$)&'&#%)%'&#',$'9#'G$$g#',$'&#(/&'6#($$#7#(K$$_#($$#d#(/&'3#)%$#5#)O$$a#)%$#2#*+$$:#*E$'\\#*+$$)#+,$'2#+*$$9#+G$']#+*$$d#+,$'-#,($'2#,)$$8#,I$'^#,)$$d#,($'/#-&&'2#-'$$6#-M$'`#-'$$d#-&$'2#.&$$5#.O$'a#.&$$d#.%%'2#/%$$4#/Q$'b#/%$$f#/$$$.#0$%$/#0[$'g#0$%$/#1;$'G#1+$#O#1;$'-#2%$$/#20$'<#2A$#Z#20$'g#2%$$,#3&%$/#3-$'9#3G$#]#3-$'g#3&%$/#4,%'8#4I%#^#4,%'+#5'$$g#5'$$*#6'-$.#6,&'7#6K&#_#6,&'h#6',$.#9+&'6#9M&#`#9+&'%#<($'.#<*%'5#<O%#a#<*&'l#<($'$#=)<'l#=)<'.#>)%'4#>P$#4#?Q%#b#?*%'i#?&.$*#@&-$-#@*$'-#A)&'3#AS&#c#A)&'-#D(&'2#DU&#d#D(&'-#G'&'1#GW%#e#G'%'1#IX$#f#I&$'*#J%.$,#J'%'0#JY%#f#J'&'j#J%-$,#L&&'/#LZ$#/#M[%#g#M&%',#O%&'.#O]&#h#O%&',#R$&'-#R_&#i#R$%'i#T%$'k#T$0$*#U$-$+#U%$'-#U`$#j#U$)'%#V($'+#V$(',#Va(#l#V($'+#[c)#*#_$$'*#`$%$+#ad$#*#be)#)#hg(#(#mi&#'#pk'#&#tm&#%#wn$#%#xo'#$#|q&##$%s)##$+7$#7$+K$&_$+7$##$,4$#4$,Q$&b$,4$##$-2$#2$-U$&d$-2$##$.0$#0$.Y$&f$.0$##$/-$#-$/_$&i$/-$##$07$&7$0K$%_$07$&#$15$&5$1O$%a$15$&#$23$&3$2S$%c$23$&#$31$&1$3W$%e$3$$'f$30$&#$4.$&.$4]$%h$4.$&*$5e0%*$B4$%;$B.$'F$B&$%I$B','M$B&$%P$B.$'[$B4$%&$C+$';$C/*'G$C%*%M$C%*%O$C/*'h$C+$'%$D-$'g$D-$'$$E/.'f$E/.'7$J2$'F$J&$%M$J&$%P$J2$'2$K2$'A$K7$%U$K2$'1$L0$'>$L=$%X$L0$'1$M'$'9$M.$'G$M%-%I$M'-'M$M&-%R$M.$'a$M'$'1$N6%'R$N2''b$N&%'$$PC&'b$P3%'R$RC$'$$S/-'1$S6&'R$S6&'f$S/-'5$V2$'R$V2$'7$W0$'G$W$$%H$W)$'N$W$$%R$W0$':$X-$'G$X+)'R$X-$';$Y,$'R$Y,$':$Z-%'R$Z-&'9$\\.&'$$].$'R$].%'g$].$'%$^,$'F$^-$'h$^+$'8$_I%'&$a+$'8$a4$'I$a'$%M$a4$'h$a+$'%$b-$'7$b&$';$b0$'H$b)$%N$b0$'\\$b&%'g$b-$'$$c/+'7$c%%';$c/''G$c+'%O$c/''f$c/+']$d%$'6$e&$']$e&$'6$f%$'^$f%$'5$g&$';$g0$'H$g)$%N$g0$'^$g&$'2$h%$'5$h7$'I$h'$%M$h7$'b$h%$'2$iU$'1$jW$'$$kC''G$k+('R$kC%'R$m2&'b$m3%'$$o2&'4$o3$'c$o2&'4$pP%'$$r8%':$r.$'E$r$$%F$r-''P$r$$%Q$r.$']$r8%';$s,.'D$s%&%P$s%&%R$s,.'$$t0$'4$t($']$t'$'e$t0$'$$u/)'f$u/)'D$v&$%G$v%$'I$v''%M$v%$'O$v&$%D$w'(%H$w$('M$w$('N$w'(%I$z$%%J$z%%'L$z$%%$${.$'g${.$'%$|,$'D$|1%%h$|,$'*%$=$'D%$&$%G%$%$'I%$'$%M%$%$'O%$&$%R%$=$'*%%7$'B%%%$'D%%%$%F%%-$'P%%%$%R%%%$'W%%8$'*%&3$';%&C%'\\%&3$'*%'2$']%'2$'B%(5$'E%)%$'O%)%$'", SHADE = ['#bebebe', '#6e6e6e', '#464646', '#181818', '#222222'], RIDE = "90517171C1116281C2215391B34144:2A461C52236;2A761:841B8419951C9218:61C:114;:12<<12=K11>53;>B1;?327@31B@31H@311A416A53<A21AA53GA537D31BD31HD31";
let truckPic;
const truck = () => {
  if (truckPic) return truckPic;
  const K = 8, c = document.createElement('canvas'); c.width = 90 * K; c.height = 190 * K; const x = c.getContext('2d'), n = i => TRUCK.charCodeAt(i) - 35;
  for (let i = 0; i + 5 < TRUCK.length; i += 6) { x.fillStyle = SHADE[n(i + 5)]; x.fillRect(n(i) * K, (n(i + 1) * 90 + n(i + 2)) * K, n(i + 3) * K, n(i + 4) * K); }
  return truckPic = { c, K };
};
const TRAILER = [126,128,123,128,120,128,117,128,113,128,110,128,107,128,104,128,98,128,93,128,87,128,81,128,75,127,69,126,62,123,54,120,45,112,37,103,28,89,21,73,14,55,10,39,6,23,3,13];

// the trailer lies over the chassis like light: its own grey plus what is under it, dimmed. It fades out towards the back
let trailerPic;
const trailer = () => { if (trailerPic) return trailerPic; const c = document.createElement('canvas'), h = 24 * 74; c.width = 4; c.height = h; const x = c.getContext('2d'); for (let i = 0; i < 24; i++) { const v = TRAILER[i * 2], a = TRAILER[i * 2 + 1], q = Math.round(255 * v / a); x.fillStyle = `rgba(${q},${q},${q},${a / 255})`; x.fillRect(0, i * 74, 4, 74); } return trailerPic = c; };

// ---------- words and numbers, written the way the scripts write them ----------
const km = m => m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m', soon = m => m < 15 ? 'Now' : km(m);
const perKm = v => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' kWh/km', kwh = v => v >= 10000 ? (v / 1000).toFixed(2) + ' MWh' : v.toFixed(1) + ' kWh';
const kw = v => v >= 1000 ? (v / 1000).toFixed(1) + ' MW' : v.toFixed(0) + ' kW', mins = s => { const m = Math.floor(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ':' + two(m % 60) + ' hr'; };
const turnWord = d => { const a = Math.abs(d), s = d > 0 ? 'right' : 'left'; return a >= 170 ? 'Make a U-turn' : a < 60 ? 'Slight ' + s : a < 135 ? 'Turn ' + s : 'Sharp ' + s; };
const hhmm = s => two(Math.floor(s / 3600) % 24) + ':' + two(Math.floor(s / 60) % 60);

// ---------- roads ----------
// a smooth line through a few points, one point about every `step` metres
const smooth = (p, step) => {
  const o = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(2, Math.round(dist(b, c) / step));
    for (let j = 0; j < n; j++) { const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([f(0), f(1)]); }
  }
  o.push(p[p.length - 1].slice()); return o;
};
const lengths = p => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + dist(p[i - 1], p[i])); return l; };

// pieces of a long line, each with the circle it lies in, so that only the pieces near the picture are worked out
const PARTS = new WeakMap(), parts = pts => { let q = PARTS.get(pts); if (!q) { q = []; for (let i = 0; i < pts.length - 1; i += 40) { const e = Math.min(pts.length - 1, i + 40); let a = 1e12, b = 1e12, c = -1e12, d = -1e12; for (let j = i; j <= e; j++) { a = Math.min(a, pts[j][0]); c = Math.max(c, pts[j][0]); b = Math.min(b, pts[j][1]); d = Math.max(d, pts[j][1]); } q.push([i, e, (a + c) / 2, (b + d) / 2, Math.hypot(c - a, d - b) / 2]); } PARTS.set(pts, q); } return q; };

class World {
  constructor(roads, places, kph = 70) { this.nodes = []; this.ways = []; this.kph = kph; this.places = places.map(p => ({ stalls: 4, busy: 0, ...p })); roads.forEach(r => this.add(r.pts || r, r)); }
  node(p) { let i = this.nodes.findIndex(n => dist(n, p) < 3); if (i < 0) { i = this.nodes.length; this.nodes.push(p.slice()); } return i; }
  add(pts, o = {}) { const l = lengths(pts); this.ways.push({ pts, l, len: l[l.length - 1], a: this.node(pts[0]), b: this.node(pts[pts.length - 1]), kph: o.kph || this.kph, uses: o.uses === undefined ? 4 : o.uses, name: o.name }); }
  place(n) { const q = n.trim().toLowerCase(); return this.places.find(p => p.name.toLowerCase() === q); }
  // the nearest spot on any road
  near(p) {
    let best = null;
    this.ways.forEach((w, k) => { for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L, 0, 1), x = a[0] + dx * t, y = a[1] + dy * t, d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (!best || d < best.d) best = { d, k, m: w.l[i - 1] + Math.sqrt(L) * t, p: [x, y] }; } });
    if (best) best.d = Math.sqrt(best.d); return best;
  }
  piece(k, m0, m1) { const w = this.ways[k], back = m1 < m0, lo = Math.min(m0, m1), hi = Math.max(m0, m1), at = m => { let i = 1; while (i < w.l.length - 1 && w.l[i] < m) i++; const t = (m - w.l[i - 1]) / (w.l[i] - w.l[i - 1] || 1); return [w.pts[i - 1][0] + (w.pts[i][0] - w.pts[i - 1][0]) * t, w.pts[i - 1][1] + (w.pts[i][1] - w.pts[i - 1][1]) * t]; }; const o = [at(lo)]; for (let i = 0; i < w.pts.length; i++) if (w.l[i] > lo + .5 && w.l[i] < hi - .5) o.push(w.pts[i]); o.push(at(hi)); return back ? o.reverse() : o; }
  // the fastest way from a spot to a spot; roads in `avoid` cost more, which finds the other way round
  route(from, to, avoid) {
    const A = this.near(from), B = this.near(to); if (!A || !B) return null;
    const cost = (k, m) => m / (this.ways[k].kph / 3.6) * (avoid && avoid.has(k) ? 2.6 : 1), D = this.nodes.map(() => 1e12), via = [], done = new Set();
    const wa = this.ways[A.k], wb = this.ways[B.k]; D[wa.a] = cost(A.k, A.m); via[wa.a] = null; const e = cost(A.k, wa.len - A.m); if (e < D[wa.b]) { D[wa.b] = e; via[wa.b] = null; }
    for (;;) { let n = -1; D.forEach((d, i) => { if (!done.has(i) && d < 1e12 && (n < 0 || d < D[n])) n = i; }); if (n < 0) break; done.add(n);
      this.ways.forEach((w, k) => { const o = w.a === n ? w.b : w.b === n ? w.a : -1; if (o < 0) return; const d = D[n] + cost(k, w.len); if (d < D[o]) { D[o] = d; via[o] = [n, k]; } }); }
    const ea = D[wb.a] + cost(B.k, B.m), eb = D[wb.b] + cost(B.k, wb.len - B.m); let end = ea <= eb ? wb.a : wb.b, parts = [], used = new Set([A.k, B.k]), joints = [];
    if (A.k === B.k && cost(A.k, Math.abs(A.m - B.m)) <= Math.min(ea, eb)) parts = [[A.k, A.m, B.m]];
    else { parts.unshift([B.k, end === wb.a ? 0 : wb.len, B.m]); while (via[end]) { const [p, k] = via[end], w = this.ways[k]; parts.unshift(w.a === p ? [k, 0, w.len] : [k, w.len, 0]); used.add(k); end = p; } parts.unshift([A.k, A.m, end === wa.a ? 0 : wa.len]); }
    const pts = []; let sec = 0;
    parts.forEach(([k, a, b]) => { if (Math.abs(a - b) < .5) return; sec += Math.abs(a - b) / (this.ways[k].kph / 3.6); const q = this.piece(k, a, b); if (pts.length) { joints.push(pts.length - 1); q.shift(); } pts.push(...q); });
    if (pts.length < 2) pts.push(A.p, B.p);
    const l = lengths(pts), L = l[l.length - 1], at = m => { let i = 1; while (i < l.length - 1 && l[i] < m) i++; const t = (m - l[i - 1]) / (l[i] - l[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
    const turns = joints.map(i => { const m = l[i], h = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), p = at(m); return { m, deg: wrap(h(p, at(Math.min(L, m + 45))) - h(at(Math.max(0, m - 45)), p)) * 180 / Math.PI }; }).filter(t => Math.abs(t.deg) >= 35);
    return { pts, l, len: L, sec, turns, used };
  }
}

// the local map around the base, traced from the roads of the simulated drives: metres, north is up
const LOCAL = () => {
  const P = (...a) => smooth(a.map(([x, y]) => [(x - 512) * 9.8, (660 - y) * 9.8]), 18), J1 = [477, 563], J2 = [508, 440], J3 = [425, 270], J4 = [684, 270], SC = [698, 356];
  return { roads: [
    { pts: P([512, 660], [511, 628], [497, 592], J1), uses: 7 }, { pts: P(J1, [471, 525], [476, 490], [496, 460], J2), uses: 7 },
    { pts: P(J2, [506, 408], [494, 368], [468, 332], [440, 300], J3), uses: 4, kph: 62 }, { pts: P(J3, [414, 228], [404, 183]), uses: 4, kph: 62 },
    { pts: P(J3, [455, 241], [490, 225], [520, 232], [550, 242], [580, 233], [612, 221], [645, 238], J4), uses: 3, kph: 62 },
    { pts: P(J2, [530, 431], [560, 425], [585, 433], [612, 446], [645, 440], [675, 418], [692, 385], SC), uses: 7 }, { pts: P(SC, [697, 332], [687, 302], J4), uses: 7 },
    { pts: P(J4, [699, 236], [721, 206], [727, 165], [726, 118]), uses: 7 }, { pts: P(J1, [455, 572], [425, 579], [398, 565], [370, 542], [340, 544], [315, 549], [293, 528], [268, 490]), uses: 4, kph: 62 }],
    places: [['Base', 512, 660], ['Iron Mine', 404, 183], ['Gold Mine', 268, 490], ['Terminal', 726, 118], ['Supercharger', 698, 356, true]].map(([name, x, y, charger]) => ({ name, pos: [(x - 512) * 9.8, (660 - y) * 9.8], charger: !!charger, busy: charger ? 1 : 0 })) };
};

// ---------- the truck ----------
const PULL = [[0, 3.05], [20, 2.97], [34, 1.84], [45, 1.52], [60, 1.42], [90, 1.3]], ALONE = [[0, 2.15], [20, 2.12], [40, 1.85], [70, 1.3], [120, .8]];
const HEIGHT = { dang: [-.25, -.2], slam: [-.15, -.1], dump: [.1, -.1], tow: [0, -.32] }, MODES = ['dang', 'slam', 'dump'];
const ZOOM = [500, 1000, 2000, 5000, 10000], sign = v => (v < 0 ? '-' : '+') + Math.abs(v).toFixed(2);

class Semi {
  constructor(world, o = {}) {
    this.w = world; this.pos = [0, 0]; this.dir = 0; this.v = 0; this.clock = 14 * 3600 + 2400; this.t = 0;
    this.cap = 900; this.kwh = 720; this.mass = 155; this.tractor = 40; this.trailer = true; this.rated = 3.5; this.limit = 90;
    this.park = true; this.hold = 0; this.gear = 'P'; this.ride = 'slam'; this.hill = true; this.hillOn = false; this.tow = false; this.cruise = 0; this.tda = false; this.tdaT = 0; this.eda = 0; this.tdaKw = 0; this.acc = 0; this.grade = 0;
    this.head = true; this.light = { on: false, t: 0, res: 'Passed' }; this.brakeT = { on: false, t: 0, res: 'Passed' }; this.doors = { left: false, right: false }; this.showKm = false; this.chargeLimit = 100; this.ch = null;
    this.keys = { w: 0, s: 0, a: 0, d: 0, space: 0 }; this.steer = 0; this.auto = null;
    this.app = 'nav'; this.service = ''; this.notes = []; this.orient = 0; this.zoom = 1; this.manualZoom = false; this.swipe = 0; this.minArrival = 10; this.nav = null; this.arrived = null; this.seenKw = [0, 0];
    this.view = null; this.hist = []; this.acc2 = [0, 0]; this.trip = { km: 0, kwh: 0, s: 0 }; this.since = { km: 0, kwh: 0, s: 0 }; this.life = { km: 0, kwh: 0, s: 0 }; this.lifeHist = []; this.trail = [];
    Object.assign(this, o);
  }
  get pct() { return this.kwh / this.cap * 100; }
  get kph() { return Math.abs(this.v) * 3.6; }
  get range() { return Math.max(0, this.kwh / this.rated); }
  note(title, detail = '', kind = 'i') { if (this.notes.some(n => n.title === title && n.detail === detail)) return; this.notes.push({ title, detail, kind, t: kind === 'i' ? 4 : 6 }); }

  // ----- driving -----
  // ordinary: full consumption is worked out as the script does it, so 155 t costs 3.5 kWh a kilometre on the flat
  pull() { const v = Math.abs(this.v), k = 155 / this.mass; return Math.min(1.25, clamp(1.05 - .032 * v, .22, 1.05) * k); }
  // full throttle with a driver behind the wheel, as measured in the game: at 155 t 2.91 m/s2 from 0 to 30 km/h and 1.56 from 30 to 60, the tractor alone 2.10 from 0 to 30. The rest is not measured yet
  thrust() { const q = this.trailer ? PULL : ALONE, v = Math.abs(this.v) * 3.6; let i = 1; while (i < q.length - 1 && v > q[i][0]) i++; const a = q[i - 1], b = q[i]; return (a[1] + (b[1] - a[1]) * Math.min(1, (v - a[0]) / (b[0] - a[0]))) * (this.trailer ? Math.min(1.1, 155 / this.mass) : 1); }
  // lets go of the trailer, or takes it again: weight, rating, range, speed limit and the trip follow
  hitch() {
    this.trailer = !this.trailer; if (this.trailer) { this.mass = this.full || 155; this.rated = 2 + 1.5 * (this.mass - this.tractor) / 115; } else { this.full = this.mass; this.mass = this.tractor; this.rated = 2; }
    const lim = this.trailer ? Math.min(90, this.limit) : this.limit; if (this.cruise > lim) this.cruise = lim; this.note(this.trailer ? 'Trailer attached' : 'Trailer released', `Speed ${this.trailer ? 'limited to' : 'limit'} ${lim} km/h`); this.noReplan = false;
    const n = this.nav; if (n && n.state !== 'calc') { const q = this.plan(n.dest, n.state === 'look'); if (q && !q.look) { q.state = 'go'; q.re = 2; } }
  }
  step(dt) {
    if (this.zoomT > 0 && (this.zoomT -= dt) <= 0) { this.zoom = 1; this.manualZoom = false; }
    if (this.nav) this.hadNav = true; else if (this.hadNav) { this.hadNav = false; this.noBar = false; } // bar:off lasts for the trip
    this.t += dt; this.clock += dt; if (this.notes.length && (this.notes[0].t -= dt) <= 0) this.notes.shift();
    const before = this.v, k = this.keys, was = this.pos;
    if (this.auto) this.follow(dt); else this.manual(dt);
    this.acc += ((this.v - before) / Math.max(dt, 1e-4) * (this.v < 0 ? -1 : 1) - this.acc) * Math.min(1, dt * 2.5);
    const d = dist(was, this.pos), climbing = this.slope(), v = Math.abs(this.v); this.grade += (climbing - this.grade) * Math.min(1, dt * 2);
    // power: rolling, speeding up and climbing. Nothing comes back from braking
    // the rating is what a whole drive costs, with its starts and hills. So with a driver, rolling along takes less than the rating and speeding up or climbing takes up to the rating: the average of a drive ends a little below it
    const roll = this.rated * (this.extra || 1) * v * 3.6; let need = v < .05 ? 0 : this.auto ? roll : roll * .88; const [push, climb] = this.auto ? [.08, .8] : [.05, .1];
    if (v > .05 && this.acc > .03) need += this.mass * this.acc * v * push; if (this.grade > .2) need += this.mass * 9.81 * this.grade / 100 * v * climb; if (!this.auto) need = Math.min(need, roll);
    if (v > .05 && this.acc < -.12) need = 0; need = Math.min(800, need); if (this.testKw) need = this.testKw;
    // what the screen shows with a driver: the drive units give all they have until the speed is reached, and then what it takes to keep it
    let show = need; const key = this.keys, drives = !this.auto && !this.park && !this.testKw && !this.tow;
    if (drives) {
      const back = key.s && !key.w && this.v < .2, ask = this.halt || key.space ? 0 : key.w ? +key.w : back ? +key.s : this.cruise && !key.s ? 1 : 0, goal = back ? 20 : key.w || !this.cruise ? (this.trailer ? Math.min(90, this.limit) : this.limit) : this.cruise;
      this.full = ask > 0 && goal / 3.6 - v > (this.full ? .15 : .8); show = !ask ? 0 : this.full ? 800 * ask : Math.max(need, roll * .88);
    } else this.full = false;
    const why = this.gear === 'R' || (this.full && this.trailer) || (this.auto && this.acc > .25 && this.trailer) || (v > 1 && v * 3.6 < 40 && (this.auto || this.full)) || this.grade > 5 || this.testKw > 0; if (why) { this.tda = true; this.tdaT = 0; } else if (this.tda && (this.tdaT += dt) > 2) this.tda = false; if (this.park && !this.testKw) this.tda = false;
    const split = Math.min(400, this.tda ? show / 2 : show), ease = Math.min(1, dt * 6); this.eda += (split - this.eda) * ease; this.tdaKw += ((this.tda ? Math.min(400, show / 2) : 0) - this.tdaKw) * ease; if (this.eda < 1) this.eda = 0; if (this.tdaKw < 1) this.tdaKw = 0;
    const used = (need + (this.ch ? 0 : v > .1 ? 0 : this.auto ? 12 : 43)) * dt / 3600; // 43 kW parked and awake; while driving it is part of the rating
    this.kwh = Math.max(0, this.kwh - used);
    if (d > 0 || v > .1) for (const q of [this.trip, this.since, this.life]) { q.km += d / 1000; q.kwh += used; q.s += dt; }
    this.acc2[0] += d / 1000; this.acc2[1] += used; if (this.acc2[0] >= .2) { this.hist.push(this.acc2[1] / this.acc2[0]); this.acc2 = [0, 0]; if (this.hist.length > 1500) this.hist.shift(); }
    // on the road, or off it: what was driven off the road becomes a road when a place is saved
    if (d > 0) { const L = this.trail[this.trail.length - 1]; if (!L || dist(L, this.pos) > 18) { this.trail.push(this.pos.slice()); if (this.trail.length > 900) this.trail.shift(); } }
    if (this.light.on) { this.light.t += dt; if (this.light.t >= 24) { this.light.on = false; this.light.res = 'Passed'; } }
    this.testKw = 0; if (this.brakeT.on) { const q = this.brakeT.t += dt; if (q < 2 || (q > 2.5 && q < 4.5)) this.testKw = 620; if (q >= 4.5) { this.brakeT.on = false; this.brakeT.res = 'Passed'; this.note('Brake test passed', 'Held - moved 1 cm'); } }
    for (const q of ['left', 'right']) if (this.doors[q] && this.kph > 20) { this.doors[q] = false; }
    this.charge(dt); this.guide(dt);
  }
  slope() { const h = this.w.height; if (!h) return 0; const s = Math.sin(this.dir), c = Math.cos(this.dir), [x, y] = this.pos; return (h(x + s * 15, y + c * 15) - h(x - s * 15, y - c * 15)) / 30 * 100; }
  manual(dt) {
    const k = this.keys, max = (this.trailer ? Math.min(90, this.limit) : this.limit) / 3.6, still = Math.abs(this.v) < .14;
    if ((k.w || k.s || k.space) && this.ch) this.cmd('charge:stop');
    if (k.space || k.s || this.halt) this.cruise = 0;
    // hold the brake at a standstill for three seconds: the parking brake
    if (((k.space && !this.park) || k.holdPark) && still) { this.hold += dt; if (this.hold >= 3 && !this.latched) { this.latched = true; this.park = !this.park; this.hold = 0; this.v = 0; if (!this.park) this.hillOn = false; } } else { this.hold = 0; this.latched = false; }
    if (this.latched) this.hold = 0;
    if (this.park) { this.v = 0; this.gear = 'P'; this.cruise = 0; return; }
    const g = this.grade / 100 * 9.81 * .35; let a = 0;
    if (this.hill && !k.w && !k.s && !this.rest && !this.halt && still && Math.abs(this.grade) >= 2) this.hillOn = true; if (k.w || k.s || this.park) this.hillOn = false;
    if (this.halt && still) { this.halt = false; this.v = 0; this.park = true; this.acc = 0; return; }
    if (this.halt) a = -Math.sign(this.v) * 6; else if (k.space || this.rest) a = -Math.sign(this.v) * (this.rest ? 1.6 : 2.6);
    else if (k.w) a = this.v < -.2 ? 2.2 : this.v < max ? this.thrust() * k.w - g : 0;
    else if (k.s) a = this.v > .2 ? -2.2 * k.s : this.v > -20 / 3.6 ? -.6 : 0;
    else if (this.cruise) a = clamp((this.cruise / 3.6 - this.v) * .6, -1.2, this.thrust() - g);
    else if (!this.hillOn) a = -Math.sign(this.v) * (still ? 2 : .16) - (still && Math.abs(this.grade) < 2 ? 0 : g * .6);
    const n = this.v + a * dt; this.v = (this.halt || (!k.w && !k.s && !this.cruise)) && this.v * n < 0 ? 0 : n; if (this.hillOn) this.v = 0; if (!k.w && !k.s && !this.cruise && Math.abs(this.v) < .05) this.v = 0;
    this.v = clamp(this.v, -20 / 3.6, Math.max(max, this.v - 2 * dt));
    this.gear = this.tow ? 'N' : this.v < -.1 || (k.s && still) ? 'R' : this.v > .1 || k.w || this.gear !== 'R' ? 'D' : 'R';
    // steering: a tight lock when slow, a little when fast
    const lock = .62 / (1 + (this.v / 8) ** 2), want = (+k.d - +k.a) * lock; this.steer += clamp(want - this.steer, -dt * 1.1, dt * 1.1); this.dir = wrap(this.dir + this.v / 7.5 * Math.tan(this.steer) * dt);
    this.pos = [this.pos[0] + Math.sin(this.dir) * this.v * dt, this.pos[1] + Math.cos(this.dir) * this.v * dt];
  }
  // a driver for the films: along a line of points at a wanted speed, slower through bends
  drive(pts, o = {}) { const l = lengths(pts); this.auto = { pts, l, len: l[l.length - 1], s: 0, kph: 84, stop: true, ...o }; this.pos = this.along(this.auto, this.auto.s); }
  along(a, m) { const { l, pts } = a; let i = a.i || 1; if (l[i - 1] > m) i = 1; while (i < l.length - 1 && l[i] < m) i++; a.i = i; const t = (m - l[i - 1]) / (l[i] - l[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; }
  follow(dt) {
    const a = this.auto; if (this.park) { this.v = 0; this.gear = 'P'; return; } this.gear = 'D';
    const P = m => { const b = { l: a.l, pts: a.pts }; return this.along(b, clamp(m, 0, a.len)); }, H = (x, y) => Math.atan2(y[0] - x[0], y[1] - x[1]);
    let want = (typeof a.kph === 'function' ? a.kph(a.s) : a.kph) / 3.6; for (const ah of [12, 30, 55, 85]) { const p = P(a.s + ah - 12), q = P(a.s + ah), r = P(a.s + ah + 12), bend = Math.abs(wrap(H(q, r) - H(p, q))) / 12; if (bend > .002) want = Math.min(want, Math.sqrt(Math.max(9, 1.15 / bend) + 2 * 1.1 * Math.max(0, ah - 12))); }
    if (a.stop) want = Math.min(want, Math.sqrt(Math.max(0, 2 * (a.dec || .75) * (a.len - a.s - .3))));
    this.v += clamp(want - this.v, -2.4 * dt, (a.pull || this.pull()) * dt); if (this.v < .04 && want < .04) this.v = 0;
    a.s = Math.min(a.len, a.s + this.v * dt); this.pos = this.along(a, a.s); this.dir = a.len - a.s > 1 ? H(P(a.s - 4), P(a.s + 4)) : this.dir; if (a.len - a.s < .5) this.v = 0;
  }

  // ----- charging -----
  charge(dt) {
    const c = this.ch; if (!c) return; c.t += dt;
    if (c.t < 3) { c.kw = 0; return; }
    const to = this.stopPct || this.chargeLimit, was = this.kwh; c.kw = Math.min(3600, 3600 * clamp((c.t - 3) / 1.2, .05, 1)); this.kwh = Math.min(this.cap, this.kwh + c.kw * dt / 3600 * (this.chargeSpeed || 1)); this.clock += dt * ((this.chargeSpeed || 1) - 1); c.add += this.kwh - was;
    if (this.pct >= to - .05) { const trip = this.stopPct; this.ch = null; this.stopPct = 0; if (trip && this.nav) { this.note('Charged for the trip', `${Math.round(this.pct)}% - on to ${this.nav.dest.name}`); this.plan(this.nav.dest, true); } else this.note('Charge complete', `${Math.round(this.pct)}%`); }
  }
  charger() { return this.w.places.find(p => p.charger && dist(p.pos, this.pos) < 120); }

  // ----- navigation -----
  use(m) { return m / 1000 * this.rated; }
  // plans a trip: the road, another road, and a Supercharger when the battery would be under the minimum on arrival
  plan(dest, look) {
    const n = this.nav = { dest, state: 'calc', t: 0, look, stop: null }; this.arrived = null; this.app = 'nav'; this.stopPct = 0; this.manualZoom = false;
    const R = this.w.route(this.pos, dest.pos); if (!R) { this.nav = null; this.note('Navigation', 'No known road'); return; }
    let legs = [R], stop = null, alt = null; const end = this.pct - this.use(R.len) / this.cap * 100;
    if (end < this.minArrival && !dest.charger) {
      const all = this.w.places.filter(p => p.charger && (!p.stalls || p.busy < p.stalls) && dist(p.pos, this.pos) > 150).map(p => { const a = this.w.route(this.pos, p.pos), b = this.w.route(p.pos, dest.pos), at = this.pct - this.use(a.len) / this.cap * 100, to = Math.min(100, Math.round(this.use(b.len) / this.cap * 100 + this.minArrival + 3)), wait = Math.max(0, to - at) / 100 * this.cap / 3600 * 3600; return { p, a, b, at, to, wait, sec: a.sec + b.sec + wait }; }).filter(c => c.at > 5).sort((x, y) => x.sec - y.sec);
      if (all[0]) { const c = all[0]; legs = [c.a, c.b]; stop = { place: c.p, to: c.to, wait: c.wait, at: c.at }; if (all[1]) alt = { pts: all[1].a.pts.concat(all[1].b.pts), sec: all[1].sec }; n.total = c.sec; }
    } else { const q = this.w.route(this.pos, dest.pos, R.used); if (q && q.sec > R.sec * 1.02 && q.sec < R.sec * 1.6) alt = q; n.total = R.sec; }
    Object.assign(n, { legs, stop, alt, leg: 0, s: 0, off: 0 }); n.endPct = stop ? stop.to - this.use(legs[1].len) / this.cap * 100 : end; return n;
  }
  get goal() { const n = this.nav; return n && (n.stop && n.leg === 0 ? n.stop.place : n.dest); }
  get R() { return this.nav && this.nav.legs[this.nav.leg]; }
  // what the trip card shows: always the place the truck is on its way to right now
  eta() { const n = this.nav, r = this.R, left = Math.max(0, r.len - n.s), f = left / r.len; return { left, sec: r.sec * f, pct: this.pct - this.use(left) * (this.tripUse || 1) / this.cap * 100, done: 1 - f }; }
  turn() { const n = this.nav; return n ? this.R.turns.filter(t => t.m > n.s - (Math.abs(t.deg) > 170 ? 5 : 4)) : []; }
  guide(dt) {
    const n = this.nav; if (this.arrived && (this.arrived.t -= dt) <= 0) this.arrived = null; if (!n) return; n.t += dt;
    if (n.state === 'calc') { if (n.t > (n.calc || 1.1)) { n.state = n.look ? 'look' : 'go'; n.t = 0; } }
    else if (n.state === 'look' && n.t > (n.lookT || 6.5)) { n.state = 'go'; n.t = 0; }
    const r = this.R; let best = 1e9, at = n.s, x = null;
    let i0 = Math.min(r.pts.length - 1, Math.max(1, n.i || 1)); while (i0 > 1 && r.l[i0 - 1] >= n.s - 150) i0--;
    for (let i = i0; i < r.pts.length && r.l[i - 1] <= n.s + 500; i++) { if (r.l[i] < n.s - 150) continue; const a = r.pts[i - 1], b = r.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = clamp(((this.pos[0] - a[0]) * dx + (this.pos[1] - a[1]) * dy) / L, 0, 1), q = [a[0] + dx * t, a[1] + dy * t], d = dist(q, this.pos); if (d < best - .01) { best = d; at = r.l[i - 1] + Math.sqrt(L) * t; x = q; n.i = i; } }
    n.s = at; n.x = x; n.gap = best;
    const g = this.goal;
    if (n.state === 'go') {
      if (dist(this.pos, g.pos) < 100 && Math.abs(this.v) < .9 && (!this.auto || Math.abs(this.v) < .05)) {
        if (n.stop && n.leg === 0) { this.stopPct = n.stop.to; n.leg1 = true; } else { this.arrived = { name: g.name, pct: Math.round(this.pct), t: 12 }; this.nav = null; return; }
      }
      if (best > 50 && !this.auto) { if ((n.off += dt) > 3) { const q = this.plan(n.dest, false); if (q) { q.state = 'go'; q.re = 2; } return; } } else n.off = 0;
      if (n.re > 0) n.re -= dt;
      if (!n.stop && !n.dest.charger && !this.noReplan && this.eta().pct < this.minArrival - 2 && this.w.places.some(p => p.charger)) { this.note('Low charge at arrival', 'Finding a Supercharger stop', '!'); this.plan(n.dest, true); this.nav.low = true; if (!this.nav.stop) this.noReplan = true; }
    }
  }

  // ----- commands: the same words as in the truck -----
  cmd(line) {
    const [g, a = '', ...rest] = line.trim().split(':').map(s => s.trim()), A = a.toLowerCase(), c = rest.join(':'), key = g.toLowerCase() + ':' + A, num = parseFloat(a), W = this.w;
    switch (g.toLowerCase()) {
      case 'nav': return this.navCmd(a, A, c);
      case 'bar': if (A === 'swipe') { this.swipe = (this.swipe + 1) % 5; this.noBar = false; return 'The small card shows its next page'; } if (A === 'on' || A === 'off') { this.noBar = A === 'off'; return 'Small card ' + A; } break;
      case 'ride': { const m = A === 'next' ? MODES[(MODES.indexOf(this.ride) + 1) % 3] : A; if (HEIGHT[m]) { this.ride = m; return `Ride height: ${m[0].toUpperCase() + m.slice(1)}`; } break; }
      case 'speed': if (num > 0) { this.limit = num; return `Speed limit ${num} km/h${this.trailer && num > 90 ? ', but 90 with a trailer' : ''}`; } break;
      case 'charge':
        if (num > 0) { this.chargeLimit = clamp(num, 50, 100); return `Charge limit ${this.chargeLimit} %`; }
        if (A === 'up' || A === 'down') { this.chargeLimit = clamp(this.chargeLimit + (A === 'up' ? 5 : -5), 50, 100); return `Charge limit ${this.chargeLimit} %`; }
        if (A === 'stop' || (A === 'toggle' && this.ch)) { if (!this.ch) return 'Not charging'; this.ch = null; if (this.stopPct && this.nav) { this.stopPct = 0; this.plan(this.nav.dest, true); } return 'Charging stopped'; }
        if (A === 'start' || A === 'toggle') { if (!this.charger()) { this.note("Can't charge", 'Park at a Supercharger first', '!'); return 'Drive to a Supercharger first: nav:charger shows the way'; } if (Math.abs(this.v) > .3) return 'Stop first'; if (this.pct >= (this.stopPct || this.chargeLimit)) { this.note('Charge limit reached', `Already at ${this.pct.toFixed(0)}%`); return 'Already at the charge limit'; } this.ch = { t: 0, kw: 0, add: 0 }; this.v = 0; this.park = true; this.since = { km: 0, kwh: 0, s: 0 }; return 'Connecting to the charger'; } break;
      case 'lights': if (A === 'test') { if (this.light.on) { this.light = { on: false, t: 0, res: 'Stopped' }; return 'Light test stopped'; } this.light = { on: true, t: 0, res: '' }; this.note('Light test', 'Walk around the truck - each side blinks in turn'); return 'Each side of the truck blinks in turn'; } break;
      case 'brake': if (A === 'test') { if (!this.park || Math.abs(this.v) > .1) { this.note('Brake test', 'Stop and set the parking brake first'); return 'Stop and set the parking brake first'; } this.brakeT = { on: true, t: 0, res: '' }; return 'The drive wheels push against the parking brake'; } break;
      case 'assist':
        if (A === 'hillhold') { this.hill = !this.hill; this.hillOn = false; return 'Hill Hold ' + (this.hill ? 'on: it holds the truck on grades of 2 % or more' : 'off'); }
        if (A === 'cruise') {
          const max = this.trailer ? Math.min(90, this.limit) : this.limit;
          if (c === '+' || c === '-') { if (!this.cruise) return 'Cruise is off'; const q = Math.round(this.cruise) / 5; this.cruise = clamp(5 * (c === '+' ? Math.floor(q) + 1 : Math.ceil(q) - 1), 20, max); return `Cruise ${this.cruise} km/h`; }
          if (this.cruise && !c) { this.cruise = 0; return 'Cruise off'; } const v = c ? parseFloat(c) : Math.round(this.kph);
          if (this.park || this.v * 3.6 < 20 || !(v >= 20)) { this.note('Cruise control', 'From 20 km/h, driving forward'); return 'Cruise works from 20 km/h, driving forward'; } this.cruise = Math.min(v, max); return `Cruise ${this.cruise} km/h`;
        } break;
      case 'door': if (A === 'left' || A === 'right') { this.doors[A] = !this.doors[A]; return `${A === 'left' ? 'Left' : 'Right'} door ${this.doors[A] ? 'open' : 'closed'}`; } break;
      case 'display': if (A === 'range') { this.showKm = !this.showKm; return this.showKm ? 'Battery shows range' : 'Battery shows percent'; } break;
      case 'app': if (A === 'energy') { this.app = this.app === 'energy' ? 'nav' : 'energy'; if (this.service === 'battery') this.service = ''; return this.app === 'energy' ? 'Energy app' : 'Navigation'; } if (A === 'trips') { this.app = 'trips'; return 'Trips'; } if (A === 'nav' || A === 'close') { this.app = 'nav'; return 'Navigation'; } break;
      case 'service': if (A === 'home' || A === 'battery') { this.service = A; return A === 'home' ? 'Service mode' : 'Service mode: high voltage'; } if (A === 'off') { this.service = ''; return 'Service mode off'; } break;
      case 'tow': if (A === 'mode') { if (!this.tow && this.ch) { this.note('Tow Mode', 'Unplug the charger first'); return 'Unplug the charger first'; } this.tow = !this.tow; if (this.tow) { this.park = false; this.cruise = 0; this.v = 0; this.note('Tow Mode on', 'The wheels roll freely - the truck can roll away', '!'); } else this.park = true; return 'Tow Mode ' + (this.tow ? 'on: front axle up, wheels free' : 'off'); } break;
      case 'trip': if (A === 'drive' || A === 'all') { this.trip = { km: 0, kwh: 0, s: 0 }; if (A === 'all') this.since = { km: 0, kwh: 0, s: 0 }; return 'Current Drive reset'; } break;
      case 'lowpower': case 'energy': case 'power': case 'range': case 'weight': case 'network': case 'sleep': case 'system': return 'That one works in the truck, but not in this demo';
    }
    this.note('Unknown command', line.trim()); return 'Unknown command';
  }
  navCmd(a, A, c) {
    const W = this.w;
    if (A === 'stop') { if (!this.nav) return 'No trip to cancel'; this.nav = null; this.stopPct = 0; return 'Navigation ended: the trip is cancelled'; }
    if (A === 'orientation') { this.orient = (this.orient + 1) % 3; this.app = 'nav'; return ['Heading up', 'North up', 'Route overview'][this.orient]; }
    if (A === 'in' || A === 'out') { this.zoom = clamp(this.zoom + (A === 'in' ? -1 : 1), 0, 4); this.manualZoom = true; this.zoomT = 10; this.app = 'nav'; return `The map is ${km(ZOOM[this.zoom])} wide`; }
    if (A === 'privacy') { this.priv = c ? c === 'on' : !this.priv; return this.priv ? 'Privacy on: new roads stay on this truck' : 'Privacy off: roads shared with other Semis'; }
    if (A === 'min') { this.minArrival = clamp(parseFloat(c) || 10, 0, 90); return `Minimum arrival charge ${this.minArrival} %`; }
    if (A === 'save' || (A === 'charger' && c)) {
      if (!c) return 'Give it a name: nav:save:New Mine'; const old = W.place(c); if (old) W.places.splice(W.places.indexOf(old), 1); W.places.push({ name: c, pos: this.pos.slice(), charger: A === 'charger', stalls: 4, busy: 0 }); const r = this.newRoad(); return `Saved ${c}${r ? '. The way you drove is a road now' : ''}`;
    }
    if (A === 'remove') { const p = W.place(c); if (p) { W.places.splice(W.places.indexOf(p), 1); return 'Removed ' + p.name; } return 'No place called ' + c; }
    if (['track', 'clear', 'reset', 'shareplaces', 'chargerhere', ''].includes(A)) return 'That one works in the truck, but not in this demo';
    let d = A === 'charger' ? W.places.filter(p => p.charger).sort((x, y) => dist(x.pos, this.pos) - dist(y.pos, this.pos))[0] : W.place(a);
    if (!d) { this.note('Navigation', `No place called ${a}`); return `No place called ${a}. Try ${W.places.slice(0, 3).map(p => p.name).join(', ')}`; }
    if (dist(d.pos, this.pos) < 60) { this.note('Navigation', `You are at ${d.name}`); return `You are already at ${d.name}`; }
    this.plan(d, true); return `Planning the way to ${d.name}. nav:stop cancels the trip.`;
  }
  // what was driven since the truck left the known roads becomes a road, joined to them where it left
  newRoad() {
    const t = this.trail.concat([this.pos.slice()]); let i = t.length - 1; while (i > 0 && this.w.near(t[i]).d > 30) i--; const q = t.slice(i); if (q.length < 3 || lengths(q).pop() < 60) return false;
    const n = this.w.near(q[0]), w = this.w.ways[n.k]; q[0] = n.p;
    if (n.m > 5 && n.m < w.len - 5) { this.w.ways.splice(n.k, 1); this.w.add(this.slice(w, 0, n.m), w); this.w.add(this.slice(w, n.m, w.len), w); }
    const s = [q[0]]; for (const p of q) if (dist(p, s[s.length - 1]) > 70) s.push(p); s.push(q[q.length - 1]); this.w.add(smooth(s, 18), { uses: 1, kph: 45 }); this.trail = [this.pos.slice()]; return true;
  }
  slice(w, a, b) { const t = new World([], []); t.ways = [w]; return t.piece(0, a, b); }

  drawSleep(ctx, f) { const p = new Pen(ctx); p.box(256, 256, 512, 512, `rgba(0,0,0,${f})`); if (f < 1) return; p.text('Sleep mode activated', 256, 222, .9, WHITE, 'center'); p.text('Interact to wake up the Semi', 256, 258, .55, GREY, 'center'); }

  // ---------- left screen ----------
  drawLeft(ctx) {
    const p = new Pen(ctx), B = this.trailer, rest = ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 512, 512); ctx.clip(); p.box(256, 256, 512, 512, BLACK);
    if (this.service) { p.box(256, 256, 512, 512, '#7d0000'); p.box(256, 260, 496, 488, BLACK); p.text('SERVICE MODE', 20, 1, .42, WHITE); p.text('VIN SEMI01L0001', 492, 1, .42, WHITE, 'right'); ctx.translate(12, 16); ctx.scale(488 / 512, 488 / 512); }
    const cS = .9 / 5.2, top = (B ? 281.6 : 256) - (B ? 1800 : 972) * cS / 2, T = truck(), src = (x1, y1, x2, y2, c) => p.box(383 + (x1 + x2) / 2 * cS, top + (y1 + y2) / 2 * cS, (x2 - x1) * cS, (y2 - y1) * cS, c);
    ctx.drawImage(T.c, 383, top, 90 * .9, 190 * .9);
    const sup = clamp((this.eda + this.tdaKw) / 800, 0, 1);
    for (let k = 0; k < 32; k++) { const a = -Math.PI / 2 + k * Math.PI / 16; ctx.save(); ctx.translate(44 + Math.cos(a) * 20, 40 + Math.sin(a) * 20); ctx.rotate(a + Math.PI / 2); p.box(0, 0, 4.5, 4, k < sup * 32 ? BLUE : DARK); ctx.restore(); }
    p.text(Math.round(sup * 100) + '%', 44, 29, .5, WHITE, 'center'); p.text('Supply', 44, 44, .3, GREY, 'center');
    const unit = (y, name, v, on) => { p.text(name, 76, y, .42, GREY); p.box(181, y + 7, 154, 6, DARK); const f = clamp(v / 400, 0, 1); if (f > 0) p.box(104 + 77 * f, y + 7, 154 * f, 6, BLUE); p.text(on ? kw(v) : 'Off', 326, y, .42, on ? WHITE : GREY, 'right'); };
    unit(21, 'EDA', this.eda, true); unit(43, 'TDA', this.tdaKw, this.tda);
    const bar = (x, y, w, f) => { p.box(x + w / 2, y, w, 6, DARK); f = clamp(f, 0, 1); if (f > 0) p.box(x + w * f / 2, y, w * f, 6, '#003c7d'); };
    const icon = (k, x, y) => { const ring = d => { p.dot(x, y, d, ICON); p.dot(x, y, d - 4, PANEL); }; if (!k) { ring(26); p.box(x, y + 8, 7, 12, PANEL); p.dot(x, y, 8, ICON); return; } ring(32); p.box(x, y - 12, 20, 10, PANEL); p.box(x, y + 12, 20, 10, PANEL); ring(22); if (k === 1) { p.dot(x, y - 2, 8, ICON); p.dot(x, y - 2, 4, PANEL); p.box(x - 2, y - 2, 4, 8, PANEL); p.box(x - 1, y - 5, 2, 2, ICON); p.box(x - 1, y + 1, 2, 2, ICON); p.box(x - 3, y, 2, 12, ICON); } else { p.box(x - 3, y, 2, 12, ICON); p.box(x + 3, y, 2, 12, ICON); p.box(x, y, 6, 2, ICON); } };
    const tile = (y, k, name, val, col, small) => { p.box(91.5, y + 39, 151, 78, this.hover === name ? '#16181b' : PANEL); if (this.look === name) { const g = p.c; g.strokeStyle = WHITE; g.lineWidth = 2; g.strokeRect(17, y + 1, 149, 76); } icon(k, 38, y + 39); p.text(name, 60, y + 12, .45, GREY); p.text(val, 60, y + 27, .65, col); p.text(small, 60, y + 55, .35, GREY); };
    tile(72, 0, 'Latch', B ? 'Latched' : 'Unlatched', B ? GREEN : WHITE, this.latchHold > 0 ? '' : B ? 'Max 90 km/h' : 'No trailer'); if (this.latchHold > 0) bar(60, 134, 96, this.latchHold / 3);
    if (this.tow) tile(158, 1, 'Tow Mode', 'On', ORANGE, 'tow:mode ends it'); else { tile(158, 1, 'Parking Brake', this.park ? 'Engaged' : 'Released', this.park ? GREEN : WHITE, this.park || this.hold > 0 ? '' : 'Hold brake 3 s'); if (this.hold > 0) bar(60, 220, 96, this.hold / 3); }
    tile(244, 2, 'Hill Hold', !this.hill ? 'Off' : this.hillOn ? 'Active' : 'Inactive', !this.hill ? GREY : this.hillOn ? GREEN : WHITE, !this.hill ? 'assist:hillhold' : this.hillOn ? 'W or S releases' : 'On 2%+ grades');
    p.box(250.5, 111, 151, 78, PANEL); if (this.hover === 'Light Test') p.box(213, 111, 74, 78, '#16181b'); if (this.hover === 'Brake Test') p.box(288, 111, 74, 78, '#16181b'); p.box(250.5, 111, 1, 50, DARK); p.text('Light Test', 213, 84, .4, GREY, 'center'); p.text('Brake Test', 288, 84, .4, GREY, 'center');
    const test = (x, s, c, f) => { p.text(s, x, 102, .55, c, 'center'); if (f >= 0) bar(x - 30, 134, 60, f); }, L = this.light, K = this.brakeT, side = ['Front', 'Right', 'Left', 'Rear'][Math.min(3, Math.floor(L.t / 6))];
    if (L.on) test(213, side, WHITE, L.t / 24); else test(213, L.res, L.res === 'Passed' ? GREEN : WHITE, -1); if (K.on) test(288, 'Testing', WHITE, K.t / 4.5); else test(288, K.res, GREEN, -1);
    p.box(250.5, 240, 151, 164, PANEL); for (let i = 0; i < RIDE.length; i += 4) { const n = j => RIDE.charCodeAt(i + j) - 48; p.box(183 + n(0) + n(2) / 2, 166 + n(1) + n(3) / 2, n(2), n(3), ICON); } p.text('Suspension', 218, 168, .45, GREY);
    const on = MODES.indexOf(this.ride); MODES.forEach((m, i) => { const y = 216 + i * 40, h = HEIGHT[m]; if (i === on) p.box(250.5, y, 139, 36, '#003c7d'); else if (this.hover === m) p.box(250.5, y, 139, 36, '#16181b'); else if (i > 0 && i - 1 !== on) p.box(250.5, y - 20, 127, 1, DARK); p.text(m[0].toUpperCase() + m.slice(1), 187, y - 10, .6, WHITE); p.text(`R ${sign(h[0])} F ${sign(i === on && this.tow ? 0 : h[1])}`, 314, y - 5, .33, i === on ? WHITE : GREY, 'right'); });
    for (const q of [[171, 330, 310, 1], [171, 496, 310, 1], [16, 413, 1, 166], [326, 413, 1, 166], [176, 413, 1, 166]]) p.box(...q, '#404040');
    p.text('Tires', 26, 338, .45, GREY); p.text('Axles', 186, 338, .45, GREY); p.text('estimated', 316, 340, .33, GREY, 'right'); p.box(96, 356, 140, 1, DARK); p.box(251, 356, 130, 1, DARK);
    const ax = !B ? [13.3, 13.3, 13.3] : this.mass < 120 ? [6.9, 26.2, 26.2] : [7.6, 24.8, 24.8]; ['Steer', 'Front Drive', 'Rear Drive'].forEach((s, i) => { const y = 364 + i * 44; p.text(s, 96, y, .36, GREY, 'center'); p.text('OK', 26, y + 12, .5, WHITE); p.text('OK', 166, y + 12, .5, WHITE, 'right'); p.text(s, 251, y, .36, GREY, 'center'); p.text(ax[i].toFixed(1) + ' t', 251, y + 12, .5, WHITE, 'center'); });
    if (B) ctx.drawImage(trailer(), 383, top + 612 * cS, 416 * cS, 24 * 49.5 * cS);
    const blink = this.light.t % 1 < .5; if (!L.on ? this.head && !this.ch : blink && side !== 'Rear') src(side === 'Right' && L.on ? 207 : 110, 16, side === 'Left' && L.on ? 207 : 304, 26, WHITE);
    const rear = L.on ? (side === 'Rear' && blink ? '#e62828' : '') : this.gear === 'R' ? WHITE : !this.park && (this.keys.s || this.keys.space || this.halt || this.acc < -.25) && Math.abs(this.v) > .1 || this.hold > 0 ? '#e62828' : '#7d0000'; if (rear) src(162, 958, 253, 968, rear);
    if (B) { p.dot(383 + 208 * cS, top + 812 * cS, 44 * cS, GREEN); p.dot(383 + 208 * cS, top + 812 * cS, 24 * cS, '#181818'); }
    this.cabTop = top; if (this.hover === 'doorL' || this.hover === 'doorR') p.ring(this.hover === 'doorL' ? 389 : 449, top + 56, 24, 1.5, GREY);
    this.pin = [383 + 208 * cS, top + 812 * cS]; if (this.hover === 'Latch') p.ring(...this.pin, 24, 1.5, GREY); if (this.latchHold > 0) { const c = p.c; c.strokeStyle = WHITE; c.lineWidth = 3; c.lineCap = 'butt'; c.beginPath(); c.arc(...this.pin, 12, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(this.latchHold / 3, 0, 1)); c.stroke(); }
    this.corner(p);
    const dl = this.doors.left, dr = this.doors.right; if (!this.park && (dl || dr)) { const two = dl && dr; p.card(334, 233, 170, 46, '#404040', '#222'); p.tri(358, 256, 26, 22, YELLOW); p.text('!', 358, 248, .45, BLACK, 'center'); p.text(two ? 'Doors open' : 'Door open', 380, 237, .55, WHITE); p.text('Closes at 20 km/h', 380, 258, .42, GREY); }
    for (const [q, x] of [['left', -46], ['right', 418]]) if (this.doors[q]) src(x, 300, x + 44, 318, '#9aa0a6');
    if (B) { p.text('Trailer Power', 346, 454, .4, GREY); p.text('0 kWh', 346, 471, .45, WHITE); p.text((this.mass - this.tractor).toFixed(1) + ' t', 492, 471, .45, WHITE, 'right'); }
    ctx.restore();
  }
  // gear, battery, speed and limit, or the charge while it charges
  corner(p) {
    const s = this.showKm ? Math.round(this.range) + ' km' : Math.round(this.pct) + '%', k = 16 / 11, x = 504 - s.length * 8 - 26, w = 22 * k * this.pct / 100, lv = this.pct < 5 ? 3 : this.pct < 10 ? 2 : this.pct < 20 ? 1 : 0;
    p.text(s, 504, 10, .5, WHITE, 'right'); p.box(x, 18, 26 * k, 11 * k, WHITE); p.box(x, 18, 24 * k, 9 * k, BLACK); p.box(x - 11 * k + w / 2, 18, w, 7 * k, this.ch && this.ch.t > 3 ? '#007d00' : LOW[lv]); p.box(x + 14 * k, 18, 2 * k, 5 * k, WHITE);
    ['P', 'R', 'N', 'D'].forEach((g, i) => p.text(g, x + i * 15 - 74, 10, .5, this.gear === g ? WHITE : GREY, 'center'));
    if (this.ch) { const c = this.ch, to = this.stopPct || this.chargeLimit; if (c.t < 3) { p.text('Connecting...', 504, 30, .5, WHITE, 'right'); p.text('Connecting ports', 504, 48, .4, GREY, 'right'); return; }
      p.text('Charging', 504, 30, .5, '#007d00', 'right'); p.text(Math.max(1, Math.ceil((to - this.pct) / 100 * this.cap / 3600 * 60)) + ' min', 504, 47, .8, WHITE, 'right'); p.text('remaining', 504, 72, .4, GREY, 'right'); p.text(`${kw(c.kw)}   +${c.add.toFixed(0)} kWh`, 504, 87, .4, GREY, 'right');
      p.box(429, 105, 150, 6, DARK); const f = this.pct / 100; p.box(354 + 75 * f, 105, 150 * f, 6, '#003c7d'); p.box(354 + 1.5 * to, 105, 2, 10, WHITE); p.text(`Limit ${Math.round(to)}%`, 354, 111, .4, GREY); p.text(`+${(c.add / this.rated).toFixed(0)} km`, 504, 111, .4, GREY, 'right'); return; }
    p.text(String(Math.round(this.kph)), 504, 26, 2, WHITE, 'right'); p.text('km/h', 504, 90, .5, GREY, 'right');
    const lim = this.gear === 'R' ? 20 : this.trailer ? Math.min(90, this.limit) : this.limit; p.box(488, 129, 32, 41, WHITE); p.box(488, 129, 29, 38, BLACK); p.box(488, 129, 26, 35, WHITE); p.text('SPEED', 488, 113, .25, BLACK, 'center'); p.text('LIMIT', 488, 121, .25, BLACK, 'center'); p.text(String(lim), 488, 128, .5, BLACK, 'center');
    if (this.cruise) { p.text(String(Math.round(this.cruise)), 488, 153, .75, BLUE, 'center'); p.text('MAX', 488, 175, .33, BLUE, 'center'); }
    const n = this.nav; if (n && n.state !== 'calc') { const t = this.turn()[0], m = t ? t.m - n.s : this.R.len - n.s; p.card(336, 34, 86, 72); p.text(soon(Math.max(0, m)), 379, 38, .45, WHITE, 'center'); p.turn(379, 68, 20, t ? t.deg : 0); p.text((t ? turnWord(t.deg) : 'to ' + this.goal.name).slice(0, 13), 379, 86, .32, GREY, 'center'); }
  }

  // ---------- right screen ----------
  drawRight(ctx, dt = 1 / 30) {
    const p = new Pen(ctx); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 512, 512); ctx.clip(); p.box(256, 256, 512, 512, BLACK);
    if (this.service && this.app === 'nav') { p.box(256, 256, 512, 512, '#7d0000'); p.box(256, 260, 496, 488, BLACK); p.text('SERVICE MODE', 20, 1, .42, WHITE); p.text('VIN SEMI01L0001', 492, 1, .42, WHITE, 'right'); ctx.translate(12, 16); ctx.scale(488 / 512, 488 / 512); this.service === 'home' ? this.drawService(p) : this.drawVolt(p); }
    else if (this.ch) this.drawCharge(p); else if (this.app === 'energy') this.drawEnergy(p); else if (this.app === 'trips') this.drawTrips(p); else this.drawMap(p, dt);
    if ((this.app !== 'nav' || this.ch || this.service) && this.notes[0]) { const n = this.notes[0]; p.card(16, 56, 480, 46, '#404040', '#222'); this.badge(p, n, 40, 79, 1); p.text(n.title, 62, n.detail ? 60 : 70, .55, WHITE); p.text(cut(n.detail, 63), 62, 81, .42, GREY); }
    ctx.restore();
  }
  badge(p, n, x, y, k) { if (n.kind === 'i') { p.dot(x, y, 22 * k, BLUE); p.text('i', x, y - 10 * k, .48 * k, WHITE, 'center'); } else { p.tri(x, y, 26 * k, 22 * k, YELLOW); p.text('!', x, y - 8 * k, .45 * k, BLACK, 'center'); } }
  drawMap(p, dt) {
    const n = this.nav, look = n && n.state !== 'go' && n.look, calc = n && n.state === 'calc', R = this.R, mode = look ? 2 : this.orient, up = mode === 0 ? this.dir : 0;
    // the arrow sits on the route while it is close to it
    let me = this.eye || this.pos; const V = this.view || (this.view = { up, w: ZOOM[this.zoom], ox: 0, oy: 0, cx: 256, cy: 280, snap: 0 }); const snap = n && n.state === 'go' && n.x && n.gap < 35 ? 1 : 0; V.snap = Math.abs(snap - V.snap) < .002 ? snap : V.snap + (snap - V.snap) * Math.min(1, dt * 4); if (n && n.x) me = [me[0] + (n.x[0] - me[0]) * V.snap, me[1] + (n.x[1] - me[1]) * V.snap];
    // the small card on the right is away: the scale goes there, and a route may use the room
    const free = look || !n || this.noBar;
    let w = this.manualZoom || !n ? ZOOM[this.zoom] : (() => { const t = this.turn()[0], m = t ? t.m - n.s : 1e9; return Math.min(clamp(400 + Math.abs(this.v) * 36, 400, 1400), Math.max(300, m * 3)); })(), ox = 0, oy = 0, cx = 256, cy = mode === 0 ? 330 : 280;
    V.up = Math.abs(wrap(up - V.up)) < 3e-4 ? up : wrap(V.up + wrap(up - V.up) * (1 - Math.exp(-dt * 2.6)));
    const S = Math.sin(V.up), C = Math.cos(V.up), flat = q => { const x = q[0] - me[0], y = q[1] - me[1]; return [x * C - y * S, x * S + y * C]; };
    if ((mode === 2 && n && !calc) || (look && !calc)) { let x0 = 0, x1 = 0, y0 = 0, y1 = 0; const all = [R.pts, ...(n.legs[1] && n.leg === 0 ? [n.legs[1].pts] : []), ...(look && n.alt ? [n.alt.pts] : [])]; for (const q of all) { const st = Math.max(1, Math.floor(q.length / 150)); for (let i = 0; i < q.length; i += st) { const a = flat(q[i]); x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); } } const X = Math.max(100, x1 - x0), Y = Math.max(100, y1 - y0), H = free ? 398 : 318, a = Math.min(234 / X, H / Y), b = look ? 0 : Math.min(480 / X, 210 / Y); w = 512 / (Math.max(a, b) * .86); ox = (x0 + x1) / 2; oy = (y0 + y1) / 2; cx = b > a ? 256 : 379; cy = b > a ? 275 : 66 + H / 2; }
    const there = Math.abs(w / V.w - 1) < 4e-4 && Math.hypot(ox - V.ox, oy - V.oy) < w * 2e-4 && Math.hypot(cx - V.cx, cy - V.cy) < .1, jump = this.cutView || there ? 1 : 1 - Math.exp(-dt * 2.4), z = Math.exp(Math.log(w / V.w) * jump); this.cutView = false; V.ox = (V.ox / V.w + (ox / w - V.ox / V.w) * jump) * V.w * z; V.oy = (V.oy / V.w + (oy / w - V.oy / V.w) * jump) * V.w * z; V.w *= z; V.cx += (cx - V.cx) * jump; V.cy += (cy - V.cy) * jump; if (jump === 1 && !there) V.up = up;
    const k = 512 / V.w, At = q => { const a = flat(q); return [V.cx + (a[0] - V.ox) * k, V.cy - (a[1] - V.oy) * k]; }; this.screenAt = At;
    // a line of points, thinned to what the screen can show, so it stays smooth at every zoom
    const run = (pts, wd, col, from, to) => { const o = []; let L = null, inside = false; for (let i = from; i <= to; i++) { const q = At(pts[i]); if (L && i < to && (q[0] - L[0]) ** 2 + (q[1] - L[1]) ** 2 < 6) continue; o.push(q); L = q; if (q[0] > -60 && q[0] < 572 && q[1] > -60 && q[1] < 572) inside = true; } if (o.length > 1 && (inside || V.w < 3000)) p.path(o, wd, col); };
    const far = V.w * .85 + Math.hypot(V.ox, V.oy), line = (pts, wd, col, from = 0) => { if (pts.length < 90) return run(pts, wd, col, from, pts.length - 1); let a = -1, b = -1; for (const q of parts(pts)) { if (q[1] <= from) continue; if (Math.hypot(q[2] - me[0], q[3] - me[1]) - q[4] < far) { if (a < 0) a = Math.max(from, q[0]); b = q[1]; } else if (a >= 0) { run(pts, wd, col, a, b); a = -1; } } if (a >= 0) run(pts, wd, col, a, b); };
    for (const r of this.w.ways) { const u = Math.min(1, r.uses / 10) * 45; line(r.pts, 3 + u / 15, `rgb(${55 + u | 0},${57 + u | 0},${62 + u | 0})`); }
    if (look && !calc && n.alt) line(n.alt.pts, 6, '#6e7076');
    if (n && !calc && n.legs[1] && n.leg === 0 && (look || mode === 2)) line(n.legs[1].pts, 6, '#224ea5');
    if (n && !(calc && n.look)) { if (look) line(R.pts, 6, BLUE); else { const i = Math.min(R.pts.length - 1, n.i || 1), near = [me, ...R.pts.slice(i, i + 40)]; run(near, 6, BLUE, 0, near.length - 1); if (i + 39 < R.pts.length - 1) line(R.pts, 6, BLUE, i + 39); } }
    const m0 = At(me), boxes = [[m0[0] - 16, m0[1] - 16, m0[0] + 16, m0[1] + 16], ...(free ? [[364, 468, 500, 494]] : [])], goal = this.goal, seen = []; this.spots = []; if (look) boxes.push([0, 0, 256, 300], [0, 385, 256, 512]);
    for (const pass of [0, 1, 2]) for (const q of this.w.places) { const isGoal = q === goal; if (pass !== (isGoal ? 2 : q.charger ? 1 : 0)) continue; const a = At(q.pos); if (a[0] < -40 || a[0] > 552 || a[1] < -40 || a[1] > 552) continue; seen.push([q, a]); this.spots.push([q, a]); const r = isGoal ? 12 : 7; boxes.push([a[0] - r, a[1] - r, a[0] + r, a[1] + r]); if (isGoal) { p.dot(...a, 24, RED); p.dot(...a, 9, WHITE); } else { p.dot(...a, 16, BLACK); p.dot(...a, 14, q.charger ? RED : WHITE); } }
    for (const [q, a] of seen.reverse()) { const r = q === goal ? 12 : 7, s = cut(q.name, 18), st = q.charger && q.stalls ? `${q.stalls - q.busy}/${q.stalls} free` : '', tw = Math.max(s.length * 7.6, st.length * 6.4) + 10, th = st ? 31 : 19; for (let i = 0; i < 4; i++) { const x = i === 0 ? a[0] + r + 3 : i === 1 ? a[0] - r - 3 - tw : a[0] - tw / 2, y = i < 2 ? a[1] - th / 2 : i === 2 ? a[1] + r + 3 : a[1] - r - 3 - th; if (x < 0 || x + tw > 512 || boxes.some(b => x < b[2] && x + tw > b[0] && y < b[3] && y + th > b[1])) continue; boxes.push([x, y, x + tw, y + th]); p.box(x + tw / 2, y + th / 2, tw, th, 'rgba(0,0,0,.75)'); p.text(s, x + 5, y + 1, .38, '#d2d2d2'); if (st) p.text(st, x + 5, y + 16, .32, GREEN); break; } }
    const mk = this.eye ? At(this.pos) : m0; p.arrow(mk[0], mk[1], 22, wrap(this.dir - V.up), RED);
    // which way the map is turned
    p.card(452, 18, 44, 44); if (this.hover === 'orient') p.card(452, 18, 44, 44, '#5a6068', '#16181b');
    if (mode === 0) { p.arrow(474, 43, 11, 0, WHITE); ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].forEach((s, i) => { const a = wrap(i * Math.PI / 4 - V.up); if (Math.abs(a) < 1.25) p.text(s, 474 + Math.sin(a) * 15, 35 - Math.cos(a) * 15, .3, GREY, 'center'); }); }
    else if (mode === 1) { p.tri(474, 32, 8, 6, WHITE); p.text('N', 474, 35, .5, WHITE, 'center'); }
    else { const q = [[465, 48]]; for (let i = 0; i < 18; i++) { const sd = i < 9 ? -1 : 1, a = Math.PI * (i % 9) / 8; q.push([474 + sd * 4.5 - 4.5 * Math.cos(a), 40 + sd * (2 + 4.5 * Math.sin(a))]); } q.push([483, 32]); p.path(q, 2.5, WHITE); p.dot(465, 48, 5, WHITE); p.dot(483, 32, 5, WHITE); }
    p.text(hhmm(this.clock), 24, 26, .6, WHITE);
    if (look) this.drawLook(p, At, boxes); else if (n) this.drawGuide(p); else {
      if (!this.noBar && !this.arrived) this.drawCard(p, 12); p.card(16, 50, 236, 36, this.hover === 'search' ? '#5a6068' : EDGE); p.ring(36, 66, 12.5, 2.5, GREY); p.line([41, 71], [46, 76.5], 3, GREY); p.text('Type nav:Destination', 54, 59, .45, GREY); if (this.priv) p.text('Privacy on - roads not shared', 24, 94, .38, GREY);
    }
    if (free) { const q = V.w / 4, m = 10 ** Math.floor(Math.log10(q)), u = m * (q / m >= 5 ? 5 : q / m >= 2 ? 2 : 1), l = u * k; p.box(496 - l / 2, 490, l, 2, GREY); p.text(u >= 1000 ? u / 1000 + ' km' : u + ' m', 496, 470, .38, GREY, 'right'); }
    if (this.arrived) { const a = this.arrived; p.card(16, 400, 300, 96); p.dot(42, 426, 28, GREEN); p.path([[36, 426], [40.5, 431], [49, 420]], 3, WHITE); p.text('You have arrived', 66, 412, .65, WHITE); p.text(a.name, 30, 446, .5, GREY); p.text(`Trip complete - ${a.pct}% battery`, 30, 470, .4, GREY); }
    const note = this.notes[0]; if (note) { const words = note.detail ? note.detail.split(' ') : [], L = []; for (const q of words) { if (L.length && (L[L.length - 1] + ' ' + q).length < 32) L[L.length - 1] += ' ' + q; else L.push(q); } const h = 28 + L.length * 15, y = (this.arrived ? 392 : n && n.stop && n.leg === 0 && !look ? 340 : 384) - h; p.card(12, y, 240, h, '#404040', '#222'); this.badge(p, note, 32, y + 14, .73); p.text(cut(note.title, 28), 48, y + 7, .42, WHITE); L.forEach((q, i) => p.text(q, 48, y + 23 + i * 15, .38, GREY)); }
  }
  // the preview: where it goes, what it costs, and the other way
  drawLook(p, At, boxes) {
    const n = this.nav, R = this.R, legs = n.legs; p.at(0, 40, 1, () => {
      if (n.state === 'calc') { p.card(16, 16, 236, 104); p.text('Calculating route', 30, 28, .5, WHITE); const c = p.c, a = this.t * 6; c.strokeStyle = GREY; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.arc(228, 38, 8, a, a + 4.9); c.stroke(); p.box(134, 62, 208, 1, EDGE); p.dot(42, 90, 20, WHITE); p.dot(42, 90, 8, PANEL); p.text(cut(n.dest.name, 18), 62, 72, .5, WHITE); p.text(km(dist(this.pos, n.dest.pos)) + ' away', 62, 94, .36, GREY); return; }
      const turns = R.turns, stops = n.stop && n.leg === 0 ? [[n.stop.place, n.stop.at, legs[0].sec, `${Math.max(1, Math.ceil(n.stop.wait / 60))} min to ${n.stop.to}%`], [n.dest, n.endPct, n.total, '']] : [[n.dest, n.endPct, n.total, '']], rows = clamp(turns.length, 0, Math.floor(((this.notes[0] ? 166 : 226) - stops.length * 40) / 32)); let y = 82;
      p.card(16, 16, 236, 66 + rows * 32 + stops.length * 40 + 26); p.turn(46, 46, 40, 0); p.text(km(turns[0] ? turns[0].m : R.len), 76, 22, .8, WHITE); p.text(cut('toward ' + this.goal.name, 20), 78, 52, .38, GREY);
      for (let i = 0; i < rows; i++, y += 32) { p.box(134, y - 8, 208, 1, EDGE); p.turn(36, y + 9, 18, turns[i].deg); p.text(turnWord(turns[i].deg), 54, y, .4, WHITE); p.text(km((turns[i + 1] ? turns[i + 1].m : R.len) - turns[i].m), 240, y, .4, GREY, 'right'); }
      for (const [q, pct, sec, extra] of stops) { p.box(134, y - 8, 208, 1, EDGE); p.dot(36, y + 8, 14, extra ? RED : WHITE); if (!extra) p.dot(36, y + 8, 5, PANEL); p.text(cut(q.name, extra ? 12 : 16), 54, y, .4, WHITE); if (extra && q.stalls) p.text(`${q.stalls - q.busy}/${q.stalls} free`, 202, y + 3, .3, GREEN, 'right'); p.text(hhmm(this.clock + sec), 240, y, .4, GREY, 'right'); const c = pct < 5 ? LOW[3] : pct < 10 ? LOW[2] : pct < 20 ? '#b49200' : WHITE; p.battery(64, y + 25, pct, c); p.text(Math.max(0, Math.round(pct)) + '%', 80, y + 18, .36, c); if (extra) p.text(extra, 240, y + 18, .34, GREY, 'right'); y += 40; }
      p.box(134, y - 8, 208, 1, EDGE); p.text(`Starting in ${Math.ceil(Math.max(0, (n.lookT || 6.5) - n.t))} s - nav:stop cancels`, 30, y - 2, .34, GREY);
    });
    this.drawTrip(p); if (n.state === 'calc') return;
    const tag = (pts, other, sec, word, col) => { const h = word ? 22 : 15, e0 = At(pts[0]), e1 = At(pts[pts.length - 1]), flat2 = Math.abs(e1[0] - e0[0]) > Math.abs(e1[1] - e0[1]) * 1.3; let best = 99, at = null; for (const f of [.5, .4, .6, .3, .7, .2, .8]) for (const sd of [1, -1]) { const q = At(pts[Math.floor((pts.length - 1) * f)]), x = clamp(q[0] + (flat2 ? 0 : sd * 58), 306, 436), y = clamp(q[1] - (flat2 ? sd * (h + 16) : 0), 90, 470); let bad = boxes.filter(b => x - 48 < b[2] && x + 48 > b[0] && y - h < b[3] && y + h > b[1]).length; for (let i = 0; i < other.length; i += 1 + (other.length / 60 | 0)) { const v = At(other[i]); if (Math.abs(v[0] - x) < 52 && Math.abs(v[1] - y) < h + 4) { bad++; break; } } if (bad < best) { best = bad; at = [x, y]; } } boxes.push([at[0] - 48, at[1] - h, at[0] + 48, at[1] + h]); p.box(...at, 92, h * 2, col); p.text(Math.ceil(sec / 60) + ' min', at[0], at[1] - (word ? 18 : 10), .5, WHITE, 'center'); if (word) p.text(word, at[0], at[1] + 4, .35, WHITE, 'center'); };
    if (Math.abs(this.view.w * .001) > 0 && n.t > .9) { const main = legs[1] && n.leg === 0 ? legs[0].pts.concat(legs[1].pts) : R.pts; tag(main, n.alt ? n.alt.pts : [], n.total, n.alt ? 'Fastest' : '', BLUE); if (n.alt) tag(n.alt.pts, main, n.alt.sec, '', '#50545c'); }
  }
  drawGuide(p) {
    const n = this.nav, R = this.R, T = this.turn(), left = Math.max(0, R.len - n.s);
    p.at(3.2, 43.2, .8, () => { p.card(16, 16, 260, T[1] ? 128 : 96); if (n.re > 0) { p.text('Rerouting...', 30, 40, .55, WHITE); return; } const t = T[0]; p.turn(58, 58, 56, t ? t.deg : 0); p.text(t ? soon(Math.max(0, t.m - n.s)) : km(left), 100, 24, 1.1, WHITE); p.text(t ? turnWord(t.deg) : 'to ' + this.goal.name, 102, 70, .48, GREY); if (T[1]) { p.box(146, 100, 236, 1, EDGE); p.turn(38, 116, 20, T[1].deg); p.text('Then ' + turnWord(T[1].deg).toLowerCase(), 56, 107, .42, GREY); p.text(km(T[1].m - n.s), 264, 107, .42, GREY, 'right'); } });
    if (n.stop && n.leg === 0) { p.card(12, 346, 240, 36); p.dot(30, 364, 8, RED); p.text(`Charge ${Math.max(1, Math.ceil(n.stop.wait / 60))} min here, to ${n.stop.to}%`, 44, 355, .4, WHITE); }
    this.drawTrip(p); if (!this.noBar) this.drawCard(p, 260);
  }
  // arrival, for the place the truck is on its way to now
  drawTrip(p) {
    const n = this.nav; p.at(12, 390.4, 1.1, () => { p.card(0, 0, 218, 96); let f = 0;
      if (n.state === 'calc' && n.look) { p.text('Calculating...', 12, 8, .6, WHITE); p.text(cut(n.dest.name, 22), 12, 38, .45, GREY); p.box(109, 76, 186, 4, '#3c3c3c'); }
      else { const e = this.eta(); f = e.done; p.text(hhmm(this.clock + e.sec), 12, 8, .65, WHITE); p.text(`${Math.ceil(e.sec / 60)} min   ${km(e.left)}`, 206, 12, .45, GREY, 'right'); p.text(cut(this.goal.name, 18), 12, 38, .45, GREY); const s = Math.max(0, Math.round(e.pct)) + '%', c = e.pct < this.minArrival && !this.goal.charger ? ORANGE : GREY; p.text(s, 206, 38, .45, c, 'right'); p.battery(189 - s.length * 7.2, 46, e.pct, c === ORANGE ? ORANGE : GREY); const x = 16 + 186 * f; p.box(109, 76, 186, 4, '#3c3c3c'); p.box((x + 202) / 2, 76, 202 - x, 4, BLUE); }
      p.arrow(16 + 186 * f, 76, 12, Math.PI / 2, RED); });
  }
  bins(list, kmBack, n) { const need = Math.max(1, Math.min(list.length, Math.round(kmBack / .2))), q = list.slice(-need), m = Math.min(n, q.length), o = []; for (let i = 0; i < m; i++) { const a = Math.floor(i * q.length / m), b = Math.max(a + 1, Math.floor((i + 1) * q.length / m)); o.push(q.slice(a, b).reduce((x, y) => x + y, 0) / (b - a)); } return o; }
  graph(p, x, y, w, h, b) { const mid = y + h / 2, r = this.rated; for (let d = 0; d + 4 <= w; d += 8) p.box(x + d + 2, mid, 4, 1, ORANGE); if (!b.length) { p.text('No data yet', x + w / 2, mid - 16, .38, GREY, 'center'); return; } const top = Math.min(r * 2, Math.max(r * .25, ...b.map(v => Math.abs(v - r)))), bw = w / b.length; b.forEach((v, i) => { const f = clamp((v - r) / top, -1, 1), bh = Math.max(1, Math.abs(f) * h / 2); p.box(x + i * bw + bw / 2, f >= 0 ? mid - bh / 2 : mid + bh / 2, Math.max(1, bw - 1), bh, f > 0 ? ORANGE : GREEN); }); }
  last() { const q = this.hist.slice(-500), a = q.length ? q.reduce((x, y) => x + y, 0) / q.length : this.rated; return { avg: a, km: q.length * .2 }; }
  // the small card with five pages
  drawCard(p, x) {
    const c = this.swipe; p.at(x, 390.4, 1.1, () => { p.card(0, 0, 218, 96, this.hover === 'card' ? '#5a6068' : EDGE); if (this.cardHold > .4) { const w = 202 * clamp((this.cardHold - .4) / 2.6, 0, 1); p.box(8 + w / 2, 91, w, 2, WHITE); } for (let i = 0; i < 5; i++) p.dot(210, 28 + i * 10, 4, i === c ? WHITE : GREY); const T = this.trip, S = this.since, L = this.life;
      if (!c) { const col = (q, x) => [perKm(q.km > .01 ? q.kwh / q.km : 0), kwh(q.kwh), q.km.toFixed(1) + ' km', mins(q.s)].forEach((s, r) => p.text(s, x, 24 + r * 16, .38, WHITE)); p.text('Odometer', 12, 6, .36, GREY); p.text('Current Drive', 66, 6, .36, GREY); p.text('Since Charge', 140, 6, .36, GREY); p.text(Math.round((this.odo || 0) + L.km) + ' km', 12, 24, .38, WHITE); col(T, 66); col(S, 140); return; }
      const l = this.last(), q = c === 2 ? T : c === 3 ? S : c === 4 ? L : { km: l.km, kwh: l.avg * l.km }; p.text(c === 1 ? `Projected range ${Math.round(this.kwh / l.avg)} km` : c === 2 ? 'Current Drive' : c === 3 ? 'Since Charge' : 'Lifetime', 12, 6, .42, WHITE); this.graph(p, 12, 28, 188, 28, this.bins(this.hist, c === 1 ? 100 : Math.min(q.km, 300), c === 1 ? 50 : 24)); p.text(perKm(q.km > .01 ? q.kwh / q.km : 0), 12, 68, .36, WHITE); p.text(kwh(q.kwh), 98, 68, .36, WHITE, 'center'); p.text(q.km.toFixed(1) + ' km', 148, 68, .36, WHITE, 'center'); if (c > 1) p.text(mins(q.s), 204, 68, .36, WHITE, 'right'); });
  }
  drawEnergy(p) {
    const l = this.last(), d = l.avg - this.rated; p.text('Energy', 24, 26, .6, WHITE); p.text('Projected Range', 24, 60, .45, GREY); p.text(Math.round(this.kwh / l.avg) + ' km', 24, 76, 1.1, WHITE); p.text('Based on average consumption', 24, 112, .4, GREY); p.text(perKm(l.avg), 488, 68, .7, WHITE, 'right'); p.text(`${Math.abs(d).toFixed(2)} kWh/km ${d > 0 ? 'more' : 'less'} than Rated`, 488, 92, .42, d > 0 ? ORANGE : GREEN, 'right'); p.text(`${(l.avg * l.km).toFixed(1)} kWh over the last ${l.km >= 99.9 ? 100 : l.km.toFixed(1)} km`, 488, 110, .4, GREY, 'right');
    this.graph(p, 24, 138, 464, 100, this.bins(this.hist, 100, 50)); const b = (x, y, name, q) => { p.card(x, y, 228, 112); p.text(name, x + 8, y + 6, .45, WHITE); this.graph(p, x + 8, y + 26, 212, 38, this.bins(this.hist, Math.min(300, q.km), 24)); p.text(perKm(q.km > .01 ? q.kwh / q.km : 0), x + 8, y + 70, .4, WHITE); p.text(q.km.toFixed(1) + ' km', x + 220, y + 70, .4, GREY, 'right'); p.text(kwh(q.kwh), x + 8, y + 88, .4, GREY); p.text(mins(q.s), x + 220, y + 88, .4, GREY, 'right'); };
    b(24, 252, 'Current Drive', this.trip); b(260, 252, 'Since Charge', this.since); b(24, 372, 'Lifetime', this.life); p.card(260, 372, 228, 112); p.text('+ Add Trip', 374, 408, .5, GREY, 'center'); p.text('energy:new:Name', 374, 434, .4, GREY, 'center');
  }
  drawTrips(p) {
    p.text('Trips', 24, 26, .6, WHITE); p.text('Load', 24, 60, .45, GREY); const f = this.mass / 155; for (let i = 0; i < 10; i++) { const x = 24 + i * 46.4 + 1, w = 44.4, k = clamp(f * 10 - i, 0, 1); p.box(x + w / 2, 84, w, 8, DARK); if (k > 0) p.box(x + w * k / 2, 84, w * k, 8, BLUE); } p.text(`${this.mass.toFixed(1)} / 155.0 t`, 256, 94, .45, GREY, 'center');
    const b = (y, name, q) => { p.card(16, y, 480, 84); p.text(name, 28, y + 8, .55, WHITE); [['Distance', q.km.toFixed(1) + ' km'], ['Energy', kwh(q.kwh)], ['Average', perKm(q.km > .01 ? q.kwh / q.km : 0)], ['Time', mins(q.s)]].forEach(([a, v], i) => { p.text(a, 28 + i * 118, y + 36, .4, GREY); p.text(v, 28 + i * 118, y + 52, .55, WHITE); }); }; b(124, 'Current Drive', this.trip); b(216, 'Since Charge', this.since); b(308, 'Lifetime', this.life); p.card(16, 400, 480, 84); p.text('+ Add Trip   energy:new:Name', 256, 430, .5, GREY, 'center');
  }
  drawCharge(p) {
    const c = this.ch, k = 1.2, t = 76, to = this.stopPct || this.chargeLimit, s = c.t < 3 ? 'Connecting...' : 'Supercharging', x = 256 - (s.length * 11.1 + 26) * k / 2; p.dot(x + 9 * k, t + 11 * k, 13 * k, GREEN); p.text(s, x + 26 * k, t, .7 * k, WHITE);
    if (c.t >= 3) { p.text('Time Remaining', 256, t + 49 * k, .5 * k, GREY, 'center'); p.text(Math.max(1, Math.ceil((to - this.pct) / 100 * this.cap / 3600 * 60)) + ' min', 256, t + 67 * k, k, WHITE, 'center'); } p.text(Math.round(this.pct) + '%', 256, t + 119 * k, 2.4 * k, WHITE, 'center'); p.text(kw(c.kw), 256 - 110 * k, t + 249 * k, .7 * k, WHITE, 'center'); p.text(`+${c.add.toFixed(0)} kWh`, 256, t + 249 * k, .7 * k, WHITE, 'center'); p.text(`+${(c.add / this.rated).toFixed(0)} km`, 256 + 110 * k, t + 249 * k, .7 * k, WHITE, 'center');
  }
  drawService(p) {
    const g = (x, y, w, h, t, rows) => { p.card(x, y, w, h, '#404040'); p.text(t, x + w / 2, y + 10, .5, WHITE, 'center'); rows.forEach(([a, b], i) => { p.text(a, x + 12, y + 44 + i * 32, .45, GREY); p.text(b, x + w - 12, y + 44 + i * 32, .5, WHITE, 'right'); }); }, fast = this.kph > 40;
    p.text('Service', 24, 26, .6, WHITE); g(16, 60, 236, 212, 'Drivetrain', [['Drive units', this.tda ? 'EDA + TDA' : 'EDA'], ['TDA engaged by', !this.tda ? '-' : this.brakeT.on ? 'Brake test' : this.gear === 'R' ? 'Reverse' : this.grade > 5 ? 'Grade' : fast ? 'Acceleration' : 'Launch'], ['Output', (this.eda + this.tdaKw).toFixed(0) + ' kW'], ['Accel', `${this.acc.toFixed(2)} / 1.10`], ['Cruise', (this.cruise || (this.trailer ? 90 : this.limit)).toFixed(0) + ' km/h']]);
    g(260, 60, 236, 212, 'Vehicle', [['Mass', this.mass.toFixed(1) + ' t'], ['Grade', this.grade.toFixed(1) + '%'], ['Rated', this.rated.toFixed(2) + ' kWh/km'], ['Solo / full', '2.00 / 3.5'], ['Script', '0.13 / 0.21 ms']]); g(16, 284, 480, 104, 'Grip', [['Wheel friction', fast && !this.tda ? '70%' : '100%'], ['Because', fast && !this.tda ? 'Cruising' : this.tda ? 'Launch' : 'Low speed']]);
    // measured in the game so far: full throttle on a flat road
    g(16, 394, 480, 106, 'Acceleration at full throttle (m/s2)', []); ['Load', '0-30', '30-60', '60-90', '0-80'].forEach((q, i) => p.text(q, i ? 78 + i * 40 : 28, 424, .34, GREY, i ? 'right' : 'left'));
    [['41 t', '2.10', '-', '-', '-'], ['155 t', '2.91', '1.56', '-', '-']].forEach((q, y) => q.forEach((v, i) => p.text(v, i ? 78 + i * 40 : 28, 438 + y * 14, .38, (y ? this.mass > 150 : this.mass < 50) ? WHITE : GREY, i ? 'right' : 'left')));
  }
  drawVolt(p) {
    p.text('High Voltage', 24, 26, .6, WHITE); const D = '#141414', on = this.eda > 5, axle = (x, lit) => { p.box(x, 150, 4, 120, lit ? '#323232' : DARK); for (const s of [-1, 1]) { p.box(x, 150 + s * 67, 50, 31, '#373737'); for (let i = -2; i <= 2; i++) p.box(x + i * 9, 150 + s * 67, 3, 31, DARK); } };
    axle(144); for (let i = 0; i < 16; i++) p.box(70 + i * 1.94, 150, 2.5, 2 * (36 + 28 * (i + .5) / 16), D); p.box(108, 150, 16, 128, D); p.box(144, 150, 56, 86, D); p.box(247.5, 150, 151, 130, D); p.box(327, 150, 8, 92, D); p.box(382, 123, 118, 6, D); p.box(382, 177, 118, 6, D); for (let i = 0; i < 6; i++) p.box(330 + i * 21, 150, 4, 54, D); p.box(434, 111, 12, 22, D); p.box(434, 189, 12, 22, D); axle(359, 1); axle(413, 1);
    const hot = on ? ORANGE : '#784614', off = '#3c3c3c'; p.box(365, 150, 96, 2, hot); p.box(413, 150, 2, 34, hot); for (const s of [-1, 1]) { p.box(359, 150 + s * 17, 18, 18, this.tda ? hot : off); p.box(413, 150 + s * 17, 18, 18, hot); } p.dot(386, 150, 18, this.trailer ? WHITE : off); p.dot(386, 150, 10, BLACK); for (const s of [-1, 1]) { p.dot(318, 150 + s * 64, 14, off); p.dot(318, 150 + s * 64, 6, BLACK); }
    p.box(248, 150, 140, 104, ORANGE); p.box(248, 150, 136, 100, '#372008'); p.box(248, 150, 128, 92, '#1e1206'); const h = 92 * this.pct / 100; p.box(248, 196 - h / 2, 128, h, ORANGE);
    for (const [s, x, y, a] of [['Steer Axle', 144, 50], ['Torque Drive Unit', 359, 50], ['HV Battery', 240, 236], ['Charge Port', 318, 236], ['Efficiency Drive Unit', 496, 236, 'right']]) p.text(s, x, y, .4, GREY, a || 'center'); for (const q of [[240, 252, 2, 4], [256, 254, 328, 2], [93, 258, 2, 8], [256, 258, 2, 8], [419, 258, 2, 8]]) p.box(...q, ORANGE);
    const g = (x, t, rows, foot) => { p.card(x, 262, 154, 236, '#404040'); p.text(t, x + 77, 272, .5, WHITE, 'center'); rows.forEach(([s, c], i) => { if (c) p.box(x + 16, 314 + i * 30, 8, 8, c); p.text(s, x + 26, 306 + i * 30, c ? .42 : .38, c ? WHITE : GREY); }); p.box(x + 77, 454, 134, 1, '#1c1c1c'); p.text(foot, x + 77, 464, .42, GREY, 'center'); }, st = this.park ? 'PARK' : this.v ? 'DRIVE' : 'READY';
    g(16, 'HV Battery', [['State: ' + st, GREEN], [`Charge: ${this.pct.toFixed(1)}%`, GREEN], [`${this.kwh.toFixed(0)} / 900 kWh`, GREEN], ['Units: 18 / 18', GREEN], ['Mode: Auto', GREEN]], 'Battery Health: 100%'); g(179, 'Power', [['Output: ' + kw(this.eda + this.tdaKw + 40), GREEN], ['Input: 0 kW', off], ['Max out: 3.6 MW', GREEN], [`Range: ${this.range.toFixed(0)} km`, GREEN], [`Use: ${this.rated.toFixed(2)} kWh/km`, GREEN]], 'CPU 0.13 ms'); g(342, 'Drive Units', [['EDA: ' + (on ? 'Driving' : 'Ready'), GREEN], ['2 / 2 wheels  100%'], ['TDA: ' + (this.tda ? 'Engaged' : 'Disengaged'), this.tda ? GREEN : off], ['2 / 2 wheels'], ['Steer: 2 / 2', GREEN]], `Grade ${this.grade.toFixed(1)}%  ${this.kph.toFixed(0)} km/h`);
  }
}

// ---------- a drawing is written down first, and painted only when it differs from what the canvas already shows ----------
const CALLS = ['fillRect', 'beginPath', 'arc', 'fill', 'stroke', 'fillText', 'moveTo', 'lineTo', 'save', 'restore', 'translate', 'scale', 'rotate', 'rect', 'clip', 'drawImage', 'strokeRect', 'roundRect', 'setTransform'], LOOKS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'font', 'textAlign', 'textBaseline', 'globalAlpha'];
class Sheet {
  constructor(real) { this.real = real; this.now = []; this.shown = null; this.look = {}; if (!real.roundRect) this.roundRect = undefined; }
  measureText(s) { this.real.font = this.look.font; return this.real.measureText(s); }
  show() {
    const a = this.now, b = this.shown; let same = b && a.length === b.length; for (let i = 0; same && i < a.length; i++) same = a[i] === b[i];
    this.now = same || !b ? [] : b; this.now.length = 0; this.look = {}; if (same) return false; this.shown = a; const c = this.real;
    for (let i = 0; i < a.length;) { const k = a[i], n = a[i + 1]; if (k >= 50) { c[LOOKS[k - 50]] = n; i += 2; continue; } const f = CALLS[k], j = i + 2; if (n === 0) c[f](); else if (n === 2) c[f](a[j], a[j + 1]); else if (n === 4) c[f](a[j], a[j + 1], a[j + 2], a[j + 3]); else c[f](...a.slice(j, j + n)); i = j + n; }
    return true;
  }
}
const ROUND = new Set([0, 2, 5, 6, 7]); // boxes, dots, words and lines, to a hundredth of a unit
CALLS.forEach((f, k) => { Sheet.prototype[f] = function (...v) { if (ROUND.has(k)) { const z = k === 2 ? 3 : v.length; for (let i = k === 5 ? 1 : 0; i < z; i++) v[i] = Math.round(v[i] * 100) / 100; } this.now.push(k, v.length, ...v); if (k === 8) (this.old = this.old || []).push({ ...this.look }); if (k === 9) this.look = (this.old && this.old.pop()) || {}; }; });
LOOKS.forEach((f, k) => Object.defineProperty(Sheet.prototype, f, { set(v) { if (this.look[f] === v) return; this.look[f] = v; this.now.push(50 + k, v); }, get() { return this.look[f]; } }));
const sheets = new Map(), forget = () => sheets.forEach(q => { q.shown = null; });
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', forget);
// one canvas, kept as sharp as the screen it is on
const fit = (cv, max = 1100) => { const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(window.devicePixelRatio || 1, max / Math.max(1, w), 2), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); let q = sheets.get(cv); if (!q) sheets.set(cv, q = new Sheet(cv.getContext('2d'))); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; q.shown = null; } return q; };
// runs draw(dt) while `el` is on the screen and nobody has pressed Pause; about 30 pictures a second
const player = (el, draw, btn, words = ['Play', 'Pause'], most = .1) => {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let held = still, on = false, last = 0, seen = false;
  const loop = now => { if (!on) return; requestAnimationFrame(loop); const d = (now - last) / 1000; if (d < .028) return; last = now; draw(Math.min(most, d)); };
  const set = v => { if (v === on) return; on = v; if (v) { last = performance.now(); requestAnimationFrame(loop); } if (btn) btn.textContent = held ? words[0] : words[1]; };
  const check = () => { const r = el.getBoundingClientRect(), v = Math.min(innerHeight, r.bottom) - Math.max(0, r.top); seen = r.height > 0 && v > Math.min(r.height, innerHeight) * .2; set(seen && !held); };
  if (btn) { btn.textContent = held ? words[0] : words[1]; btn.onclick = () => { held = on; if (!held) check(); set(!held); btn.textContent = held ? words[0] : words[1]; }; }
  window.onLook(check); check(); draw(0); if (document.fonts) { document.fonts.load('500 16px Inter').then(() => { forget(); if (!on) draw(0); }).catch(() => {}); }
  return { play() { held = false; set(true); if (btn) btn.textContent = words[1]; }, hold() { held = true; set(false); if (btn) btn.textContent = words[0]; }, get on() { return on; }, draw: () => draw(0) };
};
window.Showcase = { forget, Semi, World, LOCAL, Pen, smooth, lengths, dist, fit, player, clamp, hhmm };
})();
