/* Voxel city generator. Runs inside web workers: main.js turns this function (and
   CityLandmarks) into a blob. A tile is 128x128 cells of 1, 2, 4 or 8 m. For each tile it
   rasterises the OpenStreetMap streets, parks and footprints, fills the gaps with invented
   buildings, voxelises everything and returns one greedy-meshed quad soup with baked AO.

   Vertex format: Int16 x,y,z,_ (in voxels)  +  Uint8 r,g,b,packed
   packed = type*24 + normal*4 + ao     normal: 0 +x 1 -x 2 +y 3 -y 4 +z 5 -z            */
function CityWorker() {
  'use strict';
  const G = globalThis, N = 128;
  // A city's own rules, set by its landmarks.js. Empty means Mexico City, which the defaults below describe.
  const SET = G.SETUP || {}, MX = !G.SETUP;

  // ---------------------------------------------------------------- palette
  const T = G.T = { MATTE: 0, GLASS: 1, LAMP: 2, LEAF: 3, WATER: 4, METAL: 5, CURTAIN: 6, GROUND: 7, STONE: 8, UPLIT: 9 };
  const PR = new Uint8Array(65536), PG = new Uint8Array(65536), PB = new Uint8Array(65536), PT = new Uint8Array(65536);
  const pm = new Map(); let pn = 1;
  const col = G.col = (hex, t = 0) => {
    const k = hex * 16 + t; let i = pm.get(k);
    if (!i) { i = pn++; PR[i] = hex >> 16; PG[i] = hex >> 8 & 255; PB[i] = hex & 255; PT[i] = t; pm.set(k, i); }
    return i;
  };
  const mix = G.mixHex = (a, b, t) => {
    const f = s => Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s;
    return f(16) | f(8) | f(0);
  };
  const rnd = G.rnd = (a, b, c = 0) => {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683);
    h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1103515245);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  const pick = (a, r) => a[Math.min(a.length - 1, r * a.length | 0)];
  const smooth = t => (t = t < 0 ? 0 : t > 1 ? 1 : t, t * t * (3 - 2 * t));

  // ---------------------------------------------------------------- greedy mesher
  let CAP = 60000, QP = new Int16Array(CAP * 16), QC = new Uint8Array(CAP * 16), qn = 0;
  const grow = () => {
    CAP *= 2;
    const p = new Int16Array(CAP * 16), c = new Uint8Array(CAP * 16);
    p.set(QP); c.set(QC); QP = p; QC = c;
  };
  let mask = new Int32Array(1);
  G.meshVoxels = function (V, nx, nz, ny, x0, x1, z0, z1, closed, noAO) {
    qn = 0;
    const S = [1, nx * nz, nx], lo = [x0, 0, z0], hi = [x1, ny - 1, z1], off = [x0, 0, z0];
    const UV = [[2, 1], [0, 2], [0, 1]], p = [0, 0, 0];
    for (let n = 0; n < 3; n++) {
      const ua = UV[n][0], va = UV[n][1], su = S[ua], sv = S[va];
      const u0 = lo[ua], u1 = hi[ua], v0 = va === 1 ? 1 : lo[va], v1 = hi[va], uw = u1 - u0, vw = v1 - v0;
      if (mask.length < uw * vw) mask = new Int32Array(uw * vw);
      for (let dir = 1; dir >= -1; dir -= 2) {
        const ns = S[n] * dir, nid = n * 2 + (dir < 0 ? 1 : 0), flip = n === 2 ? dir < 0 : dir > 0;
        for (let a = n === 1 && dir < 0 ? 2 : lo[n]; a < hi[n]; a++) {
          let any = 0, m = 0;
          const edge = closed && n !== 1 && (dir > 0 ? a === hi[n] - 1 : a === lo[n]);
          for (let v = v0; v < v1; v++) {
            let i = a * S[n] + v * sv + u0 * su;
            const e = edge && v >= 2;
            for (let u = u0; u < u1; u++, i += su, m++) {
              const c = V[i];
              if (c === 0) { mask[m] = 0; continue; }
              const j = i + ns;
              if (V[j] !== 0 && !e) { mask[m] = 0; continue; }
              any = 1;
              if (V[j] !== 0 || noAO) { mask[m] = c | 0xff0000; continue; }
              const a1 = V[j - su] ? 1 : 0, a2 = V[j + su] ? 1 : 0, b1 = V[j - sv] ? 1 : 0, b2 = V[j + sv] ? 1 : 0;
              const q0 = a1 & b1 ? 0 : 3 - a1 - b1 - (V[j - su - sv] ? 1 : 0), q1 = a2 & b1 ? 0 : 3 - a2 - b1 - (V[j + su - sv] ? 1 : 0);
              const q2 = a2 & b2 ? 0 : 3 - a2 - b2 - (V[j + su + sv] ? 1 : 0), q3 = a1 & b2 ? 0 : 3 - a1 - b2 - (V[j - su + sv] ? 1 : 0);
              mask[m] = c | q0 << 16 | q1 << 18 | q2 << 20 | q3 << 22;
            }
          }
          if (!any) continue;
          m = 0;
          for (let v = 0; v < vw; v++) for (let u = 0; u < uw;) {
            const k = mask[m];
            if (!k) { u++; m++; continue; }
            const q0 = k >> 16 & 3, q1 = k >> 18 & 3, q2 = k >> 20 & 3, q3 = k >> 22 & 3;
            let w = 1, h = 1;
            if (q0 === q1 && q3 === q2) while (u + w < uw && mask[m + w] === k) w++;
            if (q0 === q3 && q1 === q2) grow_: while (v + h < vw) {
              const b = m + h * uw;
              for (let t = 0; t < w; t++) if (mask[b + t] !== k) break grow_;
              h++;
            }
            for (let t = 0; t < h; t++) mask.fill(0, m + t * uw, m + t * uw + w);
            if (qn >= CAP) grow();
            const c = k & 0xffff, pk = PT[c] * 24 + nid * 4, ao = [q0, q1, q2, q3];
            const U0 = u + u0 - off[ua], V0 = v + v0 - off[va], P = a - off[n] + (dir > 0 ? 1 : 0);
            const st = q0 + q2 < q1 + q3 ? 1 : 0;
            let o = qn * 16;
            for (let t = 0; t < 4; t++, o += 4) {
              const id = (flip ? 4 - t + st : t + st) & 3;
              p[n] = P; p[ua] = U0 + (id === 1 || id === 2 ? w : 0); p[va] = V0 + (id > 1 ? h : 0);
              QP[o] = p[0]; QP[o + 1] = p[1]; QP[o + 2] = p[2]; QP[o + 3] = 0;
              QC[o] = PR[c]; QC[o + 1] = PG[c]; QC[o + 2] = PB[c]; QC[o + 3] = pk + ao[id];
            }
            qn++; u += w; m += w;
          }
        }
      }
    }
    return { pos: QP.slice(0, qn * 16), col: QC.slice(0, qn * 16), quads: qn };
  };

  // ---------------------------------------------------------------- map data
  let R, SG, B, A, TR, MT, MASKS, REGS;
  const NOTREE = G.NOTREE || [], CLEAR = G.CLEAR || [];           // rectangles owned by hand-built landmarks
  function decode(D) {
    const q = D.q;
    const un = p => { const o = new Float32Array(p.length); let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; o[i] = x / q; o[i + 1] = z / q; } return o; };
    const bb = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
    MASKS = [D.mask, ...(D.masks || [])].filter(Boolean).map(m => ({ ...m, bits: Uint8Array.from(atob(m.bits), c => c.charCodeAt(0)) }));
    REGS = [D.base || { rot: D.rot, wx: 0, wz: 0, e: [-6570, 950], n: [-2150, 1465] }, ...(D.regions || [])].map(g => ({ ...g, c: Math.cos(g.rot * Math.PI / 180), s: Math.sin(g.rot * Math.PI / 180) })); TR = D.trees; MT = D.metro;
    R = D.roads.map(r => ({ c: r[0], hw: r[1] / 20, lanes: r[2], one: r[3], name: D.names[r[4]], ja: r[5], jb: r[6], p: un(r[7]), len: 0 }));
    const s = [];
    R.forEach((r, ri) => {
      let u = 0;
      r.ref = (SET.grand || /Reforma/).test(r.name); r.mad = MX && /Madero/.test(r.name); r.quay = !!SET.river && /^Quai/.test(r.name);
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const [x0, z0, x1, z1] = r.p.subarray(i, i + 4), L = Math.hypot(x1 - x0, z1 - z0);
        s.push(x0, z0, x1, z1, u, L, ri); u += L;
      }
      r.len = u;
    });
    SG = new Float32Array(s);
    B = D.buildings.map((b, i) => {
      const rings = b.slice(3).map(un), box = bb(rings[0]), p = rings[0];
      let ar = 0; for (let k = 0; k < p.length; k += 2) { const n = (k + 2) % p.length; ar += p[k] * p[n + 1] - p[n] * p[k + 1]; }
      return { h: b[0], hint: b[1], name: b[2] ? D.bnames[b[2] - 1] : '', rings, box, area: Math.abs(ar / 2), i };
    }).filter(b => {
      const x = (b.box[0] + b.box[2]) / 2, z = (b.box[1] + b.box[3]) / 2;
      return !CLEAR.some(c => !c.keep && G.inClear(c, x, z) && (MX || (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]) < 1.8 * (c.x1 - c.x0) * (c.z1 - c.z0)));
    });
    A = D.areas.map(a => { const p = un(a[1]); return { k: a[0], rings: [p, ...a.slice(2).map(un)], box: bb(p) }; });
  }
  // inside one of the downloaded map rectangles? (each neighbourhood is turned to suit its own streets)
  const inMap = (x, z) => {
    for (const g of REGS) { const u = x - g.wx, w = z - g.wz, e = u * g.c - w * g.s, n = -u * g.s - w * g.c; if (e > g.e[0] && e < g.e[1] && n > g.n[0] && n < g.n[1]) return true; }
    return false;
  };
  const isCentro = (x, z) => MX && x > -850 && z < 3000, isCoyo = z => MX && z > 6500;
  const PLAZA = G.PLAZA || [0, 0];       // the middle of Coyoacan's two gardens
  const REF = [-1700, -150, -2147, 215, -2659, 544, -3496, 1118, -3879, 1381, -4250, 1600, -6600, 1640];
  const dRef = (x, z) => {
    let d = 1e9;
    for (let i = 0; i + 3 < REF.length; i += 2) {
      const ax = REF[i], az = REF[i + 1], bx = REF[i + 2] - ax, bz = REF[i + 3] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t));
    }
    return d;
  };
  const HX = -4879, HZ = 2043;           // Cerro de Chapultepec
  const hill = G.hill = (x, z) => {
    if (!MX) return 0;
    const d = Math.hypot((x - HX) / 1.3, z - HZ);
    if (d > 150) return 0;
    const w = d > 58 ? 5 * Math.sin(x * .07) * Math.cos(z * .09) : 0;
    return Math.max(0, Math.round(44 * smooth((142 - d + w) / 84)));
  };

  // ---------------------------------------------------------------- building styles
  const CENTRO = [0x82504a, 0x8b5448, 0xb9a88f, 0xd8c5a0, 0xcf8d68, 0xe0b158, 0xe3d8c4, 0xb06a55, 0xc9a27e, 0xeee5d4, 0xa8b598, 0xc7b9a6, 0xd6a08a];
  const MIXED = [0xe9e2d3, 0xd9d2c5, 0xc4bcb0, 0xe5c38f, 0xd98a6a, 0xb9c2c4, 0xf0e8d8, 0xc65f4a, 0x9fb1a2, 0xe8d06f, 0xb8a9a0, 0xe0a7a0, 0xa7b9cf, 0xcfc7ba];
  const POOR = [0xb4aca2, 0xa79f96, 0xc3bab0, 0xd9cfc0, 0xc98566, 0xd8a64e, 0x7da7b5, 0xd97f8e, 0xe6ddcd, 0x9fbf9a];
  const ROOF = [0xa35a45, 0xa9614a, 0x96523f, 0xbdb6ab, 0xaba49a, 0xd2ccc1, 0xc9c2b6, 0x8f8a83, 0xb7a893];
  const COYO = [0x2f62ad, 0xd99046, 0xb9503f, 0xe3b75a, 0xefe5cf, 0xc97450, 0xf2ebdc, 0x8f4a3c, 0xdcc9a2, 0xc2563c, 0xe8d9b8, 0x7d9a86, 0xd8a0a0, 0xe9e2d2];
  const GLASSY = [0x5f86a0, 0x6d97a8, 0x4d6f86, 0x7fa3a6, 0x55707a, 0x8aa9b8, 0x3f5d74];
  const SHUT = [0x8b9095, 0x7d8388, 0x3c6e9b, 0x9b3b35, 0x4e7a56, 0x5b3a27, 0x6b4630, 0xa79d8f];
  const SIGN = [0xd6246e, 0xe8a91d, 0x1f6fb2, 0xc5322d, 0xf0ebe0, 0x2d8a5b, 0xe86a1c, 0x5b2f86];
  const IRON = col(0x47433f), INSIDE = col(0x2a333c, T.GLASS), BRICK = col(0xa8654b, T.GROUND), POT = col(0xc2683f, T.GROUND);
  const NAMED = {
    'Torre Mayor': { st: 2, h: 225, g: 0x5c8f86, wall: 0x9aa39c }, 'Torre BBVA': { st: 2, h: 235, g: 0x6d5a78, wall: 0x8b6f86, lat: 1 },
    'Torre Reforma': { st: 2, h: 246, g: 0x5d7480, wall: 0xb5b0a6, fin: 1 }, 'Chapultepec Uno': { st: 2, h: 241, g: 0x4f86ad, wall: 0x87a9bd },
    'Torre Diana': { st: 2, h: 158, g: 0x6f94a8, wall: 0xb9c3c7 }, 'Torre Reforma Latino': { st: 2, h: 185, g: 0x7fa0b0, wall: 0xc9ced0 },
    'Torre Caballito': { st: 2, h: 135, g: 0x4a5a5e, wall: 0x5e686a }, 'HSBC': { st: 2, h: 136, g: 0x6d8b96, wall: 0xb7b9b8 },
    'Bolsa Mexicana de Valores': { st: 2, h: 95, g: 0x3f6b86, wall: 0x4d7890 }, 'Casa de los Azulejos': { st: 6, h: 17 }, 'Palacio Postal': { st: 7, h: 27 },
    'Banco de México': { st: 0, h: 27, wall: 0xb9ad9a }, 'Nacional Monte de Piedad': { st: 0, h: 21, wall: 0x8b5448 }, 'Gran Hotel de la Ciudad de México': { st: 0, h: 27, wall: 0xe3d8c4 },
    'Casa de Cortés': { st: 0, h: 8, wall: 0xd39a34 }, 'Mercado de Coyoacán': { st: 4, h: 8, wall: 0xe8dcc0 }, 'Museo Casa de León Trotsky': { st: 0, h: 9, wall: 0x9d4636 }, 'Museo Nacional de Culturas Populares': { st: 0, h: 9, wall: 0xc9582e }
  };
  Object.assign(NAMED, SET.named);
  const cache = new Map();
  function info(id) {
    let I = cache.get(id); if (I) return I;
    if (cache.size > 40000) cache.clear();
    let x, z, area, hint = 0, h = 0, name = '', row = 0, r;
    if (id < 0x20000000) {
      const b = B[id - 1]; x = (b.box[0] + b.box[2]) / 2; z = (b.box[1] + b.box[3]) / 2; area = b.area; h = b.h; hint = b.hint; name = b.name;
      r = k => rnd(b.i, 77, k);
    } else {
      const L = lots.get(id); x = L.x; z = L.z; area = 220; row = L.row; r = k => rnd(id, 13, k);
      if (L.fake) { h = 4 + (r(1) * r(2) * 5 | 0) * 3; }
    }
    const centro = isCentro(x, z), coyo = isCoyo(z), dr = dRef(x, z), nm = NAMED[name];
    if (!h) {
      let f;
      if (coyo) f = area > 900 && r(2) > .7 ? 2.6 + r(1) * 2 : 1 + r(1) * 1.2 + (r(2) > .95 ? 2 : 0);
      else if (area < 45) f = 1 + r(1) * 1.6;
      else if (centro) f = 2.4 + r(1) * 2.6 + (r(2) > .93 ? 3 : 0);
      else if (dr < 90 && area > 150) f = row ? 3 + r(1) * 5 : 6 + r(1) * r(2) * 24;
      else if (dr < 330) f = 2 + r(1) * 6 + (r(2) > .85 ? 7 : 0);
      else f = 1.6 + r(1) * 3.6 + (r(2) > .92 ? 5 : 0);
      if (row) f *= .8;
      h = Math.max(3, Math.round(f) * 4 + 1);
    }
    let st, wall, trim, g = pick(GLASSY, r(5));
    if (hint === 1) { st = 5; h = Math.max(12, Math.min(h || 14, 18)); wall = pick([0x94483b, 0xb9a88f, 0xc7b59a, 0xd9c39a], r(3)); }
    else if (h > 60) { st = r(4) < .72 ? 2 : 1; wall = pick([0xc9ced0, 0x9aa3a8, 0xd8d4cb, 0x6f7a80], r(3)); }
    else if (h > 28) { const k = r(4); st = k < .4 ? 1 : k < .7 ? 2 : 3; wall = pick(MIXED, r(3)); }
    else if (centro) { st = r(4) < .84 ? 0 : 3; wall = pick(CENTRO, r(3)); }
    else if (coyo) { st = r(4) < .74 ? 0 : r(4) < .9 ? 4 : 3; wall = pick(COYO, r(3)); }
    else { const k = r(4); st = k < .45 ? 0 : k < .62 ? 1 : k < .8 ? 3 : 4; wall = pick(k < .8 ? MIXED : POOR, r(3)); }
    const own = SET.style && SET.style({ x, z, area, hint, name, row, h, r, given: id < 0x20000000 ? B[id - 1].h : 0, pick }); if (own) { h = own.h; st = own.st; wall = own.wall; if (own.g) g = own.g; }
    if (nm) { st = nm.st; h = nm.h; if (nm.wall) wall = nm.wall; if (nm.g) g = nm.g; }
    if (st === 6) wall = 0xdfe6ea; if (st === 7) wall = 0xe3d3ae;
    trim = st === 0 && wall < 0x900000 ? 0xcdbfa6 : mix(wall, 0xffffff, .38);
    if (st === 7) trim = 0xf3e9cf;
    const jit = mix(wall, r(6) < .5 ? 0x000000 : 0xffffff, r(7) * .1);
    const uplit = st >= 5 ? T.UPLIT : st === 0 && centro ? T.STONE : T.MATTE;
    I = {
      h, st, name, centro, nm, seed: r(8) * 1e6 | 0, wall: col(jit, uplit), wall2: col(mix(jit, 0x000000, .12), uplit), trim: col(trim, uplit), top: col(trim, T.GROUND), side: col(mix(jit, 0xa79f95, .45), T.GROUND),
      plinth: col(mix(jit, 0x3a3532, .45), uplit), roof: col(own && own.roof || pick(ROOF, r(9))), front: own && own.front ? col(own.front) : 0, slope: st === 8 ? col(mix(own && own.roof || 0x8d979e, 0x39434c, .22)) : 0, glass: col(g, T.CURTAIN), glass2: col(mix(g, 0x10202c, .28), T.CURTAIN), slab: col(mix(wall, g, .3)),
      flat: col(jit), win: col(mix(0x36434e, wall, .12), T.GLASS), far: col(mix(wall, 0x46525c, .34)), farg: col(mix(g, wall, .22), T.CURTAIN),
      gf: st === 0 || st >= 5 ? 5 : 4, fl: st === 8 ? 3 : 4, p: st === 8 ? 2.9 + r(10) * .5 : st === 0 ? 3.6 + r(10) * 1.6 : st === 3 ? 3 : 5, ww: r(11) < .3 ? 2 : 1,
      balc: st === 0 && r(12) < .5, corn: st === 0 || st >= 5 && st < 8, awn: r(13) < (coyo ? .2 : .45), x, z, shop: !(own && own.shop === false) && r(14) < (coyo ? (Math.hypot(x - PLAZA[0], z - PLAZA[1]) < 330 ? .7 : .08) : .75), merlon: st === 0 && centro && wall < 0x900000 && r(15) < .5
    };
    cache.set(id, I); return I;
  }
  // One wall cell, 1 m: 0 means "opening", so the dark interior shows one voxel deeper.
  function wallCell(I, u, L, y) {
    const h = I.h, st = I.st;
    if (st === 2) {
      if (y < 5) return y > 3 ? I.slab : (u | 0) % 5 === 0 ? I.slab : I.glass2;
      if (y >= h - 1) return I.slab;
      if (I.nm && I.nm.lat && ((u + y) % 12 < 1.4 || ((u - y) % 12 + 12) % 12 < 1.4)) return I.wall;
      if (I.nm && I.nm.fin && (u < L * .24 || u > L * .76)) return y % 22 < 1 ? I.glass2 : I.wall;
      return y % 4 === 0 ? I.slab : (u | 0) % 6 === 0 ? I.glass2 : I.glass;
    }
    if (y >= (st === 8 ? h - 5 : h - 1)) return I.trim;
    const n = Math.max(1, Math.round(L / I.p)), pp = L / n, k = Math.min(n - 1, u / pp | 0), c = Math.abs(u - (k + .5) * pp);
    if (y < I.gf) {
      if (I.front && L > 3 && y > 0) { if (y === I.gf - 1) return c < pp / 2 - .4 && I.awn ? I.front : I.trim; if (c > pp / 2 - .5) return I.front; return y === 3 ? I.front : 0; }
      if (y === I.gf - 1) return I.shop && c < pp / 2 - .4 && rnd(I.seed, k, 3) < .7 ? col(pick(SIGN, rnd(I.seed, k, 4))) : I.trim;
      if (L < 3) return I.plinth;
      if (c < Math.min(pp / 2 - .5, 1.6)) return 0;
      return y < 1 ? I.plinth : I.wall;
    }
    const fy = (y - I.gf) % I.fl;
    if (st === 8) { // Haussmann: tall windows on every floor, iron railings on the second and fifth
      const f = (y - I.gf) / 3 | 0, w = c < .95; if (fy === 2 || L < 2.2) return fy === 2 && (f === 0 || f === 3) ? I.trim : I.wall;
      if (fy === 0 && (f === 0 || f === 3) && c < 1.3) return IRON; return w ? (fy === 0 && f % 2 ? I.win : 0) : I.wall;
    }
    if (st === 1) return fy === 1 || fy === 2 ? (c > pp / 2 - .5 ? I.wall2 : I.win) : I.wall;
    if (st === 3) return fy > 0 && fy < 3 && c < pp / 2 - .5 ? 0 : fy === 0 ? I.wall2 : I.wall;
    if (L < 2.5) return I.wall;
    if (st === 6) { if ((fy === 1 || fy === 2) && c < 1) return 0; return ((u | 0) + y) % 2 ? I.wall : col(((u | 0) + y * 3) % 5 ? 0x3f6fae : 0x86aed3, T.UPLIT); }
    if (st === 7) { if (fy > 0 && c < .9 && fy < 4) return 0; return fy === 0 || c < 1.7 ? I.trim : I.wall; }
    if (st === 5) return y > I.gf + 2 && y < I.gf + 6 && c < 1 && k % 2 ? 0 : (u < 1 || u > L - 1) ? I.trim : I.wall;
    if (st === 0) {
      if ((fy === 1 || fy === 2) && c < I.ww * .5 + .3) return 0;
      if (fy === 3 && c < I.ww * .5 + .9) return I.trim;
      if (u < 1 || u > L - 1) return I.trim;
      return I.wall;
    }
    return (fy === 1 || fy === 2) && c < 1 && rnd(I.seed, k, y - fy) < .8 ? 0 : I.wall;
  }
  // From 2 m voxels up a wall is one flat colour, so it merges into a few faces; main.js paints its windows.
  function wallFar(I, u, y, s) {
    if (I.st !== 2) return I.flat;
    if (s === 8) return I.farg;
    if (I.st === 2) { if (I.nm && I.nm.lat && ((u + y) % 24 < s || ((u - y) % 24 + 24) % 24 < s)) return I.wall; return s === 2 ? (y % 16 < 2 ? I.slab : I.glass) : I.glass; }
    if (s === 2) { if (y < 4) return (u / 2 & 1) ? INSIDE : I.plinth; return (y & 3) >= 2 && (I.st === 1 || (u / 2 & 1)) ? I.win : I.wall; }
    return ((u / s + y / s) & 1) ? I.far : I.wall;
  }

  // ---------------------------------------------------------------- rasteriser
  const lots = new Map();
  let W = 0, gk, sd, rs, ru, rl, pk, bid, HB;
  function alloc(w) {
    if (gk && gk.length >= w * w) return;
    const n = w * w; gk = new Uint8Array(n); sd = new Float32Array(n); rs = new Int32Array(n); ru = new Float32Array(n); rl = new Float32Array(n); pk = new Uint8Array(n); bid = new Int32Array(n); HB = new Uint8Array(n);
  }
  function fillPoly(arr, val, rings, X0, Z0, s) {
    let a = 1e9, b = -1e9; for (const p of rings) for (let i = 1; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); }
    const j0 = Math.max(0, Math.ceil((a - Z0) / s - .5)), j1 = Math.min(W - 1, Math.floor((b - Z0) / s - .5)), xs = [];
    for (let j = j0; j <= j1; j++) {
      const z = Z0 + (j + .5) * s; xs.length = 0;
      for (const p of rings) for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) {
        const za = p[k + 1], zb = p[i + 1];
        if (za <= z !== zb <= z) xs.push(p[k] + (z - za) / (zb - za) * (p[i] - p[k]));
      }
      xs.sort((x, y) => x - y);
      for (let e = 0; e + 1 < xs.length; e += 2) {
        const i0 = Math.max(0, Math.ceil((xs[e] - X0) / s - .5)), i1 = Math.min(W - 1, Math.floor((xs[e + 1] - X0) / s - .5));
        if (i1 >= i0) arr.fill(val, j * W + i0, j * W + i1 + 1);
      }
    }
  }
  const SW = [2, 4, 4, 3, 2, 2, 2.5];
  function raster(X0, Z0, s, w, noInfill) {
    W = w; alloc(w); const n = w * w, X1 = X0 + w * s, Z1 = Z0 + w * s;
    gk.fill(0, 0, n); sd.fill(99, 0, n); rs.fill(-1, 0, n); pk.fill(0, 0, n); bid.fill(0, 0, n);
    for (const a of A) if (a.box[0] < X1 && a.box[2] > X0 && a.box[1] < Z1 && a.box[3] > Z0) fillPoly(gk, a.k, a.rings, X0, Z0, s);
    for (let o = 0; o < SG.length; o += 7) {
      const r = R[SG[o + 6]], c = r.c;
      if (s > 4 && c > 5 || s > 2 && c > 7) continue;
      const hw = Math.max(r.hw, s * .5), m = c < 7 ? hw + 46 : hw + 1;
      const ax = SG[o], az = SG[o + 1], bx = SG[o + 2], bz = SG[o + 3];
      if (Math.max(ax, bx) + m < X0 || Math.min(ax, bx) - m > X1 || Math.max(az, bz) + m < Z0 || Math.min(az, bz) - m > Z1) continue;
      const i0 = Math.max(0, (Math.min(ax, bx) - m - X0) / s | 0), i1 = Math.min(w - 1, (Math.max(ax, bx) + m - X0) / s | 0);
      const j0 = Math.max(0, (Math.min(az, bz) - m - Z0) / s | 0), j1 = Math.min(w - 1, (Math.max(az, bz) + m - Z0) / s | 0);
      const L = SG[o + 5] || .01, dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let j = j0; j <= j1; j++) for (let i = i0, q = j * w + i0; i <= i1; i++, q++) {
        const x = X0 + (i + .5) * s - ax, z = Z0 + (j + .5) * s - az;
        let t = x * dx + z * dz; const lat = x * -dz + z * dx, over = t < 0 ? -t : t > L ? t - L : 0;
        const d = (over ? Math.hypot(over, lat) : Math.abs(lat)) - hw;
        if (c > 6) { if (d < 0 && (!pk[q] || c === 7)) pk[q] = c; continue; }
        if (d < sd[q]) { sd[q] = d; rs[q] = o / 7; ru[q] = SG[o + 4] + Math.max(0, Math.min(L, t)); rl[q] = lat; }
      }
    }
    for (let i = 0; i < B.length; i++) { const b = B[i], q = b.box; if (q[0] < X1 && q[2] > X0 && q[1] < Z1 && q[3] > Z0) fillPoly(bid, i + 1, b.rings, X0, Z0, s); }
    for (const c of CLEAR) {
      const i0 = Math.max(0, Math.ceil((c.x0 - X0) / s - .5)), i1 = Math.min(w - 1, Math.floor((c.x1 - X0) / s - .5)), j0 = Math.max(0, Math.ceil((c.z0 - Z0) / s - .5)), j1 = Math.min(w - 1, Math.floor((c.z1 - Z0) / s - .5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (c.a && !G.inClear(c, X0 + (i + .5) * s, Z0 + (j + .5) * s)) continue; const q = j * w + i; if (c.soft) { if (!bid[q] && !gk[q] && sd[q] > 0) gk[q] = c.kind; continue; } bid[q] = 0; if (sd[q] > 0 || c.force) { gk[q] = c.kind; if (c.force) sd[q] = 50; } }
    }
    if (noInfill) return;
    // invented buildings: lots that front the nearest street
    for (let j = 0, q = 0; j < w; j++) for (let i = 0; i < w; i++, q++) {
      if (bid[q]) continue;
      const x = X0 + (i + .5) * s, z = Z0 + (j + .5) * s;
      if (!inMap(x, z)) {
        gk[q] = 0; pk[q] = 0;
        const bx = Math.floor(x / 104), bz = Math.floor(z / 62), fx = x - bx * 104, fz = z - bz * 62;
        if (fx < 11 || fz < 10) { sd[q] = -1; rs[q] = -1; continue; }
        sd[q] = 5; if (rnd(bx, bz, 5) < .05) { gk[q] = 1; continue; }
        const lx = Math.floor((fx - 11) / 31), lz = Math.floor((fz - 10) / 26);
        if (rnd(bx * 9 + lx, bz * 5 + lz, 6) < .1) continue;
        const id = 0x20000000 | (rnd(bx * 9 + lx, bz * 5 + lz, 7) * 0x1fffffff);
        if (!lots.has(id)) lots.set(id, { x, z, row: 0, fake: 1 });
        bid[q] = id; ru[q] = x + z; continue;
      }
      if (gk[q] || pk[q] || rs[q] < 0 || SET.infill === false) continue;
      const S = rs[q] * 7, ri = SG[S + 6], r = R[ri], sw = SW[r.c];
      if (sd[q] <= sw || sd[q] > 45 || r.c === 0 && sd[q] < 9) continue;
      if (MASKS.length && !maskAt(x, z)) continue;
      const lw = 9 + rnd(ri, 1) * 9, row = (sd[q] - sw) / 19 | 0, k = ru[q] / lw | 0, side = rl[q] > 0 ? 1 : 0;
      const a = rnd(ri, k * 8 + row * 2 + side, 21), garden = isCoyo(z);
      if (a < (row ? (garden ? .62 : .3) : .04)) { if (garden && a > .1) gk[q] = 1; continue; }
      const id = 0x20000000 | (rnd(ri, k * 8 + row * 2 + side, 22) * 0x1fffffff);
      if (!lots.has(id)) { // anchor on the street so every tile agrees about this lot
        const u = Math.min(r.len, (k + .5) * lw); let e = 0; while (e + 4 < r.p.length && u > segLen(r, e)) e += 2;
        lots.set(id, { x: r.p[0] + (r.p[r.p.length - 2] - r.p[0]) * u / r.len, z: r.p[1] + (r.p[r.p.length - 1] - r.p[1]) * u / r.len, row, lw });
      }
      bid[q] = id;
    }
  }
  const segLen = (r, e) => { let u = 0; for (let i = 0; i <= e; i += 2) u += Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]); return u; };
  function maskAt(x, z) {
    for (const M of MASKS) {
      const i = Math.floor((x - M.x0) / M.s), j = Math.floor((z - M.z0) / M.s);
      if (i >= 0 && j >= 0 && i < M.w && j < M.h) { const k = j * M.w + i; return M.bits[k >> 3] >> (k & 7) & 1; }
    }
    return false;
  }

  // ---------------------------------------------------------------- ground
  const g_ = {
    asph: col(0x4b4c50, T.GROUND), asph2: col(0x55565a, T.GROUND), line: col(0xc9c6bd, T.GROUND), yell: col(0xd9a92e, T.GROUND), walk: col(0xaca49a, T.GROUND), curb: col(0xc9c2b7, T.GROUND),
    ped: col(0xb3aba0, T.GROUND), ped2: col(0x8d867d, T.GROUND), pave: col(0x7f7871, T.GROUND), yard: col(0xa0988d, T.GROUND), dirt: col(0x9b8b72, T.GROUND), grass: col(0x6f9446, T.GROUND), grass2: col(0x7ea04f, T.GROUND),
    wood: col(0x5a7238, T.GROUND), wood2: col(0x6b6a42, T.GROUND), pitch: col(0x4f9a55, T.GROUND), court: col(0xb5604a, T.GROUND), water: col(0x3f7f86, T.WATER), path: col(0xc2a48c, T.GROUND),
    zoc: col(0x9b958d, T.GROUND), zoc2: col(0xaaa39a, T.GROUND), rock: col(SET.river ? 0xb8ad97 : 0x7d7264, T.STONE), bike: col(0x5b7d63, T.GROUND)
  };
  function groundAt(q, x, z, s, span) {
    if (gk[q] === 5 && !span) return g_.water;
    const d = sd[q], a = rs[q];
    if (d <= 0) {
      if (a < 0) return g_.asph2;
      const r = R[SG[a * 7 + 6]], u = ru[q], lat = rl[q];
      if (r.c === 6) return r.mad || s === 1 ? ((u / 6 | 0) * 6 === (u | 0) || Math.abs(Math.abs(lat) - 3.5) < .5 ? g_.ped2 : g_.ped) : g_.ped;
      if (r.c === 5) return s === 1 && ((x | 0) + (z | 0) & 3) === 0 ? g_.ped2 : g_.pave;
      if (s > 2) return g_.asph;
      const e = Math.min(r.ja ? u : 99, r.jb ? r.len - u : 99);
      if (s === 1) {
        if (r.c < 5 && r.c > 0 && r.len > 24) { if (e > 5 && e < 8.2) return (lat + 60 | 0) & 1 ? g_.line : g_.asph; if (e < 9.4 && e > 8.4) return g_.asph; }
        if (e > 9.5 && r.lanes > 1) {
          const l = lat + r.hw, k = Math.round(l / 3.2);
          if (k > 0 && k < r.lanes && Math.abs(l - k * 3.2) < .5) { if (!r.one && k === r.lanes >> 1) return g_.yell; if (u % 12 < 3) return g_.line; }
        }
      }
      return s < 4 && (u / 23 | 0) & 1 ? g_.asph : g_.asph2;
    }
    if (pk[q] === 8) return gk[q] === 1 || gk[q] === 2 ? g_.path : g_.ped;
    if (pk[q] === 7) return g_.asph2;
    if (a >= 0 && gk[q] !== 4) { const c = R[SG[a * 7 + 6]].c; if (d <= SW[c]) return s === 1 && d < 1 && c < 6 ? g_.curb : c === 6 ? g_.ped : g_.walk; }
    switch (gk[q]) {
      case 1: return s > 2 ? g_.grass : rnd(x / 5 | 0, z / 5 | 0, 1) < .5 ? g_.grass : g_.grass2;
      case 2: return s > 2 ? g_.wood : rnd(x / 4 | 0, z / 4 | 0, 2) < .6 ? g_.wood : g_.wood2;
      case 3: return rnd(x / 90 | 0, z / 90 | 0, 3) < .6 ? g_.pitch : g_.court;
      case 4: return s < 4 && (((x % 12) + 12) % 12 < s || ((z % 12) + 12) % 12 < s) ? g_.zoc2 : g_.zoc;
      case 6: return g_.dirt;
    }
    return MX && inMap(x, z) && (a < 0 || d > 46) ? g_.grass2 : g_.yard;
  }

  // ---------------------------------------------------------------- trees
  const JAC = [0xa892d2, 0x9a82c6, 0xb7a3dc], LAU = [0x4d7a36, 0x426c31, 0x5b8a3d], ASH = [0x7a9f45, 0x6c9340, 0x88a94c], AHU = [0x3f6634, 0x4a7239, 0x36592f], PAL = [0x7d9a4a, 0x6c8a40];
  const TRUNK = col(0x6b4f3a, T.GROUND), PTRUNK = col(0x8d7a60, T.GROUND);
  function tree(V, H, i, j, y0, kind, r, s) {
    const put = (x, y, z, c) => { if (x >= 0 && x < W && z >= 0 && z < W && y > 0 && y < H - 1) { const k = (y * W + z) * W + x; if (!V[k]) V[k] = c; } };
    let th, rx, ry, pal;
    if (kind === 0) { th = 4 + r * 2; rx = 3.2 + r * 1.6; ry = 2.6; pal = JAC; }
    else if (kind === 1) { th = 4; rx = 2.6 + r * 1.4; ry = 2.8; pal = LAU; }
    else if (kind === 2) { th = 6 + r * 3; rx = 3 + r * 1.6; ry = 4; pal = ASH; }
    else if (kind === 4) { th = 7 + r * 6; rx = 3.6 + r * 1.6; ry = 5.5; pal = AHU; }
    else { // palm
      th = 9 + r * 5 | 0; const c = col(pick(PAL, r), T.LEAF);
      for (let y = 1; y <= th / s; y++) put(i, y0 + y, j, PTRUNK);
      const t = y0 + Math.round(th / s) + 1; put(i, t, j, c);
      if (s === 1) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { put(i + a, t, j + b, c); put(i + 2 * a, t, j + 2 * b, c); put(i + 3 * a, t - 1, j + 3 * b, c); put(i + (a || 1), t - 1, j + (b || 1), c); put(i - (a || 1), t - 1, j + (b || 1), c); }
      else for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(i + a, t, j + b, c);
      return;
    }
    const c = col(pick(pal, (r * 7.3) % 1), T.LEAF), c2 = s > 1 ? c : col(pick(pal, (r * 3.1) % 1), T.LEAF);
    for (let y = 1; y <= th / s; y++) put(i, y0 + y, j, TRUNK);
    const cy = y0 + (th + ry * .6) / s, a = Math.ceil(rx / s), b = Math.ceil(ry / s);
    for (let y = -b; y <= b; y++) for (let z = -a; z <= a; z++) for (let x = -a; x <= a; x++) {
      const e = (x * x + z * z) * s * s / (rx * rx) + y * y * s * s / (ry * ry);
      if (e > 1.02 || s === 1 && e > .62 && rnd(i * 31 + x, y * 57 + 9, j * 17 + z) < .26) continue;
      put(i + x, Math.round(cy + y), j + z, y < 0 ? c2 : c);
    }
    if (a < 1 || rx / s < 1) put(i, Math.round(cy), j, c);
  }

  // ---------------------------------------------------------------- tile
  let VB = new Uint16Array(1);
  function tile(lv, tx, tz) {
    const s = 1 << lv, P = [7, 4, 2, 1][lv], w = N + 2 * P, ox = tx * N * s, oz = tz * N * s, X0 = ox - P * s, Z0 = oz - P * s;
    raster(X0, Z0, s, w);
    const nearHill = Math.hypot(ox + 64 * s - HX, oz + 64 * s - HZ) < 150 * 1.3 + 95 * s;
    let mh = 26;
    for (let q = 0; q < w * w; q++) if (bid[q]) { const h = info(bid[q]).h; if (h > mh) mh = h; }
    const drop = SET.river && s < 8 ? SET.river / s : 0; // streets stand this far above the river
    const H = Math.ceil((mh + 14 + (nearHill ? 48 : 0)) / s) + 5 + drop, L2 = w * w;
    if (VB.length < L2 * H) VB = new Uint16Array(L2 * H); else VB.fill(0, 0, L2 * H);
    const V = VB, nb = [1, -1, w, -w];
    HB.fill(drop, 0, L2);
    if (nearHill) for (let j = 0, q = 0; j < w; j++) for (let i = 0; i < w; i++, q++) {
      const t = Math.round(hill(X0 + (i + .5) * s, Z0 + (j + .5) * s) / s); HB[q] = t;
    }
    // columns
    for (let j = 0, q = 0; j < w; j++) for (let i = 0; i < w; i++, q++) {
      const x = X0 + (i + .5) * s, z = Z0 + (j + .5) * s, t = HB[q];
      if (drop && gk[q] === 5 && !bid[q]) {
        const deck = sd[q] <= 1.3 || pk[q]; V[q] = g_.water; if (!deck) { HB[q] = 0; continue; }
        V[drop * L2 + q] = sd[q] > .3 && !pk[q] ? g_.rock : groundAt(q, x, z, s, true); if (s === 1) { // arches between piers
          const m = Math.abs(((ru[q] + 9) % 19) - 9.5); V[(drop - 1) * L2 + q] = g_.rock; for (let y = 1; y < drop - 1; y++) if (m > 9.5 - 1.6 - (y - 1) * 1.5 && !(pk[q] && sd[q] > 1.3)) V[y * L2 + q] = g_.rock;
          if (sd[q] > .3 && !pk[q]) V[(drop + 1) * L2 + q] = g_.rock;
        } continue;
      }
      const g = s === 8 && !bid[q] && sd[q] > 0 && gk[q] !== 5 && gk[q] !== 1 && gk[q] !== 2 ? g_.yard : groundAt(q, x, z, s);
      for (let y = 0; y < t; y++) V[y * L2 + q] = g_.rock;
      V[t * L2 + q] = g;
      const id = bid[q]; if (!id) {
        if (drop && s === 1 && sd[q] > 0 && i > 0 && j > 0 && i < w - 1 && j < w - 1) for (const o of nb) if (gk[q + o] === 5 && sd[q + o] > 1.3 && !pk[q + o] && !bid[q + o]) { V[(t + 1) * L2 + q] = g_.rock; break; } // quay wall
        continue;
      }
      const I = info(id), h = Math.max(1, Math.round(I.h / s)), edge = i > 0 && j > 0 && i < w - 1 && j < w - 1;
      let open = 0, low = 1e9, wall = 0, skew = 0;
      if (edge) for (const o of nb) { const b = bid[q + o]; if (b === id) continue; wall = 1; if (!b) open = o; else { const k = Math.round(info(b).h / s); if (k < low) low = k; } }
      const man = I.st === 8 && I.h > 11 ? s === 1 ? 4 : s === 2 ? 2 : s === 4 ? 1 : 0 : 0; // depth of the mansard, in cells
      if (!wall && man) {
        let ring = false; if (s === 1 && i > 1 && j > 1 && i < w - 2 && j < w - 2) for (const o of nb) if (!bid[q + 2 * o]) { ring = true; break; }
        const top = ring ? h - 2 : h; for (let y = 1; y < top; y++) V[(t + y) * L2 + q] = y > h - man - 1 ? I.slope : s === 1 ? INSIDE : I.wall; V[(t + top) * L2 + q] = I.roof; continue;
      }
      if (!wall) {
        const inn = s === 1 ? INSIDE : I.wall, gfm = s === 1 ? (() => { const a = rnd(I.seed, x / 4 | 0, z / 4 | 0); return a < .45 ? INSIDE : col(pick(SHUT, (a - .45) / .55)); })() : inn;
        for (let y = 1; y < h; y++) V[(t + y) * L2 + q] = y < 5 ? gfm : inn;
        V[(t + h) * L2 + q] = I.roof; continue;
      }
      let u, L;
      if (id < 0x20000000) { [u, L, skew] = edgeU(B[id - 1], x, z); }
      else {
        const lot = lots.get(id);
        if (lot.fake) { L = 13; u = (((open === 1 || open === -1 ? z : x) % 13) + 13) % 13; }
        else { const S = rs[q] * 7, nx = SG[S + 2] - SG[S], nz = SG[S + 3] - SG[S + 1], alongX = Math.abs(nx) > Math.abs(nz), faceX = open === 1 || open === -1; L = lot.lw; u = faceX !== alongX ? ru[q] % L : (sd[q] % L); skew = Math.min(Math.abs(nx), Math.abs(nz)) / (Math.hypot(nx, nz) || 1); }
      }
      if (man && open) { // street and courtyard walls stop at the cornice; dormers sit on the slope
        const e = h - man; for (let y = 1; y <= e; y++) { const c = s === 1 ? wallCell(I, u, L, y - 1) : wallFar(I, u, (y - .5) * s, s); if (c) V[(t + y) * L2 + q] = c; }
        if (s === 1 && L > 4) { const n = Math.max(1, Math.round(L / I.p)), pp = L / n, k = u / pp | 0; if (Math.abs(u - (k + .5) * pp) < .55) { V[(t + e + 1) * L2 + q] = I.win; V[(t + e + 2) * L2 + q] = I.trim; } }
        if (s === 1 && I.awn && I.front && L > 4) { const n = Math.max(1, Math.round(L / I.p)), pp = L / n, k = u / pp | 0; if (Math.abs(u - (k + .5) * pp) < pp / 2 - .3) put1(V, (t + 4) * L2 + q + open, I.front); }
        continue;
      }
      for (let y = 1; y <= h; y++) {
        let c;
        if (open) c = s === 1 ? wallCell(I, u, L, y - 1) : wallFar(I, u, (y - .5) * s, s);
        else c = y > low ? I.side : I.wall;
        if (s === 2 && y === h && I.st !== 2) c = I.top;
        if (c) V[(t + y) * L2 + q] = c;
      }
      if (s === 1) {
        if (I.st !== 2 && I.st !== 8 && (!I.merlon || (u | 0) & 1)) V[(t + h + 1) * L2 + q] = I.corn ? I.trim : I.wall2;
        if (open) { // things that stick out: cornice, balconies, awnings
          const o = q + open, bo = t * L2 + o;
          if (I.corn && L > 3) put1(V, bo + (h) * L2, I.trim);
          if (L > 3) {
            const n = Math.max(1, Math.round(L / I.p)), pp = L / n, k = u / pp | 0, c = Math.abs(u - (k + .5) * pp);
            if (I.awn && I.shop && c < pp / 2 - .4 && rnd(I.seed, k, 9) < .55 && I.st !== 2) put1(V, bo + 4 * L2, col(pick(SIGN, rnd(I.seed, k, 4))));
            if (I.balc && c < 1.4 && skew < .13) for (let y = I.gf; y < h - 3; y += I.fl) put1(V, bo + (y + 1) * L2, IRON);
          }
        }
      }
    }
    // roofs: water tanks, stair rooms, church domes
    if (s < 4) {
      const st = 9, a0 = Math.floor(X0 / st), a1 = Math.floor((X0 + w * s) / st), b0 = Math.floor(Z0 / st), b1 = Math.floor((Z0 + w * s) / st);
      const BLK = col(0x23262a, T.GROUND), TINA = col(0x5c4a3e, T.GROUND), AC = col(0xd0d3d2, T.GROUND), GRN = col(0x5d8a3f, T.LEAF);
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
        const r = rnd(a, b, 31); if (r > .62) continue;
        const i = Math.floor(((a + .2 + .6 * rnd(a, b, 32)) * st - X0) / s), j = Math.floor(((b + .2 + .6 * rnd(a, b, 33)) * st - Z0) / s);
        if (i < 3 || j < 3 || i > w - 5 || j > w - 5) continue;
        const q = j * w + i, id = bid[q]; if (!id || bid[q + 2] !== id || bid[q - 1] !== id || bid[q + 2 * w] !== id || bid[q - w] !== id || bid[q + 2 * w + 2] !== id) continue;
        const I = info(id); if (I.st === 5) continue;
        if (I.st === 8) { // chimney stacks with clay pots
          const y = HB[q] + Math.round(I.h / s) + 1; if (y + 4 < H) { const n = s === 1 ? 3 : 1; for (let k = 0; k < n; k++) { V[y * L2 + q + k * (r < .3 ? 1 : w)] = I.trim; if (s === 1) { V[(y + 1) * L2 + q + k * (r < .3 ? 1 : w)] = I.trim; V[(y + 2) * L2 + q + k * (r < .3 ? 1 : w)] = POT; } } } continue;
        }
        const y = HB[q] + Math.round(I.h / s) + 1, bx = (dx, dy, dz, c) => { V[(y + dy) * L2 + q + dz * w + dx] = c; };
        if (I.st === 2) { for (let k = 0; k < 8; k++) if (y + 3 < H) bx(k & 1, k >> 2, k >> 1 & 1, AC); continue; }
        if (r < .3) { if (s === 1) { bx(0, 0, 0, I.side); bx(0, 1, 0, BLK); bx(1, 1, 0, BLK); bx(0, 1, 1, BLK); bx(1, 1, 1, BLK); bx(1, 0, 1, I.side); if (r < .1) { bx(0, 2, 0, TINA); } } else bx(0, 0, 0, BLK); }
        else if (r < .46) for (let dy = 0; dy < 3 / s; dy++) for (let k = 0; k < (s === 1 ? 9 : 1); k++) bx(k % 3, dy, k / 3 | 0, dy === 2 ? I.roof : r < .38 ? BRICK : I.side);
        else if (r < .52) for (let k = 0; k < 4 / s; k++) bx(k & 1, 0, k >> 1, GRN);
        else if (s === 1) { bx(0, 0, 0, AC); bx(1, 0, 0, AC); }
      }
      for (const b of B) if (b.hint === 1 && b.area > 160 && b.box[0] < X0 + w * s && b.box[2] > X0 && b.box[1] < Z0 + w * s && b.box[3] > Z0) church(V, H, b, X0, Z0, s, drop);
    }
    // trees
    const canopy = (x, z) => {
      const i = Math.floor((x - X0) / s), j = Math.floor((z - Z0) / s); if (i < 0 || j < 0 || i >= w || j >= w) return;
      const q = j * w + i; return NOTREE.some(c => Math.hypot(x - c[0], z - c[1]) < c[2]) || bid[q] || gk[q] === 5 || sd[q] < .2 || pk[q] === 7 || CLEAR.some(c => !c.trees && !c.soft && G.inClear(c, x, z, 1)) ? undefined : [i, j, q];
    };
    if (s < 8) {
      const st = 8.5, m = 6; let b = Math.floor((Z0 - m) / st);
      for (; b * st < Z0 + w * s + m; b++) for (let a = Math.floor((X0 - m) / st); a * st < X0 + w * s + m; a++) {
        const r = rnd(a, b, 41), x = (a + .15 + .7 * rnd(a, b, 42)) * st, z = (b + .15 + .7 * rnd(a, b, 43)) * st, c = canopy(x, z); if (!c) continue;
        const q = c[2], k = gk[q], kr = rnd(a, b, 44); let p = 0, kind = 1;
        const rd = rs[q] >= 0 ? R[SG[rs[q] * 7 + 6]] : null, wk = rd && sd[q] <= SW[rd.c] + 1;
        if (pk[q] === 8) p = 0;
        else if (k === 1) { p = .62; const alam = x > -1400 && x < -930 && z < -100 && z > -370; kind = alam ? (kr < .45 ? 0 : kr < .75 ? 2 : 1) : kr < .22 ? 0 : kr < .6 ? 2 : kr < .95 ? 1 : 3; }
        else if (k === 2) { p = .74; kind = kr < .8 ? 4 : kr < .9 ? 0 : 2; }
        else if (k === 4) { p = .05; kind = kr < .5 ? 0 : 1; }
        else if (rd && rd.ref && sd[q] < 9) { p = .8; kind = kr < .3 ? 0 : kr < .55 ? 1 : kr < .8 ? 2 : 3; }
        else if (wk && sd[q] > .8) { p = isCentro(x, z) ? .05 : isCoyo(z) ? .55 : rd.c < 5 ? .42 : .1; kind = kr < .34 ? 0 : kr < .72 ? 1 : kr < .92 ? 2 : 3; }
        if (SET.trees) [p, kind] = SET.trees({ k, kr, walk: wk && sd[q] > .8, grand: !!rd && rd.ref, near: sd[q] < 7, quay: !!rd && rd.quay, path: pk[q] === 8, x, z });
        if (s === 4 && k === 2) p *= .8;
        if (r < p) tree(V, H, c[0], c[1], HB[q], kind, rnd(a, b, 45), s);
      }
      for (let t = 0; t < TR.length; t += 2) if (TR[t] > X0 && TR[t] < X0 + w * s && TR[t + 1] > Z0 && TR[t + 1] < Z0 + w * s) { const c = canopy(TR[t] + .5, TR[t + 1] + .5); if (c) { const r = rnd(TR[t], TR[t + 1], 46); tree(V, H, c[0], c[1], HB[c[2]], !MX ? (r < .68 ? 2 : 1) : r < .4 ? 0 : r < .7 ? 1 : 2, rnd(TR[t], TR[t + 1], 47), s); } }
    }
    const m = G.meshVoxels(V, w, w, H, P, P + N, P, P + N, true, s > 2);
    if (s === 1) {
      const f = m.floor = new Uint8Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = (j + P) * w + i + P; let y = 1; while (y < H - 1 && y < 256 && V[y * L2 + q]) y++; f[j * N + i] = drop && gk[q] === 5 && !HB[q] ? 255 : Math.max(0, y - 1 - drop); }
      const k = m.surf = new Uint8Array(N * N);  // what footsteps sound like: 0 stone 1 asphalt 2 grass 3 water
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = (j + P) * w + i + P, r = rs[q] >= 0 ? R[SG[rs[q] * 7 + 6]].c : 9; k[j * N + i] = gk[q] === 5 ? 3 : sd[q] <= 0 && r < 5 || pk[q] === 7 ? 1 : (gk[q] === 1 || gk[q] === 2) && pk[q] !== 8 && sd[q] > 2 ? 2 : 0; }
      m.props = props(ox, oz, P);
    }
    return m;
  }
  const put1 = (V, k, c) => { if (!V[k]) V[k] = c; };
  function edgeU(b, x, z) {
    let best = 1e9, u = 0, L = 1, k0 = 0;
    for (const p of b.rings) for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) {
      const ax = p[k], az = p[k + 1], bx = p[i] - ax, bz = p[i + 1] - az, l2 = bx * bx + bz * bz || 1e-6;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / l2)), d = (x - ax - bx * t) ** 2 + (z - az - bz * t) ** 2;
      if (d < best) { best = d; L = Math.sqrt(l2); u = t * L; k0 = Math.min(Math.abs(bx), Math.abs(bz)) / L; }
    }
    return [Math.min(u, L - .01), L, k0];
  }
  function church(V, H, b, X0, Z0, s, lift) {
    const I = info(b.i + 1 > 0 ? B.indexOf(b) + 1 : 1), cx = (b.box[0] + b.box[2]) / 2, cz = (b.box[1] + b.box[3]) / 2, w = b.box[2] - b.box[0], d = b.box[3] - b.box[1];
    const r = Math.min(8, Math.min(w, d) * .28), tile = col(pick([0xd9a32e, 0x3f6fae, 0xb5553f, 0xc9c2b6], rnd(b.i, 3)), T.UPLIT), L2 = W * W;
    const set = (x, y, z, c) => { const i = Math.floor((x - X0) / s), j = Math.floor((z - Z0) / s), k = Math.floor(y / s) + 1 + lift; if (i >= 0 && j >= 0 && i < W && j < W && k < H - 1) V[k * L2 + j * W + i] = c; };
    if (r < 2.5) return;
    if (SET.spires) { // a slate-roofed bell tower instead of a dome
      const sl = col(0x59646e, T.GROUND), px = b.box[0] + w * (.3 + .4 * rnd(b.i, 4)), pz = b.box[1] + d * (.3 + .4 * rnd(b.i, 5)); for (let y = 0; y < 30; y += s) { const q = y < 13 ? 2.6 : 2.6 * (1 - (y - 13) / 17); for (let z = -3; z <= 3; z += s) for (let x = -3; x <= 3; x += s) if (Math.abs(x) <= q && Math.abs(z) <= q) set(px + x, I.h - 3 + y, pz + z, y < 13 ? (y > 8 && y < 11 && (x === 0 || z === 0) ? INSIDE : I.wall) : sl); } return;
    }
    for (let y = 0; y < r + 5; y += s) for (let z = -r; z <= r; z += s) for (let x = -r; x <= r; x += s) {
      const q = Math.hypot(x, z), rr = y < 3 ? r : Math.sqrt(Math.max(0, r * r - (y - 3) ** 2));
      if (q <= rr) set(cx + x, I.h + y, cz + z, y < 3 ? I.trim : tile);
    }
    for (let y = 0; y < 4; y += s) set(cx, I.h + r + 3 + y, cz, I.trim);
    const tx = b.box[0] + (rnd(b.i, 4) < .5 ? 3 : w - 5), tz = b.box[3] - 5;
    for (let y = 0; y < 22; y += s) for (let z = 0; z < 5; z += s) for (let x = 0; x < 5; x += s) {
      const t = y > 15 ? (y - 15) * .45 : 0; if (x < t || z < t || x > 4 - t || z > 4 - t) continue;
      if (y > 7 && y < 12 && (x === 2 || z === 2) && s === 1) continue;
      set(tx + x, I.h - 6 + y, tz + z, y > 15 ? tile : y === 13 || y === 6 ? I.trim : I.wall);
    }
  }
  // Street furniture: [type, x, y, z, angle, colour] ...  drawn as instanced props by life.js
  function props(ox, oz, P) {
    const o = [], inT = (x, z) => x >= ox && z >= oz && x < ox + N && z < oz + N, at = (x, z) => (Math.floor(z - oz) + P) * W + Math.floor(x - ox) + P;
    const free = (x, z) => !CLEAR.some(c => !c.props && !c.soft && G.inClear(c, x, z, 2));
    R.forEach((r, ri) => {
      if (r.c > 6 || r.c === 0) return;
      let u = 0;
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const ax = r.p[i], az = r.p[i + 1], dx0 = r.p[i + 2] - ax, dz0 = r.p[i + 3] - az, L = Math.hypot(dx0, dz0), dx = dx0 / L, dz = dz0 / L;
        const far = Math.max(ax, r.p[i + 2]) < ox - 20 || Math.min(ax, r.p[i + 2]) > ox + N + 20 || Math.max(az, r.p[i + 3]) < oz - 20 || Math.min(az, r.p[i + 3]) > oz + N + 20;
        const place = (step, phase, off, f) => { for (let k = Math.ceil((u - phase) / step); k * step + phase < u + L; k++) { const t = k * step + phase - u, x = ax + dx * t - dz * off, z = az + dz * t + dx * off; if (t < 0 || !inT(x, z)) continue; const q = at(x, z); if (bid[q] || !free(x, z)) continue; f(k, x, z, q); } };
        if (!far) {
          const an = Math.atan2(dx, dz), hw = r.hw;
          place(26, 12, hw + .9, (k, x, z, q) => { if (sd[q] > .1) o.push(0, x, 0, z, an, 0); }); place(26, 25, -hw - .9, (k, x, z, q) => { if (sd[q] > .1) o.push(0, x, 0, z, an + Math.PI, 0); });
          if (r.c === 4 || r.c === 3) for (const sd1 of [1, -1]) place(6.4, 3, sd1 * (hw - 1), (k, x, z, q) => { const v = u + 0, e = k * 6.4 + 3; if (e > 11 && e < r.len - 11 && rnd(ri, k, 51 + sd1) < .5 && Math.abs(sd[q] + 1) < .9) o.push(1, x, 0, z, sd1 > 0 && r.one ? an : an + (sd1 > 0 ? 0 : r.one ? 0 : Math.PI), rnd(ri, k, 53) * 16777215); });
          if (r.c >= 4 && ax > -2600) for (const sd1 of [1, -1]) place(5.5, 2, sd1 * (hw + (r.c === 6 ? -.4 : 1.1)), (k, x, z, q) => { if (r.mad || !MX) return; const busy = rnd(ri, 60 + sd1) < (isCoyo(az) ? .05 : ax > 380 ? .75 : ax > -850 ? .24 : .1); if (busy && rnd(ri, k, 61 + sd1) < .7 && Math.abs(k * 5.5 - r.len / 2) < r.len / 2 - 9) o.push(2, x, 0, z, an + (sd1 > 0 ? Math.PI / 2 : -Math.PI / 2), rnd(ri, k, 63) * 16777215); });
          if (!MX) {
            for (const sd1 of [1, -1]) { if (r.quay) place(3.1, 9, sd1 * (hw + 2.4), (k, x, z, q) => { const e = at(x - dz * sd1 * 5, z + dx * sd1 * 5); if ((gk[e] === 5 || gk[at(x - dz * sd1 * 11, z + dx * sd1 * 11)] === 5) && gk[q] !== 5 && k % 9 < 6) o.push(6, x, 0, z, an + (sd1 > 0 ? Math.PI / 2 : -Math.PI / 2), rnd(ri, k, 91) * 16777215); });
              if (r.c > 0 && r.c < 7) place(8.5, 4, sd1 * (hw + (r.c > 4 ? -.8 : 1.6)), (k, x, z, q) => { if (gk[q] !== 5 && rnd(ri, k >> 2, 92 + sd1) < (r.c > 4 ? .3 : .13) && Math.abs(k * 8.5 + 4 - r.len / 2) < r.len / 2 - 8) o.push(7, x, 0, z, an + (sd1 > 0 ? Math.PI / 2 : -Math.PI / 2), rnd(ri, k >> 2, 93) * 16777215); }); }
            if (r.ref) place(150, 60, hw + 1.5, (k, x, z) => o.push(8, x, 0, z, an, 0));
          }
          if (!MX) { } else if (isCoyo(az) ? r.c > 4 && Math.hypot(ax - PLAZA[0], az - PLAZA[1]) < 260 && rnd(ri, 70) < .5 : r.c === 6 && ax > -900 || r.c === 5 && ax > -300 && rnd(ri, 70) < .4) place(13, 6, 0, (k, x, z, q) => { if (sd[q] < 0) o.push(3, x, 0, z, an, rnd(ri, k, 71) * 16777215); });
        }
        u += L;
      }
    });
    for (let i = 0; i < MT.length; i += 2) if (inT(MT[i], MT[i + 1]) && !bid[at(MT[i], MT[i + 1])]) o.push(4, MT[i], 0, MT[i + 1], 0, 0);
    for (let b = Math.floor(oz / 11); b * 11 < oz + N; b++) for (let a = Math.floor(ox / 11); a * 11 < ox + N; a++) {
      const x = (a + rnd(a, b, 81)) * 11, z = (b + rnd(a, b, 82)) * 11; if (!inT(x, z) || !free(x, z)) continue; const q = at(x, z);
      if (pk[q] !== 8 && (pk[q - 1] === 8 || pk[q + 1] === 8 || pk[q + W] === 8 || pk[q - W] === 8) && gk[q] && !bid[q]) o.push(5, x, HB[q] - (SET.river || 0), z, pk[q - 1] === 8 ? Math.PI * 1.5 : pk[q + 1] === 8 ? Math.PI / 2 : pk[q + W] === 8 ? 0 : Math.PI, 0);
    }
    return new Float32Array(o);
  }

  // ---------------------------------------------------------------- the ring of volcanoes
  function mountains() {
    const w = 236, H = 44, L2 = w * w, V = new Uint16Array(L2 * H), c = 118; // cells of 110 m across, 45 m up
    const rock = col(0x6d7a78, T.GROUND), low = col(0x5f7a56, T.GROUND), hi = col(0x8a8078, T.GROUND), snow = col(0xf3f4f6, T.GROUND);
    const P = [[93, 47, 34, 22, 1.25], [101, 25, 24, 13, .9], [98, 34, 21, 12, .9], [105, 17, 20, 12, .9], [-30, 98, 19, 24, 1], [-55, 92, 14, 20, 1], [0, 104, 12, 26, 1], [40, 103, 11, 24, 1], [70, 80, 12, 18, 1], [-104, 30, 10, 28, 1], [-100, -30, 11, 26, 1], [-90, 66, 13, 22, 1], [20, -92, 9, 18, 1], [48, -88, 8, 16, 1], [-10, -98, 7, 20, 1], [104, -20, 9, 22, 1]];
    for (let j = 1; j < w - 1; j++) for (let i = 1; i < w - 1; i++) {
      const x = i - c, z = j - c, r = Math.hypot(x, z); if (r < 74 || r > 117) continue; let h = 0;
      for (const [px, pz, ph, pr, k] of P) { const d = Math.hypot(x - px, z - pz) / pr; if (d < 1) h = Math.max(h, ph * (k > 1 ? Math.pow(1 - d, 1.15) : smooth(1 - d))); }
      h += (rnd(i, j, 91) - .5) * 1.4 + Math.sin(i * .5) * Math.cos(j * .4) * .9; h = Math.min(H - 3, h * smooth((r - 74) / 12) - 1.6 | 0);
      for (let y = 1; y <= h; y++) V[(y * w + j) * w + i] = y > 19 + rnd(i, j, 92) * 2 && x > 85 ? snow : y > 13 ? hi : y > 6 ? rock : low;
    }
    return G.meshVoxels(V, w, w, H, 1, w - 1, 1, w - 1, false);
  }

  // ---------------------------------------------------------------- messages
  G.cityInternals = { decode, raster, get: () => ({ gk, sd, pk, bid, rs, W }), tile, inMap };
  G.onmessage = e => {
    const m = e.data;
    if (m.city) { decode(m.city); return; }
    const t0 = performance.now(); let r;
    if (m.landmark !== undefined) r = G.buildLandmark(m.landmark); else if (m.mountains) r = mountains(); else r = tile(m.l, m.x, m.z);
    r.id = m.id; r.ms = performance.now() - t0;
    const tr = []; for (const k of r.lods || [r]) tr.push(k.pos.buffer, k.col.buffer); if (r.floor) tr.push(r.floor.buffer); if (r.props) tr.push(r.props.buffer, r.surf.buffer);
    G.postMessage(r, tr);
  };
}
if (typeof module !== 'undefined') module.exports = CityWorker;
