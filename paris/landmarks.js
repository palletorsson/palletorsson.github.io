/* Paris: its building rules and hand-built landmarks. Positions are metres from the
   Point Zero in front of Notre-Dame; x runs along the Rivoli axis (roughly east-south-east). */
function CityLandmarks() {
  'use strict';
  const G = globalThis;
  const STONE = [0xd4c197, 0xcdb98e, 0xdacaa4, 0xc6b286, 0xd1bf98, 0xddcfae, 0xc2ae84], OLD = [0xdacbab, 0xd3c19c, 0xe3d8bf, 0xc7b48c, 0xdcc598, 0xd0b99f, 0xd9b48c], ZINC = [0x8f999f, 0x87929a, 0x98a1a6, 0x7f8a92], SLATE = [0x5f6b75, 0x687480];
  const FRONT = [0x1f5a44, 0x26457a, 0x7d2433, 0x3a4048, 0x8f3a2c, 0x33707a, 0x9a7a34, 0x54406e, 0xb8402f, 0x2f6b4c];
  G.SETUP = {
    river: 4, spires: true, infill: false, grand: /^(Avenue des Champs|Boulevard|Avenue)/,
    // Haussmann by default; older and plainer houses in the medieval streets; the odd modern block
    style(o) {
      const old = o.x > -1100 && o.z > -80 && o.z < 700, h0 = o.given || (old ? 17 + o.r(1) * 7 : 21 + o.r(1) * 6), q = o.r(4);
      if (/^(Palais (du Louvre|Royal|du Luxembourg|Bourbon|de Justice|de l'Institut)|Institut de France|Hôtel de Ville|Hôtel (national )?des Invalides|Conciergerie|Monnaie de Paris|Hôtel de la Monnaie|La Sorbonne|Sorbonne|École Militaire|Hôtel de la Marine|Hôtel de Crillon)/i.test(o.name)) return { h: Math.max(o.given, 27), st: 8, wall: 0xd6c49b, roof: SLATE[0], front: 0, shop: false };
      if (o.hint === 1) return { h: 16, st: 5, wall: o.pick(STONE, o.r(3)), roof: SLATE[0] };
      let h = o.area < 95 && !o.given ? 4 + o.r(1) * 3 : o.row ? h0 * .85 : h0; h = Math.round(Math.max(4, h));
      if (h > 34) return { h, st: q < .5 ? 2 : 1, wall: 0xcfd0cc, g: 0x6f8c9c, roof: 0xb7b7b2 };
      if (h < 12) return { h, st: 0, wall: o.pick(OLD, o.r(3)), roof: o.pick(ZINC, o.r(9)), front: o.pick(FRONT, o.r(16)) };
      if (q > .95) return { h, st: 3, wall: 0xd9d4c8, roof: 0xb7b7b2 };
      return { h, st: 8, wall: o.pick(old ? OLD : STONE, o.r(3)), roof: o.pick(o.r(17) < .75 ? ZINC : SLATE, o.r(9)), front: o.r(18) < .8 ? o.pick(FRONT, o.r(16)) : 0 };
    },
    named: {
      "Musée d'Orsay": { st: 7, h: 32, wall: 0xdccfb2 }, 'Grand Palais': { st: 7, h: 26, wall: 0xe0d5bd }, 'La Samaritaine': { st: 7, h: 32, wall: 0xe3d6b8 }, 'Tour Saint-Jacques': { st: 7, h: 52, wall: 0xd8cbae }, 'Colonne Vendôme': { st: 0, h: 44, wall: 0x5f7a6c },
      'Palais Brongniart': { st: 7, h: 24, wall: 0xddd2ba }
    },
    trees(o) { // plane trees on the boulevards and quays, clipped rows in the gardens
      if (o.path) return [0, 1]; if (o.k === 1) return [.14, o.kr < .55 ? 2 : 1]; if (o.k === 2) return [.45, o.kr < .6 ? 2 : 1]; return [0, 1]; // the rest are mapped one by one
    }
  };
  G.NOTREE = [[-10, 14, 46], [-1223, -344, 74], [-1452, -321, 30], [-2410, -317, 70], [-3811, 1259, 84], [-315, 168, 22], [-2440, 1060, 40], [84, 807, 40], [-71, 128, 10]];
  G.setClear([
    { cx: 94, cz: 10, w: 134, d: 62, a: 0, kind: 4, force: 1 }, { x0: -62, x1: 28, z0: -28, z1: 48, kind: 4, soft: 1, keep: 1 },        // Notre-Dame and its square
    { cx: -1223, cz: -344, w: 62, d: 62, a: 0, kind: 4 }, { x0: -1330, x1: -1120, z0: -420, z1: -270, kind: 4, soft: 1, keep: 1 },       // Louvre pyramid, Cour Napoleon
    { cx: -1451.5, cz: -321, w: 16, d: 24, a: 0, kind: 4 },
    { cx: -2410, cz: -317, w: 30, d: 130, a: 0, kind: 4 }, { x0: -2590, x1: -2250, z0: -440, z1: -205, kind: 4, soft: 1, keep: 1 },       // Concorde
    { cx: 172, cz: 807, w: 118, d: 90, a: 0, kind: 4 }, { cx: -2466, cz: 1001, w: 60, d: 62, a: .4538, kind: 4 },                        // Pantheon, Invalides
    { cx: -3811, cz: 1259, w: 134, d: 134, a: -.3316, kind: 4 }, { cx: -315, cz: 166, w: 18, d: 10, a: 0, kind: 4 },                      // Eiffel Tower, Saint-Michel
    { cx: -1996, cz: -3142, w: 300, d: 260, a: 0, kind: 1, force: 1, trees: 1 }                                                         // Montmartre
  ]);
  G.LANDMARKS = [
    { id: 'notredame', cx: 94, cz: 10, w: 64, d: 136, h: 100, v: .5, rot: -Math.PI / 2 },
    { id: 'pyramide', cx: -1223, cz: -344, w: 60, d: 60, h: 24, v: .5 },
    { id: 'carrousel', cx: -1451.5, cz: -321, w: 26, d: 10, h: 22, v: .25, rot: -Math.PI / 2 },
    { id: 'concorde', cx: -2410, cz: -317, w: 26, d: 124, h: 28, v: .25 },
    { id: 'michel', cx: -315, cz: 166, w: 18, d: 9, h: 27, v: .25, rot: Math.PI },
    { id: 'pantheon', cx: 172, cz: 807, w: 92, d: 122, h: 88, v: .5, rot: -Math.PI / 2 },
    { id: 'invalides', cx: -2466, cz: 1001, w: 62, d: 64, h: 110, v: .5, rot: .4538 },
    { id: 'eiffel', cx: -3811, cz: 1259, w: 136, d: 136, h: 332, v: 1, rot: -.3316, near: 2.4 },
    { id: 'montmartre', cx: -1996, cz: -3142, w: 300, d: 260, h: 156, v: 1 }
  ];
  const T = () => G.T;
  const lattice = (u, y, k) => { const a = ((u + y) % k + k) % k, b = ((u - y) % k + k) % k; return a < 1.25 || b < 1.25; };

  G.buildLandmark = G.landmarkBuilder({
    eiffel(g, c) {
      const br = c(0xa8855c, T().METAL), b2 = c(0x96744d, T().METAL), dk = c(0x7d6040, T().METAL), st = c(0xcfc4ae, T().UPLIT), gl = c(0xf4dfa8, T().LAMP), W = 68; g.thin = 1;
      const R = y => y < 57 ? 62.5 - 28 * Math.pow(y / 57, .82) : y < 115 ? 34.5 - 15.5 * Math.pow((y - 57) / 58, .85) : 4.2 + 14.8 * Math.pow(Math.max(0, 1 - (y - 115) / 161), 1.75), L = y => y < 57 ? 25 - 12 * y / 57 : y < 115 ? 13 - 4.5 * (y - 57) / 58 : 9 + (y - 115) * .06;
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 50 - 15, 0, b * 50 - 15, a * 50 + 15, 3, b * 50 + 15, st);
      g.shape(-W, 2, -W, W, 276, W, (x, y, z) => { // four legs that lean in and join
        const a = Math.abs(x), b = Math.abs(z), r = R(y), t = Math.min(r, L(y)); if (a > r || b > r) return false; const leg = a > r - t && b > r - t; if (!leg && r - t > 1.2) return false;
        const ea = a > r - 1.3 || leg && a < r - t + 1.3 && r - t > 1.2, eb = b > r - 1.3 || leg && b < r - t + 1.3 && r - t > 1.2; if (!ea && !eb) return false; if (ea && eb) return true;
        return lattice(ea ? b : a, y, y < 115 ? 7 : 5) || y % (y < 115 ? 14 : 10) < 1.2;
      }, (x, y, z) => (y / 7 | 0) & 1 ? br : b2);
      for (let y = 0; y < 52; y++) { const r = R(y); g.shape(-W, y, -W, W, y + 1, W, (x, Y, z) => { const a = Math.abs(x), b = Math.abs(z), f = (u, d) => { const q = Math.hypot(u, y - 12); return y > 12 && q > 36 && q < 40 && d > r - 3 && d < r - .5; }; return f(a, b) || f(b, a); }, dk); }
      const deck = (y, h, r, hole) => { g.shape(-r - 2, y, -r - 2, r + 2, y + h, r + 2, (x, Y, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); return m < r + (Y > y + h - 1.5 ? 1.5 : 0) && (m > hole || Y < y + 1); }, (x, Y) => Y > y + 1 && Y < y + h - 1.5 && (Math.floor(x) + 200) % 3 ? gl : dk); };
      deck(56, 6, 36, 28); deck(114, 5, 20, 14); g.box(-9, 274, -9, 9, 279, 9, dk); g.box(-7, 276, -7, 7, 278, 7, gl); g.box(-5, 279, -5, 5, 290, 5, br); g.cyl(0, 0, 290, 297, 4, b2); g.box(-1.5, 297, -1.5, 1.5, 318, 1.5, dk); g.box(-.5, 318, -.5, .5, 331, .5, dk);
    },
    notredame(g, c) { // +z is the west front
      const st = c(0xd2c4a2, T().UPLIT), s2 = c(0xc0b08c, T().UPLIT), lt = c(0xe3d8bd, T().UPLIT), rf = c(0x74838e), r2 = c(0x687680), dk = c(0x2a3038, T().GLASS), rose = [c(0x7d3f8c, T().GLASS), c(0x3f5fa8, T().GLASS), c(0xb0455a, T().GLASS)], wd = c(0x4a3222), gd = c(0xd9b04a, T().METAL), sp = c(0x5c6a75);
      const win = { arch: 1, depth: 1 };
      g.box(-20, 0, -40, 20, 11, 48, st); g.box(-20, 10.5, -40, 20, 11.5, 48, rf); g.shape(-20, 0, -62, 20, 11, -40, (x, y, z) => Math.hypot(x, z + 40) < 20, st); g.shape(-20, 10.5, -62, 20, 11.5, -40, (x, y, z) => Math.hypot(x, z + 40) < 20, rf); // aisles, ambulatory
      g.box(-7, 0, -44, 7, 33, 48, st); g.shape(-7, 0, -52, 7, 33, -44, (x, y, z) => Math.hypot(x, z + 44) < 7, st);                                              // nave and choir
      g.shape(-8, 33, -52, 8, 43.5, 50, (x, y, z) => Math.abs(x) < 7.6 * (1 - (y - 33) / 10.5) && (z > -44 || Math.hypot(x, z + 44) < 7.6 * (1 - (y - 33) / 10.5)), (x, y, z) => ((z + 100) * 2 | 0) % 6 ? rf : r2);
      g.box(-24, 0, -7, 24, 33, 7, st); g.shape(-24.5, 33, -8, 24.5, 43.5, 8, (x, y, z) => Math.abs(z) < 7.6 * (1 - (y - 33) / 10.5), rf); for (const s of [-1, 1]) g.shape(s > 0 ? 23 : -24.5, 33, -8, s > 0 ? 24.5 : -23, 43, 8, (x, y, z) => Math.abs(z) < 7.6 * (1 - (y - 33) / 10.5), st); // transept
      for (const s of ['e', 'w']) { const k = s === 'e' ? 1 : -1; g.wins(s, k * 20, 9, 47, 6, 3, 2.5, 4, lt, dk, win); g.wins(s, k * 20, -39, -9, 5, 3, 2.5, 4, lt, dk, win); g.wins(s, k * 7, 9, 47, 6, 18, 2.5, 9, lt, dk, win); g.wins(s, k * 7, -42, -9, 5, 18, 2.5, 9, lt, dk, win);
        g.shape(k > 0 ? 23.5 : -25, 13, -7, k > 0 ? 25 : -23.5, 27, 7, (x, y, z) => Math.hypot(y - 20, z) < 6.6, (x, y, z) => { const r = Math.hypot(y - 20, z), a = (Math.atan2(y - 20, z) / Math.PI * 8 + 16) % 1; return r > 5.9 || a < .2 || r > 2.8 && r < 3.3 ? lt : rose[(r * 1.3 | 0) % 3]; }); g.wins(s, k * 24, -2, 2, 1, 0, 3, 4.5, lt, wd, win);
        for (let z = 12; z < 48; z += 6.4) { g.box(k * 20.5 - 1, 0, z - .75, k * 20.5 + 1, 17, z + .75, s2); g.shape(k * 20.5 - 1, 17, z - .75, k * 20.5 + 1, 22, z + .75, (x, y) => Math.abs(x - k * 20.5) < 1 - (y - 17) * .19, lt); g.poly([[k * 20, 14], [k * 7, 27], [k * 7, 29], [k * 20.5, 16.5]], z - .5, z + .5, s2); }
        for (let z = -37; z < -9; z += 6) { g.box(k * 20.5 - 1, 0, z - .75, k * 20.5 + 1, 17, z + .75, s2); g.shape(k * 20.5 - 1, 17, z - .75, k * 20.5 + 1, 22, z + .75, (x, y) => Math.abs(x - k * 20.5) < 1 - (y - 17) * .19, lt); g.poly([[k * 20, 14], [k * 7, 27], [k * 7, 29], [k * 20.5, 16.5]], z - .5, z + .5, s2); } }
      for (let k = 0; k < 9; k++) { const t = Math.PI + (k + .5) * Math.PI / 9, dx = Math.cos(t), dz = Math.sin(t); for (let q = 0; q <= 1; q += .02) { const r = 21 - q * 13.5, y = 14 + q * 13; g.box(dx * r - .5, y, -42 + dz * r - .5, dx * r + .5, y + 1.6, -42 + dz * r + .5, s2); } g.box(dx * 21 - 1, 0, -42 + dz * 21 - 1, dx * 21 + 1, 17, -42 + dz * 21 + 1, s2); g.box(dx * 21 - .5, 17, -42 + dz * 21 - .5, dx * 21 + .5, 21, -42 + dz * 21 + .5, lt); }
      // the spire, rebuilt as it was before the 2019 fire
      g.cyl(0, 0, 42, 52, 3.2, sp); for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; g.box(Math.cos(t) * 3.2 - .5, 44, Math.sin(t) * 3.2 - .5, Math.cos(t) * 3.2 + .5, 50, Math.sin(t) * 3.2 + .5, 0); g.box(Math.cos(t) * 3.8 - .25, 44, Math.sin(t) * 3.8 - .25, Math.cos(t) * 3.8 + .25, 56, Math.sin(t) * 3.8 + .25, sp); } g.box(-1.5, 42, -1.5, 1.5, 54, 1.5, sp); g.shape(-3.5, 52, -3.5, 3.5, 94, 3.5, (x, y, z) => Math.hypot(x, z) < 3.2 * Math.pow(1 - (y - 52) / 42, 1.15) + .25, (x, y) => (y | 0) % 5 ? sp : r2); g.box(-.25, 94, -.25, .25, 97, .25, gd); g.box(-1, 95.5, -.25, 1, 96, .25, gd);
      // west front
      g.box(-20.5, 0, 48, 20.5, 44, 63, st); for (const y of [15, 21, 33, 43.5]) g.box(-21, y, 47.5, 21, y + 1, 64, lt); for (const x of [-20, -7, 7, 20]) g.box(x - 1.25, 0, 62, x + 1.25, 43, 65, st);
      for (const [x, w] of [[-13.5, 5], [0, 6], [13.5, 5]]) { for (let k = 0; k < 4; k++) g.shape(x - w + k * .9, 0, 65 - k - 1, x + w - k * .9, 13, 65 - k, (a, y) => { const q = w - k * .9 - 1; return Math.abs(a - x) < q && y < 7 || y >= 7 && Math.abs(a - x) < q * Math.sqrt(Math.max(0, 1 - ((y - 7) / (q * 1.25)) ** 2)); }, 0); g.shape(x - w, 6, 61, x + w, 13, 61.5, () => true, s2); g.box(x - 1.75, 0, 61, x - .25, 5.5, 61.5, wd); g.box(x + .25, 0, 61, x + 1.75, 5.5, 61.5, wd); }
      for (let x = -19; x < 20; x += 1.5) { if (Math.abs(Math.abs(x) - 7) < 1.3) continue; g.box(x - .5, 16.5, 63, x + .5, 20.5, 64.5, lt); g.box(x - .25, 20, 63.5, x + .25, 20.75, 64.5, st); } // gallery of kings
      g.shape(-6, 22, 62.5, 6, 33, 64, (x, y) => Math.hypot(x, y - 27.5) < 5.4, (x, y) => { const r = Math.hypot(x, y - 27.5), a = (Math.atan2(y - 27.5, x) / Math.PI * 8 + 16) % 1; return r > 4.7 || a < .22 || r > 2.2 && r < 2.7 ? lt : rose[(r * 1.4 | 0) % 3]; });
      for (const x of [-13.5, 13.5]) for (const q of [-2.2, 2.2]) g.wins('s', 63, x + q - 1.5, x + q + 1.5, 1, 23, 2, 6, lt, dk, win);
      for (let x = -19.5; x <= 19.5; x += 1.5) { g.box(x - .25, 34, 63, x + .25, 41, 64, lt); } g.box(-20, 41, 63, 20, 43, 64, lt);
      for (const s of [-1, 1]) { const X = s * 13.75; g.box(X - 6.75, 44, 49, X + 6.75, 68, 62.5, st); g.box(X - 4.5, 46, 51, X + 4.5, 66, 60.5, 0); for (const [d, at, m] of [['s', 62.5, X], ['n', 49, X], ['e', X + 6.75, 55.75], ['w', X - 6.75, 55.75]]) g.wins(d, at, m - 5, m + 5, 2, 47, 2, 14, lt, 0, { arch: 1, depth: 3 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(X + a * 6.5 - 1, 44, 55.75 + b * 6.5 - 1, X + a * 6.5 + 1, 69, 55.75 + b * 6.5 + 1, s2); g.box(X - 7.5, 67.5, 48.25, X + 7.5, 69, 63.25, lt); g.merlons(X - 7.5, 48.25, X + 7.5, 63.25, 69, 1, 1.5, lt); }
    },
    pyramide(g, c) {
      const gl = c(0x9fc0cc, T().CURTAIN), g2 = c(0x86abba, T().CURTAIN), fr = c(0xb9c2c6, T().METAL), wt = c(0x5f8f9a, T().WATER), rim = c(0x8d8a84);
      for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { g.shape(-28, 0, -28, 28, .5, 28, (x, y, z) => { const p = a ? a * x : b * z, q = Math.abs(a ? z : x); return p > 19 && p < 27 && q < 17 - Math.abs(p - 23) * .6; }, wt); g.shape(-28, 0, -28, 28, .75, 28, (x, y, z) => { const p = a ? a * x : b * z, q = Math.abs(a ? z : x); return p > 18.4 && p < 27.6 && q < 17.8 - Math.abs(p - 23) * .6 && !(p > 19 && p < 27 && q < 17 - Math.abs(p - 23) * .6); }, rim); }
      const pyr = (X, Z, r, h) => g.shape(X - r, 0, Z - r, X + r, h, Z + r, (x, y, z) => { const m = Math.max(Math.abs(x - X), Math.abs(z - Z)), q = r * (1 - y / h); return m < q && m > q - 1.2; }, (x, y, z) => { const u = Math.abs(x - X) > Math.abs(z - Z) ? z - Z : x - X, k = 2.6, a = ((u + y * .82) % k + k) % k, b = ((u - y * .82) % k + k) % k; return Math.abs(Math.abs(x - X) - Math.abs(z - Z)) < .5 || a < .5 || b < .5 ? fr : (Math.floor(u / 2.6) + Math.floor(y / 2)) & 1 ? gl : g2; });
      g.box(-19, 0, -19, 19, .5, 19, rim); pyr(0, 0, 17.7, 21.6); g.box(-2, 0, 15, 2, 4, 18.5, 0); g.box(-2.5, 4, 15, 2.5, 4.5, 18.5, fr); for (const [x, z] of [[24, 24], [-24, 24], [24, -24]]) pyr(x, z, 4, 5);
    },
    carrousel(g, c) {
      const st = c(0xe3d9c3, T().UPLIT), pk = c(0xc98f80, T().UPLIT), lt = c(0xf2ebdb, T().UPLIT), br = c(0x4f7a68, T().METAL), gd = c(0xd9a93a, T().METAL);
      g.box(-11.5, 0, -3.5, 11.5, 14.5, 3.5, st); g.box(-12, 10, -4, 12, 10.75, 4, lt); g.box(-12, 14, -4, 12, 14.75, 4, lt); for (const [x, w, h] of [[0, 2.25, 6], [-7.25, 1.5, 4.25], [7.25, 1.5, 4.25]]) { g.box(x - w, 0, -4, x + w, h, 4, 0); g.shape(x - w, h, -4, x + w, h + w, 4, (a, y) => Math.hypot(a - x, y - h) < w, 0); }
      for (const z of [-4.25, 3.75]) for (const x of [-10.5, -4, 4, 10.5]) { g.box(x - .5, 1.5, z, x + .5, 9.5, z + .5, pk); g.box(x - .75, 0, z, x + .75, 1.5, z + .5, lt); g.box(x - .5, 10.75, z, x + .5, 13.5, z + .5, st); }
      g.box(-4, 14.75, -2.5, 4, 16, 2.5, st); for (const x of [-2.5, -.9, .7, 2.3]) { g.box(x, 16, -1, x + .6, 18, 2, br); g.box(x, 17.5, 1.5, x + .6, 19, 2.5, br); } g.box(-1, 16, -2.5, 1, 18, -1, gd); g.box(-.4, 18, -2.2, .4, 20.5, -1.4, gd);
    },
    concorde(g, c) {
      const pk = c(0xc99a86, T().UPLIT), p2 = c(0xb98775, T().UPLIT), gd = c(0xe9b93a, T().METAL), st = c(0xd8cdb8, T().UPLIT), wt = c(0x4f8f98, T().WATER), sp = c(0xd6eaec, T().WATER), gn = c(0x2f5a4c, T().METAL);
      g.box(-5, 0, -5, 5, 1, 5, st); g.box(-3, 1, -3, 3, 5, 3, st); g.box(-2, 5, -2, 2, 6, 2, p2); g.shape(-1.5, 6, -1.5, 1.5, 26, 1.5, (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) < 1.3 - (y - 6) * .022, (x, y, z) => (Math.floor(y * 2) * 7 + Math.floor((x + z) * 4)) % 5 === 0 ? p2 : pk); g.shape(-1.5, 26, -1.5, 1.5, 27.75, 1.5, (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) < .9 * (1 - (y - 26) / 1.75), gd);
      for (const Z of [-50, 50]) { g.cyl(0, Z, 0, .75, 11, st); g.cyl(0, Z, .5, .75, 10.25, 0); g.cyl(0, Z, .25, .5, 10.25, wt); g.cyl(0, Z, .5, 3.5, 1.5, gn); g.cyl(0, Z, 3.5, 4, 4, gn); g.cyl(0, Z, 3.75, 4, 3.5, wt); g.cyl(0, Z, 4, 6.5, .8, gn); g.cyl(0, Z, 6.5, 7, 2.2, gn); g.box(-.25, 7, Z - .25, .25, 9, Z + .25, gd); for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6; for (let q = 0; q < 12; q++) { const r = 9.5 - q * .5, y = .5 + Math.sin(q / 11 * Math.PI) * 3; g.box(Math.cos(t) * r - .125, y, Z + Math.sin(t) * r - .125, Math.cos(t) * r + .125, y + .25, Z + Math.sin(t) * r + .125, sp); } } }
      for (const z of [-30, -18, 18, 30]) for (const x of [-11, 11]) { g.box(x - .5, 0, z - .5, x + .5, 1.5, z + .5, st); g.box(x - .125, 1.5, z - .125, x + .125, 8, z + .125, gn); g.box(x - .5, 8, z - .5, x + .5, 9, z + .5, c(0xfff0c8, T().LAMP)); }
    },
    michel(g, c) { // the fountain fills the end of a building
      const st = c(0xe0d5bf, T().UPLIT), pk = c(0xc07a6a, T().UPLIT), gn = c(0x5f8f7c, T().METAL), wt = c(0x4f8f98, T().WATER), rf = c(0x8f999f), rk = c(0x9b9080, T().STONE), lt = c(0xf2ebdb, T().UPLIT);
      g.box(-8, 0, -4, 8, 22, 1, st); g.shape(-8, 22, -4, 8, 26.5, 1, (x, y) => Math.abs(x) < 8 - (y - 22) * 1.2, rf); g.box(-8.5, 17.5, -4, 8.5, 18.5, 1.5, lt); g.box(-3, 5, -1.5, 3, 12, 1, 0); g.shape(-3, 12, -1.5, 3, 15, 1, (x, y) => Math.hypot(x, y - 12) < 3, 0); g.box(-3, 5, -2, 3, 15, -1.5, c(0x8fa6b0));
      for (const x of [-6.5, -4, 4, 6.5]) { g.cyl(x, 1.25, 5, 16, .5, pk); g.box(x - .75, 16, .5, x + .75, 16.75, 2, lt); g.box(x - .4, 18.5, .5, x + .4, 21, 1.5, gn); }
      g.shape(-3, 3, -1, 3, 7, 3, (x, y, z) => Math.hypot(x, z) < 3 - (y - 3) * .4, rk); g.box(-.5, 7, 0, .5, 9.5, 1, gn); g.box(-.4, 9.5, 0, .4, 10.4, .8, gn); g.box(-2, 8, -.25, -.5, 10.5, .25, gn); g.box(.5, 8, -.25, 2, 10.5, .25, gn); g.box(.5, 9, .5, .8, 12, .8, gn); g.box(-1, 6.5, 1, 1, 7.2, 2.5, gn);
      for (const [r, y] of [[7, .25], [5, 1.25], [3.5, 2.25]]) { g.shape(-r, 0, -1, r, y + .5, r * .5 + 1, (x, Y, z) => Math.hypot(x, z * 1.8) < r + .4, st); g.shape(-r, y, -1, r, y + .5, r * .5 + 1, (x, Y, z) => Math.hypot(x, z * 1.8) < r - .3, wt); } for (const x of [-6, 6]) { g.box(x - 1, .5, 2, x + 1, 2, 3.5, gn); g.box(x - .5, 2, 2.5, x + .5, 3, 4, gn); }
    },
    pantheon(g, c) { // +z faces the Rue Soufflot
      const st = c(0xddd2bb, T().UPLIT), s2 = c(0xccbfa4, T().UPLIT), lt = c(0xefe7d6, T().UPLIT), dm = c(0x8f9aa0, T().UPLIT), d2 = c(0x7f8b92, T().UPLIT), wd = c(0x3f4a3f), gd = c(0xd9b04a, T().METAL);
      g.box(-42, 0, -16, 42, 24, 16, st); g.box(-16, 0, -54, 16, 24, 40, st); for (const b of [[-42.5, 23, -16.5, 42.5, 24.5, 16.5], [-16.5, 23, -54.5, 16.5, 24.5, 40.5]]) g.box(...b, lt); g.box(-40, 24.5, -14, 40, 26, 14, dm); g.box(-14, 24.5, -52, 14, 26, 38, dm);
      for (const [d, at, a, b, n] of [['w', -42, -14, 14, 4], ['e', 42, -14, 14, 4], ['n', -54, -14, 14, 4]]) g.wins(d, at, a, b, n, 8, 3, 8, lt, s2, { depth: .5 });
      g.box(-18, 0, 40, 18, 2, 60, s2); for (let k = 0; k < 4; k++) g.box(-18, 0, 60 + k * .5, 18, 2 - k * .5, 60.5 + k * .5, s2); g.box(-17, 2, 40, 17, 21, 42, st); for (let k = 0; k < 6; k++) { const x = -15 + k * 6; g.cyl(x, 58, 2, 20, 1, lt); g.box(x - 1.5, 19, 56.5, x + 1.5, 20.5, 59.5, lt); } for (const x of [-15, 15]) for (const z of [46, 52]) g.cyl(x, z, 2, 20, 1, lt); g.box(-17, 20.5, 40, 17, 24, 60, st); g.poly([[-18, 24], [18, 24], [0, 31]], 40, 60.5, st); g.poly([[-15, 24.75], [15, 24.75], [0, 30]], 60, 60.5, s2); g.box(-2.5, 2, 42, 2.5, 11, 42.5, wd);
      g.box(-16, 24, -20, 16, 32, 12, st); g.cyl(0, -4, 32, 38, 14, st); g.cyl(0, -4, 38, 53, 10.5, s2); for (let k = 0; k < 32; k++) { const t = k * Math.PI / 16; g.cyl(Math.cos(t) * 14, -4 + Math.sin(t) * 14, 38, 51, .75, lt); } g.cyl(0, -4, 51, 53, 15, lt); g.cyl(0, -4, 53, 59, 11, st); g.cyl(0, -4, 58.5, 59.5, 11.75, lt);
      g.dome(0, 59.5, -4, 11, 14.5, (x, y, z) => ((Math.atan2(z + 4, x) / Math.PI * 8 + 16) % 1) < .16 ? d2 : dm); g.cyl(0, -4, 73, 80, 2.2, lt); g.dome(0, 80, -4, 2.4, 2.5, dm); g.box(-.25, 82, -4.25, .25, 87, -3.75, gd); g.box(-1.25, 84.5, -4.25, 1.25, 85, -3.75, gd);
    },
    invalides(g, c) {
      const st = c(0xdfd4bd, T().UPLIT), lt = c(0xefe7d6, T().UPLIT), s2 = c(0xcbbea3, T().UPLIT), au = c(0xe9b43a, T().METAL), a2 = c(0xc99428, T().METAL), dk = c(0x2c343b, T().GLASS), rf = c(0x74808a), wd = c(0x3f3a30);
      g.box(-28, 0, -28, 28, 28, 28, st); for (const y of [13, 27]) g.box(-28.5, y, -28.5, 28.5, y + 1, 28.5, lt); g.box(-26, 28, -26, 26, 29.5, 26, rf); for (const d of ['n', 's', 'e', 'w']) { const at = d === 's' || d === 'e' ? 28 : -28; g.wins(d, at, -27, -8, 3, 4, 2.5, 6, lt, dk, { arch: 1 }); g.wins(d, at, 8, 27, 3, 4, 2.5, 6, lt, dk, { arch: 1 }); g.wins(d, at, -27, -8, 3, 17, 2.5, 6, lt, dk); g.wins(d, at, 8, 27, 3, 17, 2.5, 6, lt, dk); }
      g.box(-9, 0, 28, 9, 29, 31, st); g.poly([[-10, 29], [10, 29], [0, 35]], 27, 31.5, lt); for (const x of [-8, -4.5, 4.5, 8]) for (const y of [0, 14]) g.cyl(x, 31, y, y + 13, .8, lt); g.wins('s', 31, -2.5, 2.5, 1, 0, 4, 7, lt, wd, { arch: 1, depth: 2 });
      g.cyl(0, 0, 29, 36, 16, st); g.cyl(0, 0, 36, 50, 12.5, s2); for (let k = 0; k < 24; k++) { const t = k * Math.PI / 12; g.cyl(Math.cos(t) * 14, Math.sin(t) * 14, 36, 48.5, .75, lt); const u = t + .13; g.box(Math.cos(u) * 12.5 - .75, 39, Math.sin(u) * 12.5 - .75, Math.cos(u) * 12.5 + .75, 46, Math.sin(u) * 12.5 + .75, dk); } g.cyl(0, 0, 48.5, 50.5, 15, lt); g.cyl(0, 0, 50.5, 58, 12, st); g.cyl(0, 0, 57.5, 58.5, 13, lt);
      g.dome(0, 58.5, 0, 12.8, 21, (x, y, z) => { const t = (Math.atan2(z, x) / Math.PI * 6 + 12) % 1; return t < .2 || t > .8 ? au : (y | 0) % 4 === 0 ? au : a2; }); g.cyl(0, 0, 78, 88, 3, au); for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3; g.box(Math.cos(t) * 3 - .75, 80, Math.sin(t) * 3 - .75, Math.cos(t) * 3 + .75, 86, Math.sin(t) * 3 + .75, dk); } g.shape(-3, 88, -3, 3, 105, 3, (x, y, z) => Math.hypot(x, z) < 2.6 * (1 - (y - 88) / 17), au); g.box(-.5, 104, -.5, .5, 108, .5, au);
    },
    montmartre(g, c) { // the hill and the white basilica, seen from all over the city
      const gr = c(0x6f8f4c, T().GROUND), g2 = c(0x7d9c57, T().GROUND), w = c(0xf4f0e6, T().UPLIT), w2 = c(0xe2dccd, T().UPLIT), dk = c(0x39424a, T().GLASS), H = [0xddd0b4, 0xe3d8c0, 0xd1c3a6, 0xe6dcc8].map(q => c(q)), zn = c(0x8f999f), st = c(0xcfc4ae);
      const top = (x, z) => 68 * Math.pow(Math.max(0, 1 - Math.hypot(x / 145, z / 125)), .72);
      g.shape(-150, 0, -130, 150, 70, 130, (x, y, z) => y < top(x, z), (x, y, z) => (Math.floor(x / 5) + Math.floor(z / 5)) & 1 ? gr : g2);
      for (let i = -9; i < 9; i++) for (let j = -8; j < 8; j++) { const x = i * 16 + 5, z = j * 15 + 5, h = top(x, z); if (h < 3 || Math.hypot(x, z) < 62 || z > 20 && Math.abs(x) < 46) continue; const k = ((i * 7 + j * 13) % 4 + 4) % 4, t = h + 13 + k * 2; g.box(x - 6, Math.max(0, h - 14), z - 5.5, x + 6, t, z + 5.5, (a, y, b) => y > h && y % 4 < 2 && (Math.floor(a + b) & 1) && y < t - 2 ? dk : H[k]); g.box(x - 5, t, z - 4.5, x + 5, t + 2, z + 4.5, zn); }
      for (let q = 0; q < 70; q++) g.box(-6, 0, 118 - q * 1.05, 6, Math.min(66, q * .97), 119.2 - q * 1.05, st);
      const B = 66; g.box(-18, B - 12, -40, 18, B + 22, 26, w); g.box(-25, B - 12, -26, 25, B + 18, 10, w); g.box(-20, B - 10, 26, 20, B + 12, 34, w); for (const x of [-10, 0, 10]) { g.box(x - 3, B, 28, x + 3, B + 7, 36, 0); g.box(x - 3, B, 27, x + 3, B + 8, 28, dk); } g.poly([[-14, B + 22], [14, B + 22], [0, B + 30]], 20, 27, w);
      const cup = (x, z, y, r, h) => { g.cyl(x, z, y, y + r * 1.1, r, w2); for (let k = 0; k < 10; k++) { const t = k * Math.PI / 5; g.box(x + Math.cos(t) * r - 1, y + 1, z + Math.sin(t) * r - 1, x + Math.cos(t) * r + 1, y + r * .9, z + Math.sin(t) * r + 1, dk); } g.shape(x - r - 1, y + r, z - r - 1, x + r + 1, y + r + h, z + r + 1, (a, Y, b) => { const t = (Y - y - r) / h; return Math.hypot(a - x, b - z) < r * 1.05 * Math.pow(1 - t, .62); }, w); g.cyl(x, z, y + r + h - 2, y + r + h + 4, Math.max(1, r * .16), w2); };
      cup(0, -6, B + 22, 10.5, 27); for (const [x, z] of [[-16, -22], [16, -22], [-16, 12], [16, 12]]) cup(x, z, B + 18, 5, 13); g.box(-5, B, -58, 5, B + 62, -48, w); g.shape(-5, B + 62, -58, 5, B + 80, -48, (x, y, z) => Math.hypot(x, z + 53) < 5 * Math.pow(1 - (y - B - 62) / 18, .6), w);
    }
  });
}
if (typeof module !== 'undefined') module.exports = CityLandmarks;
