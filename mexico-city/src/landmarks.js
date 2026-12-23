/* Hand-built voxel landmarks. Runs in the workers next to CityWorker (and once on the page,
   for the list of positions). Every model is written in metres around its own centre,
   then carved into a grid of 0.25 or 0.5 m voxels. */
function CityLandmarks() {
  'use strict';
  const G = globalThis;

  // Ground the generator must keep free. kind: 1 grass, 4 plaza, 6 bare earth. force also removes streets.
  G.CLEAR = [
    { x0: -88, x1: 91, z0: -79, z1: 62, kind: 4 },                    // Zocalo
    { x0: -104, x1: 116, z0: -132, z1: -90, kind: 4 },                // atrium
    { x0: -62, x1: 72, z0: -268, z1: -125, kind: 4, force: 1 },       // cathedral
    { x0: 103, x1: 328, z0: -119, z1: 77, kind: 4, force: 1 },        // Palacio Nacional
    { x0: 101, x1: 232, z0: -346, z1: -222, kind: 6, force: 1 },      // Templo Mayor
    { x0: -105, x1: -23, z0: 78, z1: 125, kind: 4 }, { x0: -3, x1: 86, z0: 78, z1: 125, kind: 4 },
    { x0: -924, x1: -840, z0: -256, z1: -98, kind: 4 },               // Bellas Artes
    { x0: -807, x1: -771, z0: -51, z1: -8, kind: 4 },                 // Torre Latino
    { x0: -1190, x1: -1151, z0: -121, z1: -96, kind: 4 },             // Hemiciclo
    { x0: -2362, x1: -2203, z0: -146, z1: -12, kind: 4 },             // Monumento a la Revolucion
    { x0: -1748, x1: -1690, z0: -168, z1: -150, kind: 4 },            // Caballito
    { x0: -1834, x1: -1779, z0: -162, z1: -110, kind: 4 },            // El Moro
    { x0: -2674, x1: -2644, z0: 529, z1: 559, kind: 4 },              // Cuauhtemoc
    { x0: -3128, x1: -3100, z0: 843, z1: 871, kind: 1, trees: 1 },    // Glorieta del Ahuehuete
    { x0: -3518, x1: -3474, z0: 1096, z1: 1140, kind: 4 },            // Angel
    { x0: -3895, x1: -3863, z0: 1365, z1: 1397, kind: 4 },            // Diana
    { x0: -4296, x1: -4272, z0: 1670, z1: 1695, kind: 4 },            // Estela
    { x0: -4640, x1: -4600, z0: 1867, z1: 1911, kind: 4 },            // Altar a la Patria
    { x0: -4942, x1: -4816, z0: 2005, z1: 2081, kind: 4 },            // Castillo
    // Coyoacan. cx, cz, w, d, a: a rectangle turned by a radians
    { x0: -1791.5, x1: -1758, z0: 8905, z1: 8940, kind: 4, force: 1 },                    // Casa Azul
    { cx: -1919, cz: 9603, w: 78, d: 76, a: -2.0385, kind: 4 },                           // San Juan Bautista and its convent
    { cx: -1895, cz: 9490.5, w: 17, d: 17, a: 0, kind: 4 },                               // kiosk
    { cx: -2030, cz: 9523, w: 21, d: 21, a: 0, kind: 4 },                                 // coyote fountain
    { cx: -2097, cz: 9526, w: 18, d: 7, a: -2, kind: 4 },                                 // garden arches
    // soft: only stops invented buildings; mapped ones, lawns and paths stay
    { cx: -1912, cz: 9527, w: 150, d: 140, a: -.467, kind: 4, soft: 1, keep: 1 }
  ];
  for (const c of G.CLEAR) if (c.a !== undefined) { const r = Math.abs(Math.cos(c.a)), q = Math.abs(Math.sin(c.a)), X = (c.w * r + c.d * q) / 2, Z = (c.w * q + c.d * r) / 2; Object.assign(c, { x0: c.cx - X, x1: c.cx + X, z0: c.cz - Z, z1: c.cz + Z }); }
  G.inClear = (c, x, z, m = 0) => { if (x < c.x0 - m || x > c.x1 + m || z < c.z0 - m || z > c.z1 + m) return false; if (!c.a) return true; const dx = x - c.cx, dz = z - c.cz, r = Math.cos(c.a), q = Math.sin(c.a); return Math.abs(dx * r - dz * q) < c.w / 2 + m && Math.abs(dx * q + dz * r) < c.d / 2 + m; };
  G.PLAZA = [-1950, 9540];

  // keep these views open: [x, z, radius]
  G.NOTREE = [[-3496, 1118, 62], [-3538, 1152, 26], [-3879, 1381, 40], [-3904, 1400, 18], [-1163, -80, 22], [-874, -100, 34], [-2659, 544, 34], [-1700, -135, 52], [-1688, -84, 42], [-4310, 1668, 26], [-4284, 1682, 24], [-842, -110, 14], [-1790, 8950, 24], [-2030, 9523, 20], [-1895, 9490, 17], [-1962, 9564, 30], [-2100, 9528, 12]];

  // cx, cz: centre in the world. w, d, h: size in metres. v: voxel size. y: base height.
  G.LANDMARKS = [
    { id: 'catedral', cx: 5, cz: -195, w: 136, d: 146, h: 70, v: .5 },
    { id: 'palacio', cx: 222, cz: -21, w: 212, d: 196, h: 32, v: .5 },
    { id: 'asta', cx: 0, cz: 0, w: 12, d: 12, h: 54, v: .5 },
    { id: 'templo', cx: 166, cz: -284, w: 130, d: 124, h: 14, v: .5 },
    { id: 'ayunta1', cx: -64, cz: 102, w: 84, d: 48, h: 30, v: .5 },
    { id: 'ayunta2', cx: 41, cz: 102, w: 90, d: 48, h: 30, v: .5 },
    { id: 'bellas', cx: -881.5, cz: -190, w: 84, d: 126, h: 56, v: .5 },
    { id: 'latino', cx: -789, cz: -29.5, w: 38, d: 44, h: 206, v: .5 },
    { id: 'hemiciclo', cx: -1170.5, cz: -108, w: 36, d: 20, h: 12, v: .25 },
    { id: 'caballito', cx: -1708, cz: -161, w: 28, d: 14, h: 31, v: .5 },
    { id: 'moro', cx: -1806, cz: -136, w: 54, d: 52, h: 116, v: .5 },
    { id: 'revolucion', cx: -2281, cz: -77, w: 50, d: 50, h: 70, v: .5 },
    { id: 'cuauhtemoc', cx: -2659, cz: 544, w: 24, d: 24, h: 25, v: .5 },
    { id: 'angel', cx: -3496, cz: 1118, w: 38, d: 38, h: 48, v: .25 },
    { id: 'diana', cx: -3879, cz: 1381, w: 30, d: 30, h: 13, v: .25 },
    { id: 'estela', cx: -4284, cz: 1682.5, w: 20, d: 20, h: 106, v: .5 },
    { id: 'altar', cx: -4620, cz: 1889, w: 38, d: 40, h: 26, v: .5 },
    { id: 'castillo', cx: -4879, cz: 2043, w: 124, d: 74, h: 40, v: .5, y: 44 },
    // rot turns the model so that its front (+z) faces the right way
    { id: 'casaazul', cx: -1774.5, cz: 8922.5, w: 34, d: 35, h: 12, v: .25 },
    { id: 'parroquia', cx: -1919, cz: 9603, w: 76, d: 74, h: 36, v: .5, rot: -2.0385 },
    { id: 'kiosko', cx: -1895, cz: 9490.5, w: 16, d: 16, h: 12, v: .25 },
    { id: 'coyotes', cx: -2030, cz: 9523, w: 20, d: 20, h: 7, v: .25 },
    { id: 'arcos', cx: -2097, cz: 9526, w: 17, d: 5, h: 10, v: .25, rot: -2 }
  ];

  function Grid(o) {
    const v = o.v, nx = Math.round(o.w / v) + 2, nz = Math.round(o.d / v) + 2, ny = Math.round(o.h / v) + 3, L = nx * nz, V = new Uint16Array(L * ny);
    const X = x => Math.round((x + o.w / 2) / v) + 1, Z = z => Math.round((z + o.d / 2) / v) + 1, Y = y => Math.round(y / v) + 1;
    const cl = (a, m) => a < 1 ? 1 : a > m - 1 ? m - 1 : a;
    const g = {
      V, nx, ny, nz, v,
      // c: palette index, 0 to carve, or a function of the metre position
      box(x0, y0, z0, x1, y1, z1, c) {
        const f = typeof c === 'function', a0 = cl(X(x0), nx), a1 = cl(X(x1), nx), b0 = cl(Y(y0), ny), b1 = cl(Y(y1), ny), c0 = cl(Z(z0), nz), c1 = cl(Z(z1), nz);
        for (let y = b0; y < b1; y++) for (let z = c0; z < c1; z++) {
          const k = (y * nz + z) * nx;
          if (!f) V.fill(c, k + a0, k + a1);
          else for (let x = a0; x < a1; x++) { const q = c((x - .5) * v - o.w / 2, (y - .5) * v, (z - .5) * v - o.d / 2); if (q >= 0) V[k + x] = q; }
        }
      },
      // any solid of revolution or implicit shape inside a bounding box
      shape(x0, y0, z0, x1, y1, z1, inside, c) { g.box(x0, y0, z0, x1, y1, z1, (x, y, z) => inside(x, y, z) ? (typeof c === 'function' ? c(x, y, z) : c) : -1); },
      cyl(x, z, y0, y1, r, c, r0 = 0) { g.shape(x - r, y0, z - r, x + r, y1, z + r, (a, _, b) => { const d = Math.hypot(a - x, b - z); return d <= r && d >= r0; }, c); },
      dome(x, y, z, r, ry, c, r0 = 0) { g.shape(x - r, y, z - r, x + r, y + ry, z + r, (a, h, b) => { const d = ((a - x) ** 2 + (b - z) ** 2) / (r * r) + ((h - y) / ry) ** 2; return d <= 1 && d >= r0 * r0; }, c); },
      // slab on a facade: d = n s e w, at = wall plane, e0..e1 = distance outwards
      slab(d, at, a0, a1, y0, y1, e0, e1, c) {
        if (d === 's') g.box(a0, y0, at + e0, a1, y1, at + e1, c); else if (d === 'n') g.box(a0, y0, at - e1, a1, y1, at - e0, c);
        else if (d === 'e') g.box(at + e0, y0, a0, at + e1, y1, a1, c); else g.box(at - e1, y0, a0, at - e0, y1, a1, c);
      },
      wins(d, at, a0, a1, n, y, w, h, frame, glass, q = {}) {
        for (let k = 0; k < n; k++) {
          const c = a0 + (k + .5) * (a1 - a0) / n, dp = q.depth || 1;
          if (q.skip && q.skip(k, c)) continue;
          if (frame) g.slab(d, at, c - w / 2 - v, c + w / 2 + v, y - v, y + h + (q.arch ? 0 : v) + v, 0, v, frame);
          g.slab(d, at, c - w / 2, c + w / 2, y, y + h, -dp, v, 0);
          if (glass) g.slab(d, at, c - w / 2, c + w / 2, y, y + h, -dp - v, -dp, glass);
          if (q.arch) for (let t = 0; t < w / 2; t += v) { const hw = Math.sqrt(Math.max(0, w * w / 4 - t * t)); if (frame) g.slab(d, at, c - hw - v, c + hw + v, y + h + t, y + h + t + 2 * v, 0, v, frame); g.slab(d, at, c - hw, c + hw, y + h + t, y + h + t + v, -dp, v, 0); if (glass) g.slab(d, at, c - hw, c + hw, y + h + t, y + h + t + v, -dp - v, -dp, glass); }
          if (q.sill) g.slab(d, at, c - w / 2 - .5, c + w / 2 + .5, y - 1, y - .5, 0, 1, q.sill);
        }
      },
      merlons(x0, z0, x1, z1, y, h, step, c) {
        g.shape(x0, y, z0, x1, y + h, z1, (x, _, z) => (x < x0 + 1 || x > x1 - 1) && ((z - z0) / step % 1) < .55 || (z < z0 + 1 || z > z1 - 1) && ((x - x0) / step % 1) < .55, c);
      },
      poly(pts, z0, z1, c) { // extrude an x/y outline along z
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        g.shape(Math.min(...xs), Math.min(...ys), z0, Math.max(...xs), Math.max(...ys), z1, (x, y) => {
          let i = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) if (pts[a][1] > y !== pts[b][1] > y && x < (pts[b][0] - pts[a][0]) * (y - pts[a][1]) / (pts[b][1] - pts[a][1]) + pts[a][0]) i = !i; return i;
        }, c);
      }
    };
    return g;
  }

  const BUILD = {
    catedral(g, c) {
      const T = G.T, st = c(0xa79e90, T.UPLIT), st2 = c(0x938a7d, T.UPLIT), lt = c(0xcac2b2, T.UPLIT), mar = c(0xe9e4d6, T.UPLIT), rf = c(0xa39a8d), dk = c(0x2a2f35, T.GLASS), wood = c(0x5a3a26), dm = c(0xb8ac93, T.UPLIT), dm2 = c(0xc99f45, T.UPLIT), gold = c(0xd9a93a, T.METAL), bell = c(0x6b5a3a, T.METAL);
      const A = -25;
      g.box(A - 30, 0, -62, A + 30, 19, 60, st); g.box(A - 30, 19, -62, A + 30, 20, 60, rf); g.box(A - 10, 0, -69, A + 10, 24, -62, st);
      for (let z = -58; z < 58; z += 8) for (const s of [-1, 1]) { g.box(A + s * 30 - (s < 0 ? 1.5 : 0), 0, z - 1, A + s * 30 + (s > 0 ? 1.5 : 0), 21, z + 1, st2); g.box(A + s * 30 - 1, 21, z - 1, A + s * 30 + 1, 23, z + 1, lt); g.poly([[A + s * 28, 20], [A + s * 18, 27], [A + s * 18, 25], [A + s * 26, 20]], z - .5, z + .5, st2); }
      for (const s of ['e', 'w']) { g.wins(s, s === 'e' ? A + 30 : A - 30, -58, 54, 14, 5, 2, 5, lt, dk, { arch: 1 }); g.wins(s, s === 'e' ? A + 30 : A - 30, -58, 54, 14, 14, 1.5, 1.5, lt, dk); }
      g.box(A - 19, 20, -60, A + 19, 27, 60, st); g.box(A - 19.5, 26.5, -60, A + 19.5, 27.5, 60, lt);
      for (const s of ['e', 'w']) g.wins(s, s === 'e' ? A + 19 : A - 19, -58, 50, 14, 22, 2, 2, lt, dk, { arch: 1 });
      g.shape(A - 8, 27, -60, A + 8, 38, 60, (x, y) => y < 31 || Math.hypot(x - A, y - 31) < 8 && y < 38, (x, y, z) => ((z + 60) % 8) < 1 ? lt : dm);
      g.shape(A - 19, 27, -12, A + 19, 38, 6, (x, y, z) => y < 31 || Math.hypot(z + 3, y - 31) < 8.5, dm);
      g.wins('e', A + 19, -8, 2, 1, 23, 3, 5, lt, dk, { arch: 1 }); g.wins('w', A - 19, -8, 2, 1, 23, 3, 5, lt, dk, { arch: 1 });
      // dome by Tolsa
      g.cyl(A, -3, 34, 43, 9.5, st); g.cyl(A, -3, 42.5, 43.5, 10.5, lt); g.cyl(A, -3, 34, 35, 10.5, lt);
      for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4 + .39, x = A + Math.cos(t) * 9.5, z = -3 + Math.sin(t) * 9.5; g.box(x - 1, 36, z - 1, x + 1, 41, z + 1, dk); const u = k * Math.PI / 4, X = A + Math.cos(u) * 9.8, Z = -3 + Math.sin(u) * 9.8; g.box(X - .5, 35, Z - .5, X + .5, 45, Z + .5, lt); }
      g.dome(A, 43.5, -3, 9.5, 10, (x, y, z) => { const t = (Math.atan2(z + 3, x - A) / Math.PI * 4 + 8) % 1; return t < .16 || t > .84 ? lt : ((y | 0) & 1) ? dm2 : dm; });
      g.cyl(A, -3, 53, 58, 2, st); g.wins('s', -1, A - 2, A + 2, 1, 54, 1, 2.5, 0, dk); g.dome(A, 58, -3, 2.5, 2.5, dm2); g.box(A - .25, 60, -3.25, A + .25, 64, -2.75, gold); g.box(A - 1, 62, -3.25, A + 1, 62.5, -2.75, gold);
      // front
      g.box(A - 30, 0, 58, A + 30, 23, 65, st); g.box(A - 9, 0, 62, A + 9, 33, 67, st); g.box(A - 20, 0, 63, A - 10, 25, 66.5, st); g.box(A + 10, 0, 63, A + 20, 25, 66.5, st);
      for (const y of [11.5, 22.5]) g.box(A - 30.5, y, 58, A + 30.5, y + 1, 66, lt);
      for (const y of [11.5, 22, 32.5]) g.box(A - 9.5, y, 62, A + 9.5, y + 1, 68, lt);
      for (const x of [-8, -5.5, 5.5, 8]) { g.box(A + x - .75, 0, 67, A + x + .75, 11.5, 68, lt); g.box(A + x - .5, 12.5, 67, A + x + .5, 22, 68, mar); }
      g.box(A - 4, 14, 67, A + 4, 21, 67.5, mar); g.shape(A - 3, 15, 67.5, A + 3, 20.5, 68, (x, y) => Math.sin(x * 4.1) * Math.sin(y * 3.7) > -.1, mar);
      for (const x of [-15, 15]) { for (const k of [-4, 4]) { g.box(A + x + k - .5, 0, 66.5, A + x + k + .5, 11.5, 67.5, lt); g.box(A + x + k - .5, 12.5, 66.5, A + x + k + .5, 22, 67, lt); } g.box(A + x - 2.5, 14, 66.5, A + x + 2.5, 20, 67, mar); g.wins('s', 66.5, A + x - 2, A + x + 2, 1, 0, 4, 6, lt, wood, { arch: 1, depth: 2 }); g.shape(A + x - 5, 25, 63, A + x + 5, 29, 66, (a, y) => Math.abs(a - A - x) < 5 - (y - 25) * 1.2, lt); }
      g.wins('s', 67, A - 3, A + 3, 1, 0, 5, 7, lt, wood, { arch: 1, depth: 2.5 });
      g.wins('s', 67, A - 3, A + 3, 1, 25, 4, 4, lt, dk, { arch: 1 });
      g.box(A - 6, 33.5, 61, A + 6, 39, 66, st); g.box(A - 6.5, 39, 61, A + 6.5, 40, 66.5, lt); g.shape(A - 2.5, 34, 66, A + 2.5, 39, 66.5, (x, y) => Math.hypot(x - A, y - 36.5) < 2.4, mar); g.box(A - .25, 36.5, 66.5, A + .25, 38.5, 67, dk); g.box(A, 36.5, 66.5, A + 1.5, 37, 67, dk);
      for (const [x, y] of [[0, 40], [-5.5, 39.5], [5.5, 39.5]]) { g.box(A + x - .75, y, 63.5, A + x + .75, y + 1, 65, lt); g.box(A + x - .5, y + 1, 64, A + x + .5, y + 4, 65, mar); g.box(A + x - 1, y + 2.5, 64, A + x + 1, y + 3, 64.5, mar); }
      g.merlons(A - 30, 58, A + 30, 65.5, 23.5, 1.5, 2, lt);
      for (const s of [-1, 1]) { // bell towers
        const X = A + s * 22, Z0 = 56;
        g.box(X - 9, 0, Z0 - 9, X + 9, 25, Z0 + 10, st); for (const y of [11.5, 24]) g.box(X - 9.5, y, Z0 - 9.5, X + 9.5, y + 1, Z0 + 10.5, lt);
        g.wins('s', Z0 + 10, X - 5, X + 5, 1, 14, 2, 4, lt, dk, { arch: 1 }); g.wins(s > 0 ? 'e' : 'w', X + s * 9, Z0 - 4, Z0 + 4, 1, 14, 2, 4, lt, dk, { arch: 1 });
        g.box(X - 8, 25, Z0 - 8, X + 8, 42, Z0 + 8, st); g.box(X - 5, 26, Z0 - 5, X + 5, 41, Z0 + 5, 0);
        for (const d of ['n', 's', 'e', 'w']) { const at = d === 's' ? Z0 + 8 : d === 'n' ? Z0 - 8 : d === 'e' ? X + 8 : X - 8, m = d === 'n' || d === 's' ? X : Z0; g.wins(d, at, m - 7.5, m + 7.5, 3, 27, 2, 10, lt, 0, { arch: 1, depth: 4 }); }
        g.box(X - 9, 41, Z0 - 9, X + 9, 42.5, Z0 + 9, lt); g.merlons(X - 9, Z0 - 9, X + 9, Z0 + 9, 42.5, 1.5, 2, lt);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.box(X + a * 7.5 - .75, 42.5, Z0 + b * 7.5 - .75, X + a * 7.5 + .75, 46.5, Z0 + b * 7.5 + .75, lt); }
        g.dome(X, 30, Z0, 2, 4, bell); g.cyl(X, Z0, 29, 31, 2.5, bell);
        g.box(X - 5.5, 42, Z0 - 5.5, X + 5.5, 52, Z0 + 5.5, st); g.box(X - 3.5, 43, Z0 - 3.5, X + 3.5, 51, Z0 + 3.5, 0);
        for (const d of ['n', 's', 'e', 'w']) { const at = d === 's' ? Z0 + 5.5 : d === 'n' ? Z0 - 5.5 : d === 'e' ? X + 5.5 : X - 5.5, m = d === 'n' || d === 's' ? X : Z0; g.wins(d, at, m - 2, m + 2, 1, 44, 3, 4, lt, 0, { arch: 1, depth: 3 }); }
        g.box(X - 6.5, 51.5, Z0 - 6.5, X + 6.5, 53, Z0 + 6.5, lt);
        g.shape(X - 7, 53, Z0 - 7, X + 7, 64, Z0 + 7, (x, y, z) => { const t = (y - 53) / 11; return Math.hypot(x - X, z - Z0) < 6 * Math.pow(1 - t, .36) * (1 - .24 * Math.sin(Math.PI * t)) + (t < .08 ? .7 : 0); }, (x, y) => y < 54 || y > 61.5 ? lt : dm);
        g.dome(X, 63, Z0, 1.5, 2, lt); g.box(X - .25, 64, Z0 - .25, X + .25, 69, Z0 + .25, gold); g.box(X - 1, 67, Z0 - .25, X + 1, 67.5, Z0 + .25, gold);
      }
      // Sagrario Metropolitano: red tezontle wings, churrigueresque screens
      const S = 37, Q = 42, tz = c(0x7f4c43, T.UPLIT), tz2 = c(0x6f423a, T.UPLIT), cr = c(0xd2c6ad, T.UPLIT), cr2 = c(0xb9ab90, T.UPLIT);
      g.box(S - 25, 0, Q - 24, S + 25, 12, Q + 23, tz); g.box(S - 25, 0, Q - 24, S + 25, 1, Q + 23, cr2); g.box(S - 24, 11.5, Q - 23, S + 24, 12.5, Q + 22, rf);
      g.shape(S - 25, 0, Q + 21, S + 25, 19, Q + 23, (x, y) => y < 19 - Math.max(0, Math.floor((Math.abs(x - S) - 9) / 2.5) * 1.3), tz); g.shape(S + 23, 0, Q - 24, S + 25, 19, Q + 23, (x, y, z) => y < 19 - Math.max(0, Math.floor((Math.abs(z - Q) - 9) / 2.5) * 1.3), tz);
      g.shape(S - 25.5, 0, Q + 21, S + 25.5, 20, Q + 23.5, (x, y) => { const h = 19 - Math.max(0, Math.floor((Math.abs(x - S) - 9) / 2.5) * 1.3); return y >= h && y < h + .8; }, cr); g.shape(S + 23, 0, Q - 24, S + 25.5, 20, Q + 23, (x, y, z) => { const h = 19 - Math.max(0, Math.floor((Math.abs(z - Q) - 9) / 2.5) * 1.3); return y >= h && y < h + .8; }, cr);
      for (const a of [-20, -14, 14, 20]) { g.wins('s', Q + 23, S + a - 2, S + a + 2, 1, 5, 2, 3, cr, dk); g.wins('e', S + 25, Q + a - 2, Q + a + 2, 1, 5, 2, 3, cr, dk); }
      g.box(S - 9, 0, Q - 24, S + 9, 18, Q + 22, tz); g.box(S - 25, 0, Q - 9, S + 24, 18, Q + 9, tz); g.box(S - 9.5, 17.5, Q - 24, S + 9.5, 18.5, Q + 22, cr2); g.box(S - 25, 17.5, Q - 9.5, S + 24, 18.5, Q + 9.5, cr2);
      g.cyl(S, Q, 18, 26, 8, tz); g.cyl(S, Q, 25.5, 26.5, 9, cr); g.dome(S, 26.5, Q, 8, 8, (x, y, z) => ((Math.atan2(z - Q, x - S) / Math.PI * 4 + 8) % 1) < .2 ? cr : dm); g.cyl(S, Q, 34, 37, 1.5, cr); g.box(S - .25, 37, Q - .25, S + .25, 40, Q + .25, gold);
      for (const d of ['s', 'e']) {
        const at = d === 's' ? Q + 23 : S + 25, m = d === 's' ? S : Q;
        g.slab(d, at, m - 9, m + 9, 0, 19, 0, 1.5, cr2);
        for (let y = 19; y < 25; y += .5) { const w = 9 * Math.sqrt(Math.max(0, 1 - ((y - 19) / 6) ** 2)); g.slab(d, at, m - w, m + w, y, y + .5, -1, 1.5, cr2); }
        for (const a of [-7.5, -5, 5, 7.5]) for (let y = 0; y < 18; y += .5) { const w = .5 + .5 * Math.abs(Math.sin(y * .9)); g.slab(d, at, m + a - w, m + a + w, y, y + .5, 1.5, 2.5, cr); }
        for (const y of [9, 18]) g.slab(d, at, m - 9.5, m + 9.5, y, y + 1, 1, 3, cr);
        g.wins(d, at + 1.5, m - 2, m + 2, 1, 0, 4, 5, cr, wood, { arch: 1, depth: 2.5 }); g.wins(d, at + 1.5, m - 2, m + 2, 1, 11, 2, 3, cr, dk, { arch: 1, depth: 1 });
      }
    },
    palacio(g, c) {
      const T = G.T, tz = c(0x835046, T.UPLIT), tz2 = c(0x6b4a42, T.UPLIT), ca = c(0xc4b79f, T.UPLIT), rf = c(0xa8604a), rf2 = c(0xb4a798), dk = c(0x2a3138, T.GLASS), wood = c(0x54361f), iron = c(0x25282b), fl = c(0xa79f92, T.GROUND), gr = c(0x5f8a43, T.LEAF), gold = c(0xd0a23c, T.METAL), mar = c(0xe6dfcf, T.UPLIT);
      g.box(-104, 0, -96, 104, 18, 96, tz); g.box(-104, 0, -96, 104, 1, 96, tz2); g.box(-103, 17.5, -95, 103, 18.5, 95, (x, y, z) => (z + 200) % 38 < 19 ? rf : rf2);
      const pat = [[-86, -70, -48, -34], [-86, -20, -46, 20], [-86, 34, -48, 72], [-32, -78, 4, -36], [-32, -20, 6, 16], [-32, 32, 4, 76], [20, -80, 56, -30], [20, -12, 88, 36], [24, 50, 86, 82], [70, -80, 92, -30]];
      pat.forEach(([x0, z0, x1, z1], i) => {
        g.box(x0, 0, z0, x1, 20, z1, 0);
        const n = Math.round((x1 - x0) / 4), m = Math.round((z1 - z0) / 4);
        for (const y of [0, 6, 12]) { g.wins('n', z1, x0, x1, n, y ? y + 1 : 0, 2.5, y ? 2.5 : 3, ca, dk, { arch: 1, depth: 1.5 }); g.wins('s', z0, x0, x1, n, y ? y + 1 : 0, 2.5, y ? 2.5 : 3, ca, dk, { arch: 1, depth: 1.5 }); g.wins('w', x1, z0, z1, m, y ? y + 1 : 0, 2.5, y ? 2.5 : 3, ca, dk, { arch: 1, depth: 1.5 }); g.wins('e', x0, z0, z1, m, y ? y + 1 : 0, 2.5, y ? 2.5 : 3, ca, dk, { arch: 1, depth: 1.5 }); }
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        if (i % 3 === 1) { g.cyl(cx, cz, 0, 1, 4, ca); g.cyl(cx, cz, 0, 3, 1, ca); g.box(cx - 1, 3, cz - .5, cx + 1, 4.5, cz + .5, iron); } else for (const s of [-1, 1]) { g.box(cx + s * 8 - 5, 0, cz - 6, cx + s * 8 + 5, .5, cz + 6, gr); g.dome(cx + s * 8, 3, cz, 3, 3, gr); g.box(cx + s * 8 - .25, 0, cz - .25, cx + s * 8 + .25, 3, cz + .25, wood); }
      });
      for (const [d, at, a0, a1, n] of [['w', -104, -94, 94, 34], ['e', 104, -94, 94, 34], ['n', -96, -102, 102, 36], ['s', 96, -102, 102, 36]]) {
        const door = d === 'w' ? [-54, 0, 54] : [0], near = (k, a) => door.some(q => Math.abs(q - a) < 4.5);
        g.wins(d, at, a0, a1, n, 1.5, 2, 2.5, ca, dk, { skip: near }); g.wins(d, at, a0, a1, n, 7, 2, 3.5, ca, dk, { sill: iron, skip: near }); g.wins(d, at, a0, a1, n, 13, 2, 2.5, ca, dk, { sill: iron, skip: near });
        for (const y of [5.5, 11.5, 17.5]) g.slab(d, at, a0 - 2, a1 + 2, y, y + .5, 0, .5, ca);
        for (const q of door) { g.slab(d, at, q - 4.5, q + 4.5, 0, 18.5, 0, 1, ca); g.wins(d, at + (d === 'e' || d === 's' ? 1 : -1), q - 2, q + 2, 1, 0, 4, 5, 0, wood, { arch: 1, depth: 2 }); g.wins(d, at + (d === 'e' || d === 's' ? 1 : -1), q - 2, q + 2, 1, 10, 2.5, 4, 0, dk, { depth: 1 }); g.slab(d, at, q - 3.5, q + 3.5, 9, 9.5, 1, 2.5, iron); }
      }
      g.merlons(-104, -96, 104, 96, 18.5, 1.5, 2.5, ca);
      for (const s of [-1, 1]) { g.box(-104.5, 0, s * 90 - 6, -92, 21.5, s * 90 + 6, tz); g.wins('w', -104.5, s * 90 - 5, s * 90 + 5, 2, 7, 2, 3.5, ca, dk, { sill: iron }); g.wins('w', -104.5, s * 90 - 5, s * 90 + 5, 2, 14, 2, 3, ca, dk); g.wins('w', -104.5, s * 90 - 5, s * 90 + 5, 2, 1.5, 2, 2.5, ca, dk); g.merlons(-104.5, s * 90 - 6, -92, s * 90 + 6, 21.5, 1.5, 2, ca); }
      // the Dolores bell over the central balcony
      g.box(-105, 18.5, -4.5, -101, 25, 4.5, ca); g.wins('w', -105, -2, 2, 1, 19.5, 2, 3, mar, 0, { arch: 1, depth: 4 }); g.dome(-103, 20.5, 0, 1, 1.5, gold); g.box(-105.5, 25, -5, -100.5, 26, 5, mar); g.poly([[-105, 26], [-101, 26], [-101, 29], [-105, 29]], -2, 2, ca); g.shape(-105.5, 26, -1.5, -105, 29, 1.5, (x, y, z) => Math.hypot(y - 27.5, z) < 1.3, mar); g.box(-103.25, 29, -.25, -102.75, 32, .25, iron);
    },
    asta(g, c) { const T = G.T, s = c(0xc4bbae, T.UPLIT), p = c(0xe8e8e4, T.METAL); g.box(-5, 0, -5, 5, .5, 5, s); g.box(-3.5, .5, -3.5, 3.5, 1.5, 3.5, s); g.box(-1.5, 1.5, -1.5, 1.5, 3, 1.5, s); g.box(-.5, 3, -.5, .5, 26, .5, p); g.box(-.25, 26, -.25, .25, 52, .25, p); g.box(-.5, 52, -.5, .5, 53, .5, c(0xd9a93a, T.METAL)); },
    templo(g, c) {
      const T = G.T, a = c(0x82756a, T.STONE), b = c(0x94867a, T.STONE), e = c(0x6d6158, T.STONE), pl = c(0xc7b9a4, T.STONE), red = c(0x9c4436), blu = c(0x4f8791), w = c(0x9b8f84), rail = c(0x3b3f42);
      const col = (x, y, z) => (Math.floor(x * 2) * 3 + Math.floor(z * 2) * 7 + Math.floor(y * 2) * 5) % 7 < 3 ? a : (Math.floor(x + z)) % 3 ? b : e;
      g.merlons(-64, -61, 64, 61, 0, 1, 4, rail); g.box(-64, 1, -61, 64, 1.5, -60.5, rail); g.box(-64, 1, 60.5, 64, 1.5, 61, rail); g.box(-64, 1, -61, -63.5, 1.5, 61, rail); g.box(63.5, 1, -61, 64, 1.5, 61, rail);
      // nested building phases, broken open on the west side
      for (let k = 0; k < 6; k++) { const x0 = -46 + k * 7, z = 44 - k * 5.5, h = 1.5 + k * 1.3; g.shape(x0, 0, -z, 50 - k * 4, h, z, (x, y, q) => { const t = Math.min(x - x0, z - Math.abs(q), 50 - k * 4 - x); return t > y * .55 && (t < 5.5 || k === 5) && !(Math.sin(x * .31 + k) * Math.cos(q * .23) > .82 && y > h * .4); }, col); }
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const x0 = -46 + k * 7, h = 1.5 + k * 1.3; g.shape(x0 - 4, 0, s * 9 - 7, x0 + 3, h, s * 9 + 7, (x, y) => y < (x - x0 + 4) / 7 * h, (x, y) => (y * 2 | 0) & 1 ? pl : b); for (const q of [s * 9 - 7.5, s * 9 + 7]) g.shape(x0 - 5, 0, q - .5, x0 + 3, h + .5, q + 1, (x, y) => y < (x - x0 + 5) / 8 * h + 1, a); }
      for (const s of [-1, 1]) { g.box(-6, 8, s * 8 - 5, 8, 11, s * 8 + 5, s > 0 ? red : blu); g.box(-4, 8, s * 8 - 3, 6, 12, s * 8 + 3, 0); g.box(-6.5, 11, s * 8 - 5.5, 8.5, 11.5, s * 8 + 5.5, pl); g.box(-7, 8, s * 8 - 1.5, -4, 10.5, s * 8 + 1.5, 0); }
      for (const z of [-17, -1.5, 1.5, 17]) { g.box(-54, 0, z - 1, -50, 2, z + 1, pl); g.box(-55, .5, z - .5, -54, 1.5, z + .5, red); g.box(-53.5, 1.5, z - 1, -52.5, 2.5, z + 1, blu); }
      for (const [x, z, r] of [[-44, -54, 5], [-20, -53, 5], [6, -54, 4], [-30, 53, 5], [0, 54, 4], [30, 53, 5]]) for (let k = 0; k < 4; k++) g.box(x - r + k, k, z - r + k, x + r - k, k + 1, z + r - k, k === 3 ? pl : col);
      g.shape(-62, 2, -36, 60, 2.5, -34, (x) => true, w); for (let x = -60; x < 60; x += 6) g.box(x, 0, -35.5, x + .5, 2, -34.5, rail);
    },
    ayunta(g, c, W, D) {
      const T = G.T, ca = c(0xb7a78f, T.UPLIT), ca2 = c(0xa5957e, T.UPLIT), lt = c(0xd6cab4, T.UPLIT), dk = c(0x2a3138, T.GLASS), iron = c(0x25282b), rf = c(0xa8604a), til = c(0x3f6fae, T.UPLIT), sh = c(0x3a322c);
      const x = W / 2 - 1.5, z = D / 2 - 3;
      g.box(-x, 0, -z, x, 21, z, ca); g.box(-x + 1, 20.5, -z + 1, x - 1, 21.5, z - 1, rf); g.box(-x + 14, 0, -6, x - 14, 24, 8, 0);
      const n = Math.round(W / 4.6);
      g.box(-x + 1, 0, -z + .5, x - 1, 5, -z + 4.5, 0); g.box(-x + 1, 0, -z + 4.5, x - 1, 5.5, -z + 5, (a) => (Math.floor(a / 2.5) & 1) ? dk : sh);
      for (let k = 0; k <= n; k++) { const a = -x + 1 + k * (2 * x - 2) / n; g.box(a - .75, 0, -z, a + .75, 5, -z + 1, lt); } // portales
      for (let k = 0; k < n; k++) { const a = -x + 1 + (k + .5) * (2 * x - 2) / n; g.shape(a - 2.5, 3, -z, a + 2.5, 5.5, -z + 1, (p, y) => Math.hypot(p - a, y - 3) > 1.7, lt); }
      for (const [d, at, h, m] of [['n', -z, x, n], ['s', z, x, n], ['e', x, z, 9], ['w', -x, z, 9]]) {
        g.wins(d, at, -h + 1, h - 1, m, 7.5, 1.5, 3, lt, dk, { sill: iron }); g.wins(d, at, -h + 1, h - 1, m, 13, 1.5, 3, lt, dk, { sill: iron }); if (d !== 'n') g.wins(d, at, -h + 1, h - 1, m, 1, 2, 3, lt, dk);
        for (const y of [6, 11.5, 17.5, 20.5]) g.slab(d, at, -h, h, y, y + .5, 0, 1, lt); g.wins(d, at, -h + 1, h - 1, m, 18.5, 1, 1, 0, til);
      }
      g.merlons(-x, -z, x, z, 21.5, 1, 2, lt);
      for (const s of [-1, 1]) { g.box(s * (x - 4) - 4, 0 + 21, -z, s * (x - 4) + 4, 26, -z + 8, ca2); g.wins('n', -z, s * (x - 4) - 3.5, s * (x - 4) + 3.5, 2, 22, 1.5, 2, lt, dk, { arch: 1 }); g.box(s * (x - 4) - 4.5, 26, -z - .5, s * (x - 4) + 4.5, 27, -z + 8.5, lt); g.merlons(s * (x - 4) - 4.5, -z - .5, s * (x - 4) + 4.5, -z + 8.5, 27, 1, 2, lt); g.box(s * (x - 4) - .25, 27, -z + 3.5, s * (x - 4) + .25, 30, -z + 4, iron); }
    },
    bellas(g, c) {
      const T = G.T, m = c(0xeee9dc, T.UPLIT), m2 = c(0xdcd5c4, T.UPLIT), m3 = c(0xf8f5ec, T.UPLIT), dk = c(0x2c3640, T.GLASS), or = c(0xd67a28, T.UPLIT), ye = c(0xe9b046, T.UPLIT), rd = c(0xb8562a, T.UPLIT), br = c(0x4d4537, T.METAL), gd = c(0xd2a03a, T.METAL), rf = c(0xc9bda9), ir = c(0x32363a);
      const bands = (x, y, z, cx, cz) => { const t = (Math.atan2(z - cz, x - cx) / Math.PI * 8 + 16) % 1; return t < .14 || t > .86 ? m3 : (y | 0) % 4 === 0 ? rd : (y | 0) % 4 === 2 ? ye : or; };
      g.box(-40, 0, -61, 40, .5, 50, m2); g.box(-38, .5, -60, 38, 1.5, 48, m2);
      g.box(-36, 1.5, -58, 36, 18, 38, m); g.box(-35, 17.5, -57, 35, 18.5, 37, rf); g.box(-36.5, 17, -58.5, 36.5, 18, 38.5, m3); g.merlons(-36, -58, 36, 38, 18, 1.5, 1.5, m3);
      g.box(-19, 18, -56, 19, 34, -16, m); g.box(-20, 33.5, -57, 20, 35, -15, m3); g.poly([[-19, 35], [19, 35], [10, 40], [-10, 40]], -55, -17, or); // stage house
      for (const d of ['e', 'w']) { g.wins(d, d === 'e' ? 19 : -19, -54, -18, 7, 21, 2, 9, m3, dk, { arch: 1 }); g.wins(d, d === 'e' ? 36 : -36, -56, 32, 15, 3, 2.5, 4.5, m3, dk, { arch: 1 }); g.wins(d, d === 'e' ? 36 : -36, -56, 32, 15, 11.5, 2, 3.5, m3, dk); for (let k = 0; k <= 15; k++) { const z = -56 + k * 88 / 15; g.slab(d, d === 'e' ? 36 : -36, z - .5, z + .5, 1.5, 17, 0, 1, m3); } }
      g.wins('n', -58, -34, 34, 13, 3, 2.5, 5, m3, dk, { arch: 1 }); g.wins('n', -58, -34, 34, 13, 11.5, 2, 3.5, m3, dk);
      for (const s of [-1, 1]) { // front pavilions
        g.box(s * 28 - 8, 1.5, 36, s * 28 + 8, 20, 45, m); g.box(s * 28 - 8.5, 19, 35.5, s * 28 + 8.5, 20.5, 45.5, m3); g.wins('s', 45, s * 28 - 6, s * 28 + 6, 3, 3, 2, 5, m3, dk, { arch: 1 }); g.wins('s', 45, s * 28 - 6, s * 28 + 6, 3, 12, 2, 4, m3, dk); for (const a of [-7, -2.5, 2.5, 7]) g.box(s * 28 + a - .5, 1.5, 45, s * 28 + a + .5, 19, 46, m3);
        g.cyl(s * 25, 20, 18, 22, 9, m); g.cyl(s * 25, 20, 21.5, 22.5, 9.5, m3); g.dome(s * 25, 22.5, 20, 8.5, 7.5, (x, y, z) => bands(x, y, z, s * 25, 20)); g.cyl(s * 25, 20, 29.5, 31.5, 1.5, m3); g.box(s * 25 - .25, 31, 19.75, s * 25 + .25, 34, 20.25, gd);
        g.box(s * 13.5 - 1.5, 20, 44, s * 13.5 + 1.5, 22, 48, m3); g.box(s * 13.5 - 1, 22, 45, s * 13.5 + 1, 26, 47, m3); g.box(s * 13.5 - 2, 24, 45.5, s * 13.5 + 2, 25, 46.5, m3);
        for (const p of [14, 32]) { g.box(s * p - 1.5, 1.5, 53, s * p + 1.5, 5, 58, m2); g.box(s * p - .75, 6.5, 53.5, s * p + .75, 8.5, 57, br); g.box(s * p - .5, 8, 56.5, s * p + .5, 11, 58, br); g.box(s * p - 2, 8, 54, s * p + 2, 10.5, 55, br); for (const z of [53.5, 56]) g.box(s * p - .75, 5, z, s * p + .75, 7, z + .5, br); }
      }
      g.box(-17, 1.5, 36, 17, 22, 47, m); g.box(-17.5, 21, 35.5, 17.5, 22.5, 47.5, m3);
      g.shape(-12, 11, 47, 12, 24.5, 48, (x, y) => Math.hypot(x, y - 11) < 12.5 && Math.hypot(x, y - 11) > 10.5, m3); g.shape(-11, 11, 43, 11, 22, 48, (x, y) => Math.hypot(x, y - 11) < 10.5, 0); g.shape(-11, 11, 42.5, 11, 22, 44, (x, y) => Math.hypot(x, y - 11) < 10.5, (x, y) => Math.abs(x) < 3 + (y - 11) * .1 && y < 18 || Math.sin(x * 2.2) * Math.cos(y * 1.9) > .1 ? m3 : m2);
      g.box(-1, 11, 44, 1, 18, 45.5, m3); g.box(-3, 14.5, 44, 3, 15.5, 45, m3); // Harmony
      g.wins('s', 47, -15, 15, 5, 1.5, 3.5, 5, m3, 0, { arch: 1, depth: 4 }); for (let k = 0; k <= 5; k++) g.box(-15 + k * 6 - .75, 1.5, 47, -15 + k * 6 + .75, 10, 48.5, m3); g.box(-17, 10, 46, 17, 11, 49, m3); g.box(-14, 1.5, 42, 14, 9, 42.5, dk);
      for (let k = 0; k < 4; k++) g.box(-18 - k, 0, 48, 18 + k, 1.5 - k * .5, 50 + k, m2);
      g.cyl(0, 14, 18, 27, 16, m); g.cyl(0, 14, 26, 27.5, 17, m3); for (let k = 0; k < 16; k++) { const t = k * Math.PI / 8, x = Math.cos(t) * 16, z = 14 + Math.sin(t) * 16; g.box(x - 1, 20, z - 1, x + 1, 25, z + 1, dk); const u = t + .196; g.box(Math.cos(u) * 16.2 - .5, 18, 14 + Math.sin(u) * 16.2 - .5, Math.cos(u) * 16.2 + .5, 29, 14 + Math.sin(u) * 16.2 + .5, m3); }
      g.dome(0, 27.5, 14, 15.5, 14, (x, y, z) => bands(x, y, z, 0, 14)); g.cyl(0, 14, 40, 45, 3.5, m3); g.cyl(0, 14, 44.5, 45.5, 4.5, m3); g.wins('s', 17.5, -2, 2, 1, 41, 1.5, 2.5, 0, dk); g.dome(0, 45.5, 14, 3.5, 3, or);
      g.box(-.75, 48, 13.25, .75, 52, 14.75, br); g.box(-3, 50, 13.5, 3, 51.5, 14.5, br); g.box(-4, 51, 13.5, -2.5, 53, 14.5, br); g.box(2.5, 51, 13.5, 4, 53, 14.5, br); g.box(-.5, 52, 13.5, 1, 53, 14.5, br); // eagle
    },
    latino(g, c) {
      const T = G.T, gl = c(0x47677f, T.CURTAIN), gl2 = c(0x3b566b, T.CURTAIN), al = c(0xd3dade), sp = c(0x8fb0c4), dk = c(0x39434a), red = c(0xc2362c), wh = c(0xeeeeea), lamp = c(0xf4f0dc, T.LAMP), shop = c(0x2a333c, T.GLASS);
      const f = hx => (x, y, z) => { const t = Math.abs(x) > hx - .6 ? z : x; return y % 3.5 < 1 ? sp : Math.floor((t + 100) / .5) % 5 === 0 ? al : (y / 3.5 | 0) % 2 ? gl : gl2; };
      g.box(-17, 0, -20, 17, 5, 20, (x) => (Math.floor(x / 4) & 1) ? shop : dk); g.box(-17.5, 5, -20.5, 17.5, 6, 20.5, al); g.box(-17, 6, -20, 17, 30, 20, f(17)); g.box(-17, 30, -20, 17, 31, 20, al);
      g.box(-13, 31, -15, 13, 48, 15, f(13)); g.box(-13, 48, -15, 13, 49, 15, al); g.box(-11, 49, -12.5, 11, 132, 12.5, f(11)); g.box(-11.5, 132, -13, 11.5, 133, 13, al);
      g.box(-8.5, 133, -10, 8.5, 158, 10, f(8.5)); g.box(-9.5, 158, -11, 9.5, 159, 11, al); g.box(-9, 159, -10.5, 9, 162, 10.5, shop); g.box(-9.5, 162, -11, 9.5, 163, 11, al); g.merlons(-9.5, -11, 9.5, 11, 163, 2, 1.5, al);
      for (const d of ['n', 's']) { const at = d === 's' ? 10 : -10; g.slab(d, at, -7, 7, 150, 155, 0, .5, lamp); } for (const d of ['e', 'w']) { const at = d === 'e' ? 8.5 : -8.5; g.slab(d, at, -8, 8, 150, 155, 0, .5, lamp); }
      g.box(-4, 163, -4, 4, 168, 4, al);
      g.shape(-3, 168, -3, 3, 204, 3, (x, y, z) => { const r = 2.6 * (1 - (y - 168) / 40) + .3, a = Math.abs(x), b = Math.abs(z); return a < r && b < r && (a > r - .6 && b > r - .6 || y % 4 < .6 && (a > r - .6 || b > r - .6) || r < .9); }, (x, y) => (y / 6 | 0) & 1 ? red : wh);
    },
    hemiciclo(g, c) {
      const T = G.T, m = c(0xf1ede3, T.UPLIT), m2 = c(0xddd6c8, T.UPLIT), g1 = c(0xcf9f3a, T.METAL);
      const Z = 8, arc = (x, z) => Math.hypot(x, z - Z);
      g.shape(-17, 0, -9.5, 17, 1, 9, (x, y, z) => arc(x, z) < 17.3 - y && arc(x, z) > 10.5 + y * .5, m2); g.box(-6, 0, -9.5, 6, 1.5, -1, m2);
      for (let k = 0; k < 14; k++) { if (k === 6 || k === 7) continue; const t = Math.PI + (k + .5) * Math.PI / 14, x = Math.cos(t) * 14.8, z = Z + Math.sin(t) * 14.8; g.cyl(x, z, 1, 6.5, .75, m); g.box(x - 1, 6.25, z - 1, x + 1, 6.75, z + 1, m); g.box(x - 1, 1, z - 1, x + 1, 1.5, z + 1, m); }
      g.shape(-17, 6.75, -9.5, 17, 8.25, 9, (x, y, z) => { const r = arc(x, z); return r < 16 && r > 13.6; }, (x, y) => y > 7.2 && y < 7.6 ? m2 : m); g.shape(-17, 8.25, -9.5, 17, 8.75, 9, (x, y, z) => { const r = arc(x, z); return r < 16.4 && r > 13.2; }, m);
      for (const s of [-1, 1]) { g.box(s * 15 - 1.5, 1, 6, s * 15 + 1.5, 7.5, 8.5, m); g.box(s * 15 - .75, 8.5, 6.5, s * 15 + .75, 10, 8, g1); g.box(s * 4 - 1, 1, 0, s * 4 + 1, 2.5, 3.5, m); g.box(s * 4 - .5, 2.5, .5, s * 4 + .5, 3.75, 3, m2); g.box(s * 4 - .5, 3, 2.5, s * 4 + .5, 4.25, 3.75, m2); }
      g.box(-4, 1, -8.5, 4, 5.5, -5, m); g.box(-4.5, 5.5, -9, 4.5, 6, -4.5, m); g.box(-2, 6, -8, 2, 6.75, -5, m2); g.box(-1.75, 6.75, -7.75, 1.75, 9.5, -7, m); // seat
      g.box(-1, 6.75, -7, 1, 7.75, -5, m); g.box(-1, 7.75, -7, 1, 9.5, -6, m); g.box(-.5, 9.5, -6.9, .5, 10.5, -6, m); g.box(-1.5, 7.75, -6.5, -1, 9, -5.25, m); g.box(1, 7.75, -6.5, 1.5, 9, -5.25, m); g.box(-1, 5.75, -5.25, 1, 7, -4.75, m);
      for (const s of [-1, 1]) { g.box(s * 2.75 - .5, 6, -7, s * 2.75 + .5, 9.75, -6, m); g.box(s * 2.75 - .35, 9.75, -6.8, s * 2.75 + .35, 10.5, -6.2, m); } g.box(2.75, 9.5, -7.5, 4, 10, -5.5, m); g.shape(-1.5, 9.5, -6.5, 1.5, 11.5, -6.2, (x, y) => { const r = Math.hypot(x, y - 10.4); return r < 1 && r > .7; }, g1);
      g.shape(-3, 2, -5, 3, 4.5, -4.75, (x, y) => Math.abs(y - 3.25) < .9 && (x * 2 | 0) % 2 === 0, g1);
    },
    caballito(g, c) {
      const y = c(0xf6c613), y2 = c(0xe2ad0a), s = c(0x9b958c), b = c(0x2f2c28);
      g.box(-10, 0, -6, 9, 1, 6, s);
      g.poly([[-7, 1], [.5, 1], [1, 8], [3, 13], [4, 24], [-1, 25], [-5, 22], [-8, 15], [-8.5, 7]], -3.5, 3.5, y);                          // neck
      g.poly([[2, 12], [6, 9], [10, 7], [12.5, 9], [11.5, 14], [7, 20], [4, 24.5], [1, 24]], -2.5, 2.5, (p, q) => p + q * .6 > 17 ? y : y2);  // head, muzzle down
      for (const z of [-2.5, 1]) g.poly([[0, 24], [4, 23.5], [2.6, 30]], z, z + 1.5, y);                                                   // ears
      g.poly([[-10, 5], [-8.5, 5], [-7.6, 15], [-4.6, 22], [-1, 25.5], [-2.5, 28], [-7, 23.5], [-10, 16]], -1, 1, y2);                     // mane
      for (const z of [-2.5, 2]) { g.box(5, 18, z, 6.5, 19.5, z + .5, b); g.box(10.5, 9, z, 11.5, 10, z + .5, b); }
    },
    moro(g, c) {
      const T = G.T, w = c(0xcfc1a2, T.UPLIT), w2 = c(0xb8a988, T.UPLIT), l = c(0xe4d9be, T.UPLIT), dk = c(0x2c343b, T.GLASS), gn = c(0x2f7d5a, T.LAMP);
      const tw = (x0, y0, x1, y1) => { g.box(-x0, y0, -x1, x0, y1, x1, w); g.shape(-x0, y0 + 2, -x1, x0, y1 - 2, x1, (x, y, z) => { const e = Math.abs(x) > x0 - .6, f = Math.abs(z) > x1 - .6; if (!e && !f) return false; const a = Math.floor(((e ? z : x) + 100) / .5) % 6; return a > 2; }, (x, y) => y % 3.5 < 1.5 ? w2 : dk); g.box(-x0 - .5, y1 - 1, -x1 - .5, x0 + .5, y1, x1 + .5, l); };
      tw(26, 0, 24, 14); tw(20, 14, 18, 46); tw(15, 46, 14, 82); tw(11, 82, 10, 98); tw(7, 98, 6.5, 107); tw(4, 107, 4, 112); g.box(-.5, 112, -.5, .5, 116, .5, l);
      g.wins('n', -24, -16, 16, 5, 0, 3.5, 6, l, dk, { arch: 1, depth: 2 }); g.wins('s', 24, -16, 16, 5, 0, 3.5, 6, l, dk, { arch: 1, depth: 2 }); g.box(-9, 9.5, 24, 9, 12, 24.5, gn); g.box(-9, 9.5, -24.5, 9, 12, -24, gn);
      for (const [r, y] of [[20, 46], [15, 82], [11, 98]]) for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * (r - 1) - 1, y, b * (r - 3) - 1, a * (r - 1) + 1, y + 3, b * (r - 3) + 1, l);
    },
    revolucion(g, c) {
      const T = G.T, s = c(0xc0b094, T.UPLIT), s2 = c(0xab9b80, T.UPLIT), l = c(0xd8cbb1, T.UPLIT), dk = c(0x4b443c, T.STONE), co = c(0xa9683c, T.UPLIT), co2 = c(0x935731, T.UPLIT), gn = c(0x6f8f7c, T.UPLIT), gls = c(0x7fa6b8, T.GLASS);
      g.box(-24, 0, -24, 24, .5, 24, dk); g.box(-22, .5, -22, 22, 1, 22, dk);
      g.box(-20, 1, -20, 20, 40, 20, s);
      for (const ax of [0, 1]) { const f = (a, y) => Math.abs(a) < 9.5 && y < 22 || Math.hypot(a, y - 22) < 9.5; g.shape(-25, 1, -25, 25, 32, 25, (x, y, z) => f(ax ? x : z, y), 0); }
      g.shape(-10, 22, -10, 10, 40, 10, (x, y, z) => Math.hypot(x, z) < 9.5 && y < 40, 0);
      for (const d of ['n', 's', 'e', 'w']) { const at = d === 's' || d === 'e' ? 20 : -20; for (const y of [8, 21, 33.5]) { g.slab(d, at, -20.5, -9.5, y, y + 1, 0, 1, l); g.slab(d, at, 9.5, 20.5, y, y + 1, 0, 1, l); } g.slab(d, at, -21, 21, 34, 35.5, 0, 1.5, l); for (const a of [-15, 15]) { g.slab(d, at, a - 2.5, a + 2.5, 11, 19, 0, .5, s2); g.slab(d, at, a - .5, a + .5, 12, 18, .5, 1, dk); } for (let t = 0; t < Math.PI; t += .04) { const a = Math.cos(t) * 10.2, y = 22 + Math.sin(t) * 10.2; g.slab(d, at, a - .5, a + .5, y - .5, y + .5, 0, 1, l); } }
      g.box(-21, 39, -21, 21, 41, 21, l);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { g.box(a * 16.5 - 3.5, 41, b * 16.5 - 3.5, a * 16.5 + 3.5, 44, b * 16.5 + 3.5, s2); g.box(a * 16.5 - 2.5, 44, b * 16.5 - 2.5, a * 16.5 + 2.5, 49, b * 16.5 + 2.5, dk); g.box(a * 17 - 1.5, 49, b * 17 - 1.5, a * 17 + 1.5, 51, b * 17 + 1.5, dk); }
      g.cyl(0, 0, 41, 46, 16, s); g.cyl(0, 0, 45.5, 47, 17, l); g.dome(0, 47, 0, 16, 15, (x, y, z) => { const t = (Math.atan2(z, x) / Math.PI * 8 + 16) % 1; return t < .12 || t > .88 ? gn : (y | 0) & 1 ? co : co2; }); g.cyl(0, 0, 61, 66, 3, l); for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3; g.box(Math.cos(t) * 3 - .5, 62, Math.sin(t) * 3 - .5, Math.cos(t) * 3 + .5, 65, Math.sin(t) * 3 + .5, gls); } g.dome(0, 66, 0, 3.5, 3, co);
      g.box(-1, 1, -1, 1, 40, 1, gls); // the glass lift
    },
    cuauhtemoc(g, c) {
      const T = G.T, s = c(0xa79f90, T.UPLIT), s2 = c(0x8f8677, T.UPLIT), b = c(0x4c5a4c, T.METAL), gr = c(0x6f9a4a, T.LEAF);
      g.cyl(0, 0, 0, .5, 12, gr); for (let k = 0; k < 4; k++) g.box(-8 + k, k * .5, -8 + k, 8 - k, .5 + k * .5, 8 - k, s2);
      g.shape(-5, 2, -5, 5, 8, 5, (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) < 5 - (y - 2) * .25, s); g.box(-4, 7.5, -4, 4, 8.5, 4, s2); g.box(-2.5, 8.5, -2.5, 2.5, 14, 2.5, (x, y) => (Math.floor(x * 2) + Math.floor(y)) % 3 ? s : s2); g.box(-3.5, 13.5, -3.5, 3.5, 15, 3.5, s2);
      g.box(-1.5, 15, -.5, -.5, 18, .5, b); g.box(.5, 15, -.5, 1.5, 18, .5, b); g.box(-1.5, 17.5, -1, 1.5, 20.5, 1, b); g.box(-1, 20.5, -.5, 1, 22, 1, b); g.shape(-2.5, 21, -1, 2.5, 24, 0, (x, y) => Math.hypot(x, y - 21) < 2.6, b); g.box(1.5, 19, 0, 3.5, 20, 1, b); g.box(3, 16, 0, 3.5, 24, .5, b); g.box(-2.5, 16, -1.5, 1, 20, -1, b);
    },
    angel(g, c) {
      const T = G.T, s = c(0xcfc5b2, T.UPLIT), s2 = c(0xb5aa95, T.UPLIT), m = c(0xefe9dc, T.UPLIT), b = c(0x4a4335, T.METAL), au = c(0xf0b429, T.METAL), au2 = c(0xd99a1c, T.METAL), gr = c(0x6f9a4a, T.LEAF);
      for (let k = 0; k < 8; k++) g.cyl(0, 0, k * .25, (k + 1) * .25, 18 - k * .75, k & 1 ? s2 : s);
      g.shape(-18, 0, -18, 18, .5, 18, (x, y, z) => { const r = Math.hypot(x, z); return r > 17.2 && r < 18.8; }, gr);
      g.box(-5.5, 2, -5.5, 5.5, 4, 5.5, s2); g.box(-4.5, 4, -4.5, 4.5, 8.5, 4.5, m); g.box(-5, 8.25, -5, 5, 9, 5, s);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.box(x * 6 - 1.25, 2, z * 6 - 1.25, x * 6 + 1.25, 4.25, z * 6 + 1.25, s); g.box(x * 6 - .75, 4.25, z * 6 - .75, x * 6 + .75, 5.25, z * 6 + .75, b); g.box(x * 6 - .5, 5.25, z * 6 - .5, x * 6 + .5, 6.75, z * 6 + .5, b); g.box(x * 6 - .25, 6.75, z * 6 - .25, x * 6 + .25, 7.5, z * 6 + .25, b); g.box(x * 4.2 - .5, 9, z * 4.2 - .5, x * 4.2 + .5, 11.5, z * 4.2 + .5, m); }
      for (const [d, at] of [['n', -4.5], ['s', 4.5], ['e', 4.5], ['w', -4.5]]) { g.slab(d, at, -2, 2, 4.5, 8, 0, .25, s2); g.wins(d, at, -1, 1, 1, 4, 1.5, 2.5, s, b, { depth: .5 }); }
      g.box(-.75, 5, 5.5, .75, 6.5, 8, b); g.box(-.75, 5.75, 7.5, .75, 7.5, 8.75, b); g.box(-1, 2, 5, 1, 5, 8.5, s); // lion led by a child
      g.box(-3, 9, -3, 3, 11, 3, s); g.cyl(0, 0, 11, 12, 2.6, m); g.shape(-2, 12, -2, 2, 35, 2, (x, y, z) => Math.hypot(x, z) < 1.95 - (y - 12) * .012, (x, y, z) => { const t = (Math.atan2(z, x) / Math.PI * 8 + 16) % 1; return y > 13 && y < 15.5 && (y * 2 | 0) & 1 || y > 21 && y < 22 ? m : t < .3 ? s2 : s; });
      g.cyl(0, 0, 34.5, 35.25, 2.4, m); g.box(-2.25, 35.25, -2.25, 2.25, 36.25, 2.25, m); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(x * 2 - .5, 35, z * 2 - .5, x * 2 + .5, 37, z * 2 + .5, m); g.cyl(0, 0, 36.25, 38, 1.4, s);
      // Winged Victory, looking down Reforma
      g.box(-.25, 38, -.25, .25, 39.5, .5, au); g.box(.25, 38.5, -.75, .75, 39.5, -.25, au); g.shape(-1.25, 39, -1, 1.25, 41.5, 1, (x, y, z) => Math.hypot(x, z) < 1.05 - (y - 39) * .18, (x, y) => (x * 4 | 0) & 1 ? au : au2); g.box(-.6, 41.5, -.5, .6, 43, .5, au); g.box(-.4, 43, -.4, .4, 44, .4, au); g.box(-.5, 43.75, -.5, .5, 44.1, .5, au2);
      g.box(.6, 42.25, 0, 1.25, 42.75, .5, au); g.box(1, 42.5, 0, 1.4, 45, .4, au); g.shape(.4, 44.6, 0, 2, 46.2, .3, (x, y) => { const r = Math.hypot(x - 1.2, y - 45.4); return r < .8 && r > .45; }, au2); g.box(-1.25, 41, 0, -.6, 42.6, .4, au); g.box(-1.6, 40.6, 0, -1.1, 41.2, .5, au2);
      for (const k of [-1, 1]) g.shape(Math.min(0, k * 4), 40.5, -1.25, Math.max(0, k * 4), 46.5, -.5, (x, y) => { const a = Math.abs(x); return a > .3 && y > 41 + a * .75 - (a > 2.6 ? 0 : .5) && y < 43 + a * 1.05 - Math.max(0, a - 3) * 2.5; }, (x, y) => ((Math.abs(x) * 2 + y) | 0) & 1 ? au : au2);
    },
    diana(g, c) {
      const T = G.T, s = c(0xc2b8a6, T.UPLIT), s2 = c(0xa79c88, T.UPLIT), w = c(0x4a8f97, T.WATER), f = c(0xcfe6e8, T.WATER), b = c(0x5e5138, T.METAL), gr = c(0x6f9a4a, T.LEAF);
      g.cyl(0, 0, 0, 1, 14, s); g.cyl(0, 0, .5, 1, 13, 0); g.cyl(0, 0, .25, .75, 13, w); g.cyl(0, 0, .5, 2, 7, s2); g.cyl(0, 0, 1.5, 2, 6.25, w); g.cyl(0, 0, 2, 3.5, 3, s);
      for (let k = 0; k < 16; k++) { const t = k * Math.PI / 8; for (let q = 0; q < 14; q++) { const r = 12 - q * .4, y = 1 + Math.sin(q / 13 * Math.PI) * 2.4; g.box(Math.cos(t) * r - .125, y, Math.sin(t) * r - .125, Math.cos(t) * r + .125, y + .25, Math.sin(t) * r + .125, f); } }
      g.shape(-2, 3.5, -2, 2, 6.5, 2, (x, y, z) => Math.hypot(x, z) < 2 - (y - 3.5) * .28, s2);
      g.box(-.5, 6.5, -.25, 0, 8, .25, b); g.box(.25, 6.5, -.75, .5, 7.25, -.25, b); g.box(0, 7.25, -.5, .5, 8, .25, b); g.box(-.5, 8, -.35, .5, 9.75, .35, b); g.box(-.3, 9.75, -.3, .3, 10.5, .4, b); g.box(-.35, 9.9, -.6, .35, 10.4, -.3, b);
      g.box(-.25, 9.25, .25, .25, 9.6, 1.75, b); g.box(-.25, 9.25, -1, .25, 9.6, -.25, b); g.shape(-.2, 7.4, .6, .2, 11.6, 2.2, (x, y, z) => { const r = Math.hypot(y - 9.5, z - .2); return r < 2 && r > 1.65; }, b);
    },
    estela(g, c) {
      const T = G.T, q = c(0xe9dcc2, T.LAMP), q2 = c(0xdccba9, T.LAMP), s = c(0xb9bfc2, T.METAL), b = c(0x8d877e);
      g.box(-9, 0, -9, 9, .5, 9, b); g.box(-4.5, .5, -1.5, 4.5, 104, 1.5, (x, y, z) => Math.abs(x) > 4 || Math.abs(x) < .5 || y % 6 < .5 ? s : (Math.floor(x) * 5 + Math.floor(y) * 3) % 7 < 3 ? q2 : q); for (const x of [-1, 1]) g.box(x * 4.5 - 1, .5, -2, x * 4.5 + 1, 14, 2, s);
    },
    altar(g, c) {
      const T = G.T, m = c(0xf0ece2, T.UPLIT), m2 = c(0xd6cfc0, T.UPLIT), b = c(0x34352f, T.METAL), r = c(0xb8372e);
      g.cyl(0, 0, 0, .5, 18, m2); g.cyl(0, 0, .5, 1, 16.5, m2); g.shape(-17, 1, -17, 17, 3, 17, (x, y, z) => { const q = Math.hypot(x, z); return x < 4 && q > 12 && q < 16; }, m);
      for (let k = 0; k < 6; k++) { const t = Math.PI * (.6 + k * .16), x = Math.cos(t) * 14, z = Math.sin(t) * 14; g.box(x - 1.5, 1, z - 1.5, x + 1.5, 5, z + 1.5, m); g.box(x - 1, 5, z - 1, x + 1, 19, z + 1, m); g.box(x - 1.5, 18.5, z - 1.5, x + 1.5, 19.5, z + 1.5, m2); g.box(x - .5, 19.5, z - .5, x + .5, 23.5, z + .5, b); g.box(x - 1, 20, z - 1, x + 1, 22, z + 1, b); g.box(x - 1, 9, z - 1.5, x + 1, 10, z + 1.5, r); }
      g.box(-4, 1, -3, 2, 5, 3, m); g.box(-2.5, 5, -1.5, 1, 7, 1.5, m2); g.box(-1.5, 7, -1, -.5, 12.5, 0, m); g.box(-1.5, 12.5, -1, -.5, 13.5, 0, m); g.box(-1.5, 7.5, 0, 0, 10, 1.5, m); g.box(0, 8.5, 0, .5, 9, 2.5, m);
    },
    casaazul(g, c) { // x: west to east, +z: Calle Londres, -x: Calle Allende
      const T = G.T, bl = c(0x2a63c6), bl2 = c(0x2153a8), rd = c(0x9c3428), gn = c(0x2f6b45), gl = c(0x27313a, T.GLASS), wh = c(0xefe9da), rf = c(0xa9583f), st = c(0x6d6660, T.STONE), fl = c(0xb06a4c), gr = c(0x5f8f3e, T.LEAF), ca = c(0x5b8a4a, T.LEAF), ye = c(0xe9b233), og = c(0xd9662c), wt = c(0x4a8f97, T.WATER), tk = c(0x6b4f3a, T.GROUND), le = c(0x4d7a36, T.LEAF), pk = c(0xd84a86, T.LEAF);
      g.box(-15.5, 0, -16.5, 15.5, .25, 16.5, fl);
      const wing = (x0, z0, x1, z1, h) => { g.box(x0, 0, z0, x1, h, z1, bl); g.box(x0, h - .25, z0, x1, h, z1, rf); g.box(x0 - .25, 0, z0 - .25, x1 + .25, .75, z1 + .25, rd); g.shape(x0 - .25, h - .75, z0 - .25, x1 + .25, h + .25, z1 + .25, (x, y, z) => x < x0 + .5 || x > x1 - .5 || z < z0 + .5 || z > z1 - .5, (x, y) => y < h - .25 ? rd : bl2); };
      wing(-15.5, 8.5, 15.5, 16.5, 6.25); wing(-15.5, -16.5, -8, 16.5, 6.25); wing(-8, -16.5, 8, -9, 6.25);
      g.box(7, 0, -16.5, 15.5, 4.5, -7.5, st); g.box(7, 4.5, -16.5, 15.5, 8.75, -7.5, bl); g.box(7, 8.5, -16.5, 15.5, 8.75, -7.5, rf); g.box(6.75, 4.25, -16.5, 15.75, 4.75, -7.25, wh); // the 1946 studio on volcanic stone
      g.wins('s', -7.5, 8, 15, 4, 5.25, 1.25, 2.25, gn, gl, { depth: .5 }); g.wins('w', 7, -15.5, -9, 3, 5.25, 1.25, 2.25, gn, gl, { depth: .5 });
      g.box(15.25, 0, -8, 15.75, 5, 9, bl); g.box(15, 5, -8, 16, 5.25, 9, rd); g.box(15, 0, -8, 16, .75, 9, rd);
      // street windows: red frames, green shutters
      const win = (d, at, a) => { g.slab(d, at, a - 1.25, a + 1.25, 1.25, 4.75, .25, .5, rd); g.slab(d, at, a - 1, a + 1, 1.5, 4.5, -.5, .5, 0); g.slab(d, at, a - 1, a + 1, 1.5, 4.5, -.5, -.25, gl); g.slab(d, at, a - 1, a - .5, 1.5, 4.5, 0, .25, gn); g.slab(d, at, a + .5, a + 1, 1.5, 4.5, 0, .25, gn); g.slab(d, at, a - 1.5, a + 1.5, 1, 1.25, .25, .75, wh); };
      for (const a of [-12.5, -8.5, -4.5, 6.5, 10, 13.5]) win('s', 16.5, a); for (const a of [-13, -8.5, -4, .5, 5, 10, 14]) win('w', -15.5, a);
      g.slab('s', 16.5, -1.25, 3.25, 0, 5.25, .25, .5, rd); g.slab('s', 16.5, -.5, 2.5, 0, 4.5, -.5, .5, 0); g.slab('s', 16.5, -.5, 2.5, 0, 4.5, -.5, -.25, gn); g.slab('s', 16.5, .9, 1.15, 0, 4.5, -.25, 0, rd); g.slab('s', 16.5, 3.75, 5, 2, 3.25, .25, .5, wh);
      // inside: courtyard windows, garden, the small painted pyramid
      for (const a of [-5, -1, 3, 7, 11]) { g.slab('n', 8.5, a - 1, a + 1, .25, 4.25, 0, .25, rd); g.slab('n', 8.5, a - .75, a + .75, .25, 4, 0, .25, gn); } for (const a of [-6, -2, 2, 6]) { g.slab('e', -8, a - 1, a + 1, .25, 4.25, 0, .25, rd); g.slab('e', -8, a - .75, a + .75, .25, 4, 0, .25, gn); }
      for (const [x0, z0, x1, z1] of [[-6, -7, -1, -1.5], [-6, 1.5, -1, 7], [12, -6, 15, 7]]) { g.box(x0, 0, z0, x1, .75, z1, st); g.box(x0 + .25, .5, z0 + .25, x1 - .25, 1, z1 - .25, gr); }
      for (let k = 0; k < 4; k++) { g.box(3 + k * .75, k, -3 + k * .75, 10 - k * .75, k + 1, 4 - k * .75, k & 1 ? ye : og); g.box(3 + k * .75, k + .75, -3 + k * .75, 10 - k * .75, k + 1, 4 - k * .75, rd); } g.box(5.5, 0, 1.5, 7.5, 4, 4.25, (x, y, z) => y < (4.25 - z) * 1.5 + .2 ? ye : -1); for (const [x, y, z] of [[4, 1, 3.4], [9, 1, 3.4], [6.5, 4, .5], [4.6, 2, -.6]]) g.box(x - .25, y, z - .25, x + .25, y + .75, z + .25, wh);
      g.box(-.25, 0, 5.25, 2.25, .5, 7.5, st); g.box(0, .25, 5.5, 2, .75, 7.25, wt);
      for (const [x, z, h] of [[-5, -6, 3.5], [-4, -5, 2.5], [13, -4.5, 4], [14, -3, 3], [13, 5, 3]]) { g.box(x - .25, .75, z - .25, x + .25, h, z + .25, ca); g.box(x - 1, h * .5, z - .25, x + 1, h * .5 + .5, z + .25, ca); g.box(x - 1, h * .5, z - .25, x - .5, h * .8, z + .25, ca); g.box(x + .5, h * .5, z - .25, x + 1, h * .7, z + .25, ca); }
      for (const [x, z, r, q] of [[-3.5, 4.5, 3, le], [-3, -3, 2.5, le], [13.5, 1, 2.6, le], [2, -6.5, 1.6, pk]]) { g.box(x - .25, .5, z - .25, x + .25, 5, z + .25, tk); g.dome(x, 5, z, r, 3, q); g.shape(x - r, 3.5, z - r, x + r, 5, z + r, (a, y, b) => Math.hypot(a - x, b - z) < r * (.5 + (y - 3.5) / 3), q); }
    },
    parroquia(g, c) { // front at +z looks west to the Jardin Centenario, -x is the garden with the kiosk
      const T = G.T, w = c(0xe9dfc8, T.UPLIT), w2 = c(0xd8cbb0, T.UPLIT), st = c(0xb3a58d, T.UPLIT), st2 = c(0x9c8e78, T.UPLIT), rf = c(0xa8604a), dk = c(0x2a3138, T.GLASS), wood = c(0x54361f), dm = c(0xd9a441, T.UPLIT), au = c(0xd9a93a, T.METAL), gr = c(0x5f8a43, T.LEAF), oc = c(0xcf9a55, T.UPLIT), A = -18;
      g.box(A - 13, 0, -34, A + 13, 13, 32, w); g.box(A - 12, 12.5, -33, A + 12, 13.5, 31, rf); g.box(A - 6, 13, -34, A + 6, 17.5, 32, w); g.shape(A - 6, 17.5, -34, A + 6, 20, 32, (x, y) => Math.abs(x - A) < 6 - (y - 17.5) * 1.6, rf);
      for (let z = -30; z < 28; z += 8) { g.box(A - 14, 0, z - 1, A - 13, 13, z + 1, st); g.box(A - 14, 13, z - .75, A - 12.5, 14.5, z + .75, st); }
      g.wins('w', A - 13, -30, 26, 7, 7, 1.5, 3, st, dk, { arch: 1 }); g.wins('w', A - 6, -30, 26, 7, 14, 1.5, 1.5, st, dk); g.wins('e', A + 6, -30, 26, 7, 14, 1.5, 1.5, st, dk);
      g.box(A - 15, 0, 2, A - 13, 11, 10, st); g.wins('w', A - 15, 3, 9, 1, 0, 3, 5, st2, wood, { arch: 1, depth: 1.5 }); // side door to the garden
      g.cyl(A, -20, 17, 22, 7, w); g.cyl(A, -20, 21.5, 22.5, 7.8, st); for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4 + .39; g.box(A + Math.cos(t) * 7 - .75, 18.5, -20 + Math.sin(t) * 7 - .75, A + Math.cos(t) * 7 + .75, 21, -20 + Math.sin(t) * 7 + .75, dk); } g.dome(A, 22.5, -20, 7, 6.5, (x, y, z) => ((Math.atan2(z + 20, x - A) / Math.PI * 4 + 8) % 1) < .18 ? st : dm); g.cyl(A, -20, 29, 31, 1.2, w); g.box(A - .25, 31, -20.25, A + .25, 33.5, -19.75, au);
      // west front
      g.box(A - 13, 0, 31, A + 13, 15, 34, w); g.shape(A - 13, 15, 31, A + 13, 22, 34, (x, y) => Math.abs(x - A) < 9 - (y - 15) * 1.15, w); g.shape(A - 13, 14.5, 31, A + 13, 22.5, 34.5, (x, y) => { const e = 9 - (y - 15) * 1.15 - Math.abs(x - A); return y > 15 && e >= 0 && e < 1; }, st);
      g.box(A - 5, 0, 34, A + 5, 14, 35, st); g.box(A - 5.5, 7, 34, A + 5.5, 8, 35.5, st2); g.box(A - 5.5, 13.5, 34, A + 5.5, 14.5, 35.5, st2); for (const x of [-4.5, -3, 3, 4.5]) g.box(A + x - .5, 0, 35, A + x + .5, 7, 35.5, w2); g.wins('s', 35, A - 2, A + 2, 1, 0, 3, 5, st2, wood, { arch: 1, depth: 2 }); g.wins('s', 35, A - 2, A + 2, 1, 9, 2, 3, st2, dk, { arch: 1, depth: 1 });
      for (const x of [-9, 9]) { g.wins('s', 34, A + x - 1.5, A + x + 1.5, 1, 0, 2.5, 4, st, wood, { arch: 1, depth: 1.5 }); g.wins('s', 34, A + x - 1.5, A + x + 1.5, 1, 8, 1.5, 2, st, dk); }
      const X = A - 12.5, Z = 29.5; g.box(X - 4.5, 0, Z - 4.5, X + 4.5, 17, Z + 5, w); g.box(X - 5, 16.5, Z - 5, X + 5, 17.5, Z + 5.5, st); g.wins('s', Z + 5, X - 2, X + 2, 1, 9, 1.5, 2.5, st, dk);
      for (const [h, y0, y1] of [[4, 17.5, 23.5], [3, 24.5, 29]]) { g.box(X - h, y0, Z - h, X + h, y1, Z + h, w); g.box(X - h + 1, y0 + .5, Z - h + 1, X + h - 1, y1 - 1, Z + h - 1, 0); for (const [d, at, m] of [['s', Z + h, X], ['n', Z - h, X], ['e', X + h, Z], ['w', X - h, Z]]) g.wins(d, at, m - 1.5, m + 1.5, 1, y0 + 1, 2, (y1 - y0) * .5, st, 0, { arch: 1, depth: 2 }); g.box(X - h - .5, y1, Z - h - .5, X + h + .5, y1 + 1, Z + h + .5, st); } g.dome(X, 30, Z, 2.8, 3, dm); g.box(X - .25, 33, Z - .25, X + .25, 35.5, Z + .25, au); g.dome(X, 19, Z, 1, 1.5, au);
      // the convent round its cloister
      g.box(-4, 0, -12, 35, 8, 30, oc); g.box(-3, 7.5, -11, 34, 8.5, 29, rf); g.box(6, 0, 0, 24, 10, 18, 0); g.box(6, 0, 0, 24, .5, 18, gr); g.cyl(15, 9, 0, 1.5, 2, st);
      for (const [d, at, a0, a1] of [['s', 0, 6, 24], ['n', 18, 6, 24], ['e', 6, 0, 18], ['w', 24, 0, 18]]) { g.wins(d, at, a0, a1, 5, 0, 2.5, 2.5, st, dk, { arch: 1, depth: 2 }); g.wins(d, at, a0, a1, 5, 5, 1, 1.5, st, dk); } g.wins('s', 30, -2, 34, 8, 1.5, 1.5, 3, st, dk); g.wins('e', 35, -10, 28, 9, 1.5, 1.5, 3, st, dk);
    },
    kiosko(g, c) {
      const T = G.T, st = c(0xb9ab94, T.UPLIT), gn = c(0x27473a), gd = c(0xcfa03c, T.METAL), gA = c(0xd9783a, T.LAMP), gB = c(0x3f8fae, T.LAMP), gC = c(0xe9c46a, T.LAMP), wh = c(0xe9e4d6), br = c(0x54452f, T.METAL), fl = c(0xc9b79c);
      const oct = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .7071);
      const o = (r, y0, y1, k, r0 = -1) => g.shape(-r, y0, -r, r, y1, r, (x, y, z) => { const d = oct(x, z); return d < r && d > r0; }, k);
      o(6.5, 0, 1.25, st); o(6.75, 1.25, 1.5, fl); o(6.5, 1.5, 2.5, gn, 6.1); g.box(-1.25, 0, 6, 1.25, 2.5, 7.5, 0); for (let k = 0; k < 5; k++) g.box(-1.25, 0, 6 + k * .3, 1.25, 1.25 - k * .25, 6.3 + k * .3, st);
      for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4 + .3927, x = Math.cos(t) * 6.3, z = Math.sin(t) * 6.3; g.box(x - .25, 1.5, z - .25, x + .25, 6, z + .25, gn); g.box(x - .5, 5.5, z - .5, x + .5, 6, z + .5, gd); }
      o(7, 6, 6.5, gn); o(7.25, 6.5, 6.75, wh); g.dome(0, 6.75, 0, 6.25, 3, (x, y, z) => { const a = (Math.atan2(z, x) / Math.PI * 8 + 16) % 1; return a < .14 || a > .86 ? gn : (Math.floor(y * 2) + Math.floor(a * 3)) % 3 === 0 ? gA : (Math.floor(y * 2)) & 1 ? gB : gC; }); g.cyl(0, 0, 9.5, 10, 1, gn); g.box(-.25, 10, -.25, .25, 11.25, .25, br); g.box(-1.25, 10.5, -.25, 1.25, 11.25, .25, br); g.box(-.25, 11.25, -.25, .5, 11.75, .25, br);
    },
    coyotes(g, c) {
      const T = G.T, st = c(0xb5a68f, T.UPLIT), rk = c(0x7d7468, T.STONE), wt = c(0x3f8890, T.WATER), sp = c(0xd6eaec, T.WATER), b = c(0x5a4a34, T.METAL), b2 = c(0x6b593f, T.METAL);
      g.cyl(0, 0, 0, .75, 9, st); g.cyl(0, 0, .5, .75, 8.25, 0); g.cyl(0, 0, .25, .5, 8.25, wt); g.cyl(0, 0, .75, 1, 9, st, 8.5);
      g.shape(-3.5, .25, -3, 3.5, 2.25, 3, (x, y, z) => Math.hypot(x / 1.2, z) < 2.8 - (y - .25) * .7 + Math.sin(x * 3) * Math.cos(z * 3) * .3, rk);
      const coy = (x, z, s, up) => { const q = (a, y0, e, a1, y1, e1, k) => g.box(Math.min(x + a * s, x + a1 * s), y0, z + e, Math.max(x + a * s, x + a1 * s), y1, z + e1, k); // s: which way it faces
        for (const [a, e] of [[-.9, -.35], [-.9, .1], [.6, -.35], [.6, .1]]) q(a, 1.75, e, a + .25, 2.9 + (a > 0 ? up * .5 : 0), e + .25, b); q(-1.1, 2.75, -.4, .9, 3.5, .4, b2); q(.4, 3, -.35, 1.1, 3.9 + up * .5, .35, b); q(.8, 3.5 + up * .5, -.3, 1.4, 4.25 + up, .3, b2); q(1.4, 3.6 + up, -.15, 2, 3.9 + up, .15, b); q(.8, 4.25 + up, -.3, 1.05, 4.75 + up, -.1, b); q(.8, 4.25 + up, .1, 1.05, 4.75 + up, .3, b); q(-1.9, 3 + up * .5, -.1, -1.1, 3.4 + up * .5, .15, b); };
      coy(-.4, -.8, 1, .75); coy(.5, .9, -1, 0);
      for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6; for (let q = 0; q < 12; q++) { const r = 7.6 - q * .33, y = .5 + Math.sin(q / 11 * Math.PI) * 2.2; g.box(Math.cos(t) * r - .125, y, Math.sin(t) * r - .125, Math.cos(t) * r + .125, y + .25, Math.sin(t) * r + .125, sp); } }
    },
    arcos(g, c) { // the 16th-century atrium arches at the west end of the garden
      const T = G.T, w = c(0xd9b7a0, T.UPLIT), s = c(0xb79a83, T.UPLIT), l = c(0xefe2cf, T.UPLIT);
      g.box(-8, 0, -1.25, 8, 7.25, 1.25, w); for (const x of [-3.75, 3.75]) { g.box(x - 2.25, 0, -2, x + 2.25, 4, 2, 0); g.shape(x - 2.25, 4, -2, x + 2.25, 6.25, 2, (a, y) => Math.hypot(a - x, y - 4) < 2.25, 0); g.shape(x - 2.75, 4, -1.5, x + 2.75, 6.75, 1.5, (a, y) => { const r = Math.hypot(a - x, y - 4); return r >= 2.25 && r < 2.75; }, l); }
      for (const x of [-7.25, 0, 7.25]) { g.box(x - .75, 0, -1.5, x + .75, 4, 1.5, s); g.box(x - 1, 3.75, -1.5, x + 1, 4.25, 1.5, l); g.box(x - .5, 7.75, -.5, x + .5, 9, .5, s); } g.box(-8.25, 7, -1.5, 8.25, 7.75, 1.5, l);
    },
    castillo(g, c) {
      const T = G.T, w = c(0xe2d8c3, T.UPLIT), w2 = c(0xcfc3aa, T.UPLIT), l = c(0xf3ecdc, T.UPLIT), dk = c(0x2c343b, T.GLASS), wh = c(0xe9e6df, T.GROUND), bl = c(0x4b4a4a, T.GROUND), rf = c(0xb0a392), gr = c(0x5f8a43, T.LEAF), st = c(0x9b8e7b, T.STONE), rd = c(0x9c4436), ir = c(0x2b2d30);
      g.box(-60, 0, -35, 60, 2, 35, st); g.box(-59, 2, -34, 59, 2.5, 34, (x, y, z) => (Math.floor(x / 2) + Math.floor(z / 2)) & 1 ? wh : bl); g.merlons(-60, -35, 60, 35, 2.5, 1.5, 2, l);
      // military college wing
      g.box(-52, 2.5, -16, 10, 14, 16, w); g.box(-51, 13.5, -15, 9, 14.5, 15, rf); g.box(-36, 2.5, -8, -6, 16, 8, 0); g.box(-36, 2.5, -8, -6, 3, 8, wh);
      for (const [d, at, a0, a1, n] of [['s', 16, -50, 8, 13], ['n', -16, -50, 8, 13], ['w', -52, -14, 14, 6]]) { g.wins(d, at, a0, a1, n, 3.5, 2, 3, l, dk, { arch: 1 }); g.wins(d, at, a0, a1, n, 9, 2, 2.5, l, dk); for (const y of [8, 13]) g.slab(d, at, a0 - 2, a1 + 2, y, y + .5, 0, .5, l); }
      g.merlons(-52, -16, 10, 16, 14, 1.5, 1.5, l); for (const x of [-44, 2]) { g.box(x - 5, 2.5, 13, x + 5, 17, 18, w2); g.wins('s', 18, x - 4, x + 4, 2, 9, 1.5, 3, l, dk, { arch: 1 }); g.wins('s', 18, x - 4, x + 4, 2, 3.5, 1.5, 3, l, dk, { arch: 1 }); g.merlons(x - 5, 13, x + 5, 18, 17, 1.5, 1.5, l); }
      // Alcazar: arcaded galleries round a roof garden, tower on top
      g.box(16, 2.5, -20, 54, 9, 20, w); g.wins('s', 20, 17, 53, 9, 2.5, 2.5, 3.5, l, dk, { arch: 1, depth: 2.5 }); g.wins('n', -20, 17, 53, 9, 2.5, 2.5, 3.5, l, dk, { arch: 1, depth: 2.5 }); g.wins('e', 54, -19, 19, 9, 2.5, 2.5, 3.5, l, dk, { arch: 1, depth: 2.5 }); g.box(15.5, 9, -20.5, 54.5, 10, 20.5, l); g.merlons(16, -20, 54, 20, 10, 1.5, 1.5, l);
      g.box(21, 10, -15, 49, 16, 15, w); g.box(26, 10, -10, 44, 17, 10, 0); g.box(26, 9.5, -10, 44, 10, 10, gr); for (const [d, at, a0, a1, n] of [['s', 15, 22, 48, 8], ['n', -15, 22, 48, 8], ['e', 49, -14, 14, 8], ['w', 21, -14, 14, 8]]) g.wins(d, at, a0, a1, n, 10, 2, 3, l, dk, { arch: 1, depth: 1.5 }); g.box(20.5, 15.5, -15.5, 49.5, 16.5, 15.5, l); g.merlons(21, -15, 49, 15, 16.5, 1, 1.5, l); g.box(26, 15, -10, 44, 18, 10, 0);
      g.cyl(35, 0, 10, 26, 5, w); for (const y of [15.5, 20, 25.5]) g.cyl(35, 0, y, y + 1, 5.8, l); for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; for (const y of [17, 21.5]) g.box(35 + Math.cos(t) * 5 - .75, y, Math.sin(t) * 5 - .75, 35 + Math.cos(t) * 5 + .75, y + 2.5, Math.sin(t) * 5 + .75, dk); } g.cyl(35, 0, 26.5, 28, 5.8, l, 5); g.cyl(35, 0, 26, 29, 2, w2); g.dome(35, 29, 0, 2, 2, rd); g.box(34.75, 31, -.25, 35.25, 39, .25, ir);
      for (const [x, z] of [[-56, 28], [-40, 28], [-24, 28], [-8, 28], [8, 28], [-56, -28], [-30, -28], [-5, -28], [20, -28], [40, -28]]) { g.box(x - 2, 2.5, z - 2, x + 2, 3.5, z + 2, st); g.dome(x, 3.5, z, 2, 3, gr); }
      g.box(35.5, 35, 0, 40, 38.5, .5, (x) => x < 37 ? c(0x1c7a4b) : x < 38.5 ? c(0xf1ede2) : c(0xb8322c));
    }
  };

  function half(g) {
    const nx = (g.nx - 2 >> 1) + 2, nz = (g.nz - 2 >> 1) + 2, ny = (g.ny - 3 >> 1) + 4, V = new Uint16Array(nx * ny * nz), O = g.V;
    for (let y = 1; y < ny - 1; y++) for (let z = 1; z < nz - 1; z++) for (let x = 1; x < nx - 1; x++) {
      let n = 0, k = 0;
      for (let b = 1; b >= 0; b--) for (let a = 1; a >= 0; a--) for (let d = 0; d < 2; d++) { const Y = y * 2 - 1 + b; if (Y >= g.ny) continue; const c = O[(Y * g.nz + z * 2 - 1 + a) * g.nx + x * 2 - 1 + d]; if (c) { n++; if (!k) k = c; } }
      if (n > 2) V[(y * nz + z) * nx + x] = k;
    }
    return { V, nx, ny, nz, v: g.v * 2 };
  }

  G.buildLandmark = function (i) {
    const o = G.LANDMARKS[i], c = (h, t = 0) => G.col(h, t);
    let g = Grid(o);
    if (o.id.startsWith('ayunta')) BUILD.ayunta(g, c, o.w, o.d); else BUILD[o.id](g, c);
    // walkable height per column: the first solid run up from the ground, in quarter metres
    const f = new Uint8Array((g.nx - 2) * (g.nz - 2)), q = g.v * 4;
    for (let z = 1; z < g.nz - 1; z++) for (let x = 1; x < g.nx - 1; x++) { let y = 1; while (y < g.ny - 1 && g.V[(y * g.nz + z) * g.nx + x]) y++; f[(z - 1) * (g.nx - 2) + x - 1] = Math.min(255, (y - 1) * q); }
    const lods = [], fx = g.nx - 2;
    for (let k = 0; k < 3; k++) {
      const m = G.meshVoxels(g.V, g.nx, g.nz, g.ny, 1, g.nx - 1, 1, g.nz - 1, false);
      lods.push({ pos: m.pos, col: m.col, quads: m.quads, v: g.v });
      if (k < 2) g = half(g);
    }
    return { landmark: i, lods, floor: f, fw: fx };
  };
}
if (typeof module !== 'undefined') module.exports = CityLandmarks;
