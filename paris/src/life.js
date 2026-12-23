/* Everything that moves or stands in the street: traffic on the real road graph, people,
   stalls, lamps, papel picado, the Zocalo flag, pigeons, clouds. All instanced. */
(function () {
  'use strict';
  const C = window.CDMX; if (!C.scene) return;
  const CC = window.CITYCONF || null, LF = CC && CC.life || {}; // another city's own street life; without it this is Mexico City
  const { scene, U, clamp, S } = Object.assign({}, C, { S: C.state }), R = Math.random, D = window.CITY;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), O0 = new THREE.Matrix4().makeScale(0, 0, 0);

  // box list -> geometry. [x, y, z, w, h, d, colour, flags]  x and z are centres, y is the underside. flags: p paint, e glows, s swings, t swings the other way
  function model(list) {
    const pos = [], nor = [], c = [], f = [], F = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    for (const [x, y, z, w, h, d, k, g = ''] of list) {
      col.setHex(k); const s = g.includes('s') ? 1 : g.includes('t') ? -1 : 0;
      for (const [n, u, v] of F) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        const q = [0, 1, 2].map(i => n[i] + u[i] * a + v[i] * b); pos.push(x + q[0] * w / 2, y + h / 2 + q[1] * h / 2, z + q[2] * d / 2); nor.push(...n); c.push(col.r, col.g, col.b); f.push(g.includes('p') ? 1 : 0, g.includes('e') ? 1 : 0, s);
      }
    }
    const o = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', c], ['aF', f]]) o.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return o;
  }
  C.model = model;
  const W = 0xffffff, K = 0x1d1f22, GL = 0x2b3a46, TY = 0x17181a, LI = 0xfff0c4, RE = 0xd3261c;
  const wheels = (x, z1, z2) => [[-x, 0, z1, .3, .7, .7, TY], [x, 0, z1, .3, .7, .7, TY], [-x, 0, z2, .3, .7, .7, TY], [x, 0, z2, .3, .7, .7, TY]];
  const lamps = (x, y, z1, z2) => [[-x, y, z1, .4, .25, .12, LI, 'e'], [x, y, z1, .4, .25, .12, LI, 'e'], [-x, y, -z2, .4, .25, .12, RE, 'e'], [x, y, -z2, .4, .25, .12, RE, 'e']];
  const car = (a, b, f) => [[0, .35, 0, 1.8, .6, 4.2, a, f], [0, .95, -.25, 1.6, .55, 2.3, GL], [0, 1.45, -.25, 1.6, .12, 2, b, f], [-.82, .95, -.25, .06, .55, .12, b, f], [.82, .95, -.25, .06, .55, .12, b, f], ...wheels(.8, 1.3, -1.3), ...lamps(.6, .6, 2.1, 2.1), [0, .3, 2.1, 1.7, .15, .12, K], [0, .3, -2.1, 1.7, .15, .12, K]];
  const PINK = 0xe0257c;
  const G = {
    sedan: model(car(W, W, 'p')),
    taxi: model([...car(W, W, ''), [0, .35, 0, 1.84, .34, 4.24, PINK], [0, 1.57, -.25, 1.6, .06, 2, PINK], [0, 1.62, -.1, .8, .22, .3, W, 'e']]),
    vocho: model([[0, .35, 0, 1.6, .5, 3.8, W, 'p'], [0, .8, 1.1, 1.2, .25, 1.4, W, 'p'], [0, .8, -1.2, 1.3, .35, 1.2, W, 'p'], [0, .85, -.1, 1.45, .55, 1.7, GL], [0, 1.4, -.1, 1.3, .14, 1.3, W, 'p'], [-.75, .4, 1.2, .4, .5, 1, W, 'p'], [.75, .4, 1.2, .4, .5, 1, W, 'p'], [-.75, .4, -1.2, .4, .5, 1, W, 'p'], [.75, .4, -1.2, .4, .5, 1, W, 'p'], ...wheels(.75, 1.2, -1.2), ...lamps(.55, .7, 1.85, 1.9)]),
    bus: model([[0, .4, 0, 2.5, 3.8, 10.6, 0xc8202f], [0, 1.3, 0, 2.56, .9, 9.6, GL], [0, 2.9, 0, 2.56, .85, 10, GL], [0, 1.3, 5.2, 2.2, 1.1, .3, GL], [0, 2.8, 5.2, 2.3, 1, .3, GL], [0, 2.35, 5.3, 1.7, .32, .14, 0xffc04a, 'e'], [0, .42, 0, 2.54, .3, 10.62, 0x8f1420], [0, 4.2, 0, 2.3, .1, 10.2, 0xe5e3de], ...wheels(1.1, 3.6, -3.2), ...lamps(.9, .7, 5.3, 5.3)]),
    pesero: model([[0, .4, 0, 2.2, 1, 6.6, 0x2f8a57], [0, 1.4, 0, 2.2, 1.2, 6.6, 0xdfe0da], [0, 1.6, 0, 2.26, .75, 5.8, GL], [0, 1.5, 3.22, 1.9, .95, .2, GL], [0, 2.6, 0, 2.1, .15, 6.3, 0xe9e8e2], [0, 2.45, 3.25, 1.3, .25, .14, 0xffd36a, 'e'], ...wheels(.95, 2.1, -2.1), ...lamps(.8, .7, 3.3, 3.3)]),
    person: model([[-.13, 0, 0, .2, .82, .22, 0x2b3550, 's'], [.13, 0, 0, .2, .82, .22, 0x2b3550, 't'], [0, .8, 0, .52, .64, .3, W, 'p'], [-.33, .85, 0, .14, .56, .2, W, 'pt'], [.33, .85, 0, .14, .56, .2, W, 'ps'], [0, 1.46, 0, .3, .3, .3, 0xb98260], [0, 1.68, -.03, .34, .14, .34, 0x221a17], [0, 1.5, -.16, .32, .24, .08, 0x221a17]]),
    woman: model([[-.11, 0, 0, .17, .82, .2, 0x3a2b3c, 's'], [.11, 0, 0, .17, .82, .2, 0x3a2b3c, 't'], [0, .55, 0, .5, .3, .34, W, 'p'], [0, .8, 0, .44, .62, .28, W, 'p'], [-.28, .85, 0, .12, .54, .17, 0xc08d69, 't'], [.28, .85, 0, .12, .54, .17, 0xc08d69, 's'], [0, 1.42, 0, .28, .3, .28, 0xc08d69], [0, 1.64, -.03, .32, .13, .33, 0x2a1b14], [0, 1.15, -.17, .3, .56, .1, 0x2a1b14], [.34, .8, .1, .1, .3, .3, 0xb5413a]]),
    organ: model([[-.13, 0, 0, .2, .82, .22, 0xa99a72], [.13, 0, 0, .2, .82, .22, 0xa99a72], [0, .8, 0, .54, .64, .32, 0xb5a67d], [-.33, .9, .15, .14, .2, .5, 0xb5a67d], [.33, .9, .15, .14, .2, .5, 0xb5a67d], [0, 1.46, 0, .3, .3, .3, 0xb07a58], [0, 1.74, 0, .38, .16, .4, 0x9b8c63], [0, 1.72, .22, .36, .06, .16, 0x3c3527], [0, .75, .55, .85, .62, .42, 0x6f3b22], [0, 1.37, .55, .92, .06, .48, 0x3f2214], [0, .85, .77, .6, .38, .04, 0xd7a63c], [.52, 1, .55, .16, .08, .08, 0xcfcfca], [0, 0, .55, .08, .76, .08, 0x3f2214]]),
    dancer: model([[-.14, 0, 0, .2, .78, .22, 0xa86f4e, 's'], [.14, 0, 0, .2, .78, .22, 0xa86f4e, 't'], [-.14, .12, 0, .28, .22, .3, 0xd8b77a, 's'], [.14, .12, 0, .28, .22, .3, 0xd8b77a, 't'], [0, .62, 0, .5, .3, .34, W, 'p'], [0, .85, 0, .5, .58, .28, 0xa86f4e], [0, 1.2, 0, .62, .22, .36, 0xe0b23a], [-.36, .95, .1, .14, .48, .2, 0xa86f4e, 't'], [.36, .95, .1, .14, .48, .2, 0xa86f4e, 's'], [0, 1.44, 0, .28, .3, .28, 0xa86f4e], [0, 1.66, 0, .36, .12, .34, 0xe0b23a], ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => [i * .15, 1.74 - Math.abs(i) * .07, -.06, .1, .95 - Math.abs(i) * .08, .06, [0x1f8a5b, 0xc4302b, 0x2468b4, 0xe8a51e][(i + 4) % 4]])]),
    globero: model([[-.13, 0, 0, .2, .82, .22, 0x3b4252], [.13, 0, 0, .2, .82, .22, 0x3b4252], [0, .8, 0, .52, .64, .3, 0xd9d4c8], [.33, 1.1, .1, .14, .5, .2, 0xd9d4c8], [0, 1.46, 0, .3, .3, .3, 0xb98260], [0, 1.72, 0, .7, .08, .7, 0xdcc58e], [0, 1.8, 0, .34, .16, .34, 0xdcc58e], [.33, 1.5, .1, .03, 2.4, .03, 0xcfcfcf], ...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, y = 3 + (i % 6) * .5, r = .3 + .65 * Math.sin((i % 6 + 1) / 7 * Math.PI); return [.33 + Math.cos(a) * r, y, .1 + Math.sin(a) * r, .46, .5, .46, [0xe0257c, 0xf2b71f, 0x2f8fd0, 0xd8362f, 0x36a35f, 0x8c56b8, 0xf4f0e6][i % 7]]; })]),
    cart: model([[0, .5, 0, .9, .7, 1.7, 0x8f979b], [0, 1.2, -.3, .7, .3, .8, 0xaab1b4], [0, 1.2, .6, .22, 1, .22, 0x555b5e], [0, 2.2, .6, .34, .12, .34, 0x44494c], ...wheels(.5, .55, -.55), [-.13, 0, -1.5, .2, .82, .22, 0x2f3a4a], [.13, 0, -1.5, .2, .82, .22, 0x2f3a4a], [0, .8, -1.5, .52, .64, .3, 0xe6e1d4], [0, 1.46, -1.5, .3, .3, .3, 0xa8734f], [0, 1.72, -1.5, .4, .12, .42, 0xc8322b], [0, .35, .87, .3, .2, .1, 0xff8a2a, 'e']]),
    lamp: model([[0, 0, 0, .5, .5, .5, 0x24382f], [0, .5, 0, .18, 4.2, .18, 0x24382f], [0, 4.6, .45, .12, .12, 1.1, 0x24382f], [0, 4.2, .95, .4, .42, .4, 0xfff1cf, 'e'], [0, 4.62, .95, .5, .1, .5, 0x24382f]]),
    stall: model([[-1.3, 0, -.9, .08, 2.3, .08, 0x9a9a98], [1.3, 0, -.9, .08, 2.3, .08, 0x9a9a98], [-1.3, 0, .9, .08, 2.1, .08, 0x9a9a98], [1.3, 0, .9, .08, 2.1, .08, 0x9a9a98], [0, 2.3, -.5, 3, .1, 1.3, W, 'p'], [0, 2.15, .6, 3, .1, 1.1, W, 'p'], [0, 1.95, 1.15, 3, .25, .06, W, 'p'], [0, .75, .1, 2.6, .1, 1.4, 0xb9936a], [0, 0, .78, 2.6, .8, .06, W, 'p'], ...Array.from({ length: 14 }, (_, i) => [-1.1 + (i % 7) * .37, .85, -.2 + (i / 7 | 0) * .5, .3, .18 + (i * 7 % 5) * .05, .36, [0xe8662a, 0xf0c02c, 0x4f9a3e, 0xc8322b, 0x8c4aa0, 0xf3eee2, 0x2f7fb5][i * 3 % 7]]), [0, 1.9, 0, .2, .2, .2, 0xfff2cc, 'e']]),
    picado: model([[0, 6.4, 0, 12.6, .03, .03, 0x333333], ...Array.from({ length: 12 }, (_, i) => [-5.8 + i * 1.05, 5.5, 0, .84, .88, .03, [0xe0257c, 0xf2b71f, 0x2aa198, 0x7d3fa8, 0xe8562a, 0x3a9a4e][i % 6], 's']), ...Array.from({ length: 12 }, (_, i) => [-5.8 + i * 1.05, 5.36, 0, .28, .14, .03, [0xe0257c, 0xf2b71f, 0x2aa198, 0x7d3fa8, 0xe8562a, 0x3a9a4e][i % 6], 's'])]),
    metro: model([[0, 0, 0, 3.4, 1, .25, 0xa9a39a], [-1.6, 0, 2, .25, 1, 4.2, 0xa9a39a], [1.6, 0, 2, .25, 1, 4.2, 0xa9a39a], [0, .02, 2, 3, .04, 4, 0x15171a], [0, .06, 3.6, 3, .05, .5, 0x8d877e], [0, .05, 3, 3, .04, .4, 0x6d6861], [0, .05, 2.4, 3, .03, .4, 0x4a4743], [2.2, 0, .1, .2, 3.4, .2, 0x3a3d40], [2.2, 3.2, .1, 1.5, 1.5, .24, 0xe8641b, 'e'], [1.85, 3.5, .24, .22, .85, .06, W, 'e'], [2.2, 3.5, .24, .22, .85, .06, W, 'e'], [2.55, 3.5, .24, .22, .85, .06, W, 'e'], [2.2, 4.2, .24, .92, .2, .06, W, 'e']]),
    bench: model([[0, .4, 0, 1.8, .1, .5, 0x2f5a43], [0, .55, -.24, 1.8, .5, .08, 0x2f5a43], [-.75, 0, 0, .1, .42, .45, 0x1d2321], [.75, 0, 0, .1, .42, .45, 0x1d2321]]),
    pigeon: model([[0, .1, 0, .16, .16, .34, 0x7b8088], [0, .2, .18, .11, .16, .11, 0x5a6570], [0, .14, -.24, .12, .05, .18, 0x4c5158], [-.16, .2, 0, .2, .03, .24, 0x9aa0a8, 's'], [.16, .2, 0, .2, .03, .24, 0x9aa0a8, 's']]),
    plane: model([[0, 0, 0, 4, 4, 38, 0xf1f1ee], [0, 1, 19.5, 3, 2.4, 3, 0xf1f1ee], [0, 2.4, 19, 3.2, .8, 1.6, GL], [0, .3, 1, 36, .6, 6, 0xd9dbdc], [0, 3, -17, 13, .5, 3.6, 0x1f3f6e], [0, 4, -17.5, .6, 7, 4.4, 0x1f3f6e], [-7, -1.6, 3, 2, 2, 4.6, 0xb9bec2], [7, -1.6, 3, 2, 2, 4.6, 0xb9bec2], [-18, .4, 0, .6, .5, .6, RE, 'e'], [18, .4, 0, .6, .5, .6, 0x3ad06a, 'e']])
  };
  G.bouquin = model([[0, 0, 0, 2.2, .95, .5, 0x8a8478], [0, .95, 0, 2.3, .42, .85, 0x1f4d38], [0, 1.37, -.34, 2.3, .75, .1, 0x1f4d38], [0, 2.05, .02, 2.3, .07, .85, 0x1a4030], ...Array.from({ length: 12 }, (_, i) => [-1 + i * .18, 1.37, .05, .13, .26 + (i * 7 % 4) * .03, .5, [0xc4472e, 0xe9dcc0, 0x2f5f9e, 0xe0a52c, 0x7a5a9a, 0x3f7a58][i * 5 % 6]])]);
  G.cafe = model([...[-1.1, 1.1].flatMap(x => [[x, 0, 0, .09, .72, .09, 0x2a2c2e], [x, .72, 0, .72, .05, .72, 0xe9e4d8], ...[-.62, .62].flatMap(z => [[x, .42, z, .42, .05, .42, W, 'p'], [x, .47, z + Math.sign(z) * .19, .42, .46, .05, W, 'p'], [x - .17, 0, z, .04, .42, .36, 0x7a5a3a], [x + .17, 0, z, .04, .42, .36, 0x7a5a3a]])]), [-1.1, .77, .1, .1, .14, .1, 0x6b3f22], [1.2, .77, -.1, .1, .2, .1, 0xd9a93a]]);
  G.morris = model([[0, 0, 0, 1.5, .5, 1.5, 0x1f4d38], [0, .5, 0, 1.25, 2.6, 1.25, 0xe9dcc0], [0, .8, .64, .9, 1.9, .03, 0xc4472e, 'e'], [.64, .8, 0, .03, 1.9, .9, 0x2f5f9e, 'e'], [-.64, .8, 0, .03, 1.9, .9, 0xe0a52c, 'e'], [0, 3.1, 0, 1.7, .25, 1.7, 0x1f4d38], [0, 3.35, 0, 1.2, .4, 1.2, 0x1f4d38], [0, 3.75, 0, .7, .4, .7, 0x1f4d38], [0, 4.15, 0, .15, .5, .15, 0xd9a93a]]);
  if (LF.models) Object.assign(G, LF.models(model));
  const walk = { value: 1 }, mat = C.propMaterial(), matW = C.propMaterial({ walk }), matS = C.propMaterial({ sway: 1, side: THREE.DoubleSide });
  function pool(geo, n, m = mat, shadow = true) { const i = new THREE.InstancedMesh(geo, m, n); i.frustumCulled = false; i.castShadow = shadow; i.receiveShadow = true; i.count = 0; i.setColorAt(0, col.set(W)); scene.add(i); return i; }
  const put = (p, i, x, y, z, a, c, s = 1) => { p.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, a), Z.setScalar(s))); if (c !== undefined) p.setColorAt(i, col.set(c)); };
  const done = (p, n, colour) => { p.count = n; p.instanceMatrix.needsUpdate = true; if (colour) p.instanceColor.needsUpdate = true; };

  const PAINT = [0xe9e9e6, 0xe9e9e6, 0xb7bbbe, 0x8b9094, 0x3a3d42, 0x22252a, 0xa3282a, 0x2c4d7c, 0x5b6b78, 0xb09a72, 0x2f5d4a], VOCHO = [0x3f8f5a, 0xe9dfc4, 0xc93b32, 0x4f8fb8, 0xe8b730, 0xe9e9e6], TARP = [0xe0257c, 0xe0257c, 0x2468b4, 0xf0b429, 0xc4302b, 0x2f9a6a, 0xeae5da, 0x7d3fa8], CLOTH = [0xd9d4c8, 0xc4302b, 0x2f5f9e, 0x2b2d33, 0xe0a52c, 0x4a7a58, 0xe07a9a, 0x7a5a9a, 0xf0ece2, 0x8a8f96, 0xe0662a, 0x37536b];
  const pick = (a, r) => a[Math.min(a.length - 1, r * a.length | 0)];

  // ------------------------------------------------------------------ static furniture from the loaded 1 m tiles
  const big = C.touch ? .5 : 1, stat = { lamp: pool(G.lamp, 2200), sedan: pool(G.sedan, 1500 * big), vocho: pool(G.vocho, 400 * big), taxi: pool(G.taxi, 300 * big), stall: pool(G.stall, 900), picado: pool(G.picado, 300, matS), metro: pool(G.metro, 40), bench: pool(G.bench, 500), ...(CC ? { bouquin: pool(G.bouquin, 700), cafe: pool(G.cafe, 700), morris: pool(G.morris, 60) } : {}) };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(.25, 'rgba(255,170,80,.42)'); g.addColorStop(1, 'rgba(255,140,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glow = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex, size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glow.frustumCulled = false; scene.add(glow);
  (C.onTiles = C.onTiles || []).push(L0 => {
    const n = { lamp: 0, sedan: 0, vocho: 0, taxi: 0, stall: 0, picado: 0, metro: 0, bench: 0, bouquin: 0, cafe: 0, morris: 0 }, g = [], solid = C.props = new Set();
    const wall = (x, z, a, w, d) => { const s = Math.sin(a), c = Math.cos(a); for (let i = -d / 2; i <= d / 2; i += .45) for (let j = -w / 2; j <= w / 2; j += .45) solid.add(Math.floor((x + s * i + c * j) * 2) * 65536 + Math.floor((z + c * i - s * j) * 2)); };
    const add = (k, x, y, z, a, c) => { const p = stat[k]; if (n[k] < p.instanceMatrix.count) put(p, n[k]++, x, y, z, a, c); };
    for (const t of L0) if (t.props) for (let i = 0; i < t.props.length; i += 6) {
      const [k, x, y, z, a, c] = t.props.subarray(i, i + 6), r = (c % 997) / 997, q = (c % 89) / 89;
      if (k === 0) { add('lamp', x, y, z, a + Math.PI / 2, W); g.push(x + Math.cos(a) * .95, 4.4, z - Math.sin(a) * .95); }
      else if (k === 1) { wall(x, z, a, 1.8, 4.2); add(r < .1 ? 'vocho' : r < .16 ? 'taxi' : 'sedan', x, y, z, a, r < .1 ? pick(VOCHO, q) : pick(PAINT, q)); }
      else if (k === 2) { wall(x, z, a, 2.7, 1.8); add('stall', x, y, z, a, pick(TARP, r)); } else if (k === 3) add('picado', x, y, z, a, W); else if (k === 4) add('metro', x, y, z, a, W); else if (k === 5) add('bench', x, y, z, a, W); else if (k === 6) { wall(x, z, a, 2.2, .8); add('bouquin', x, y, z, a, W); } else if (k === 7) { wall(x, z, a, 2.8, 1.4); add('cafe', x, y, z, a, pick(LF.chairs || PAINT, r)); } else if (k === 8) { wall(x, z, a, 1.4, 1.4); add('morris', x, y, z, a, W); }
    }
    for (const k in stat) done(stat[k], n[k], true);
    glow.geometry.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); glow.geometry.setDrawRange(0, g.length / 3);
  });

  // ------------------------------------------------------------------ road graph
  const un = p => { const o = []; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; o.push(x / D.q, z / D.q); } return o; };
  const node = new Map(), E = [];
  for (const r of D.roads) {
    const p = un(r[7]), e = { c: r[0], hw: r[1] / 20, lanes: r[2], one: r[3], name: D.names[r[4]], p, L: 0, i: E.length }; e.ref = (LF.grand || /Reforma/).test(e.name); e.mad = /Madero/.test(e.name);
    for (let i = 0; i + 3 < p.length; i += 2) e.L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (e.L < 3) continue;
    e.a = p[0].toFixed(1) + ',' + p[1].toFixed(1); e.b = p[p.length - 2].toFixed(1) + ',' + p[p.length - 1].toFixed(1); e.i = E.length; if (r[8]) e.shut = 1; E.push(e);
    for (const k of [e.a, e.b]) { if (!node.has(k)) node.set(k, []); node.get(k).push(e); }
  }
  const cellE = new Map(), CK = 60, ck = (x, z) => Math.floor(x / CK) * 10007 + Math.floor(z / CK);
  for (const e of E) { const s = new Set(); for (let i = 0; i + 3 < e.p.length; i += 2) { const L = Math.hypot(e.p[i + 2] - e.p[i], e.p[i + 3] - e.p[i + 1]); for (let t = 0; t <= L; t += 20) s.add(ck(e.p[i] + (e.p[i + 2] - e.p[i]) * t / L, e.p[i + 1] + (e.p[i + 3] - e.p[i + 1]) * t / L)); } for (const k of s) { if (!cellE.has(k)) cellE.set(k, []); cellE.get(k).push(e); } }
  C.graph = { E, node };
  C.edgesNear = (x, z, r) => { const s = new Set(); for (let a = -r; a <= r; a += CK) for (let b = -r; b <= r; b += CK) for (const e of cellE.get(ck(x + a, z + b)) || []) s.add(e); return [...s]; };
  function at(e, s, d, off, o) { // position s metres along e, travelling d = 1 or -1, off metres to the right
    let u = d > 0 ? s : e.L - s; const p = e.p; let i = 0, L = 0; for (; i + 3 < p.length; i += 2) { L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (u <= L || i + 5 >= p.length) break; u -= L; }
    const dx = (p[i + 2] - p[i]) / (L || 1), dz = (p[i + 3] - p[i + 1]) / (L || 1); o.dx = dx * d; o.dz = dz * d; o.x = p[i] + dx * u - o.dz * off; o.z = p[i + 1] + dz * u + o.dx * off; return o;
  }

  // ------------------------------------------------------------------ traffic
  const NV = C.touch ? 90 : 190, cars = [], mv = { sedan: pool(G.sedan, NV), taxi: pool(G.taxi, NV), vocho: pool(G.vocho, 40), bus: pool(G.bus, 40), pesero: pool(G.pesero, 40) }, T = {};
  let near = [], nearP = [], nx = 1e9, nz = 0;
  const lanes = (e, d) => e.one ? Math.max(1, e.lanes) : Math.max(1, e.lanes >> 1);
  function lane(v) { const e = v.e, n = lanes(e, v.d); v.l = Math.min(v.l, n - 1); return e.one ? -e.hw + (v.l + .5) * (2 * e.hw / Math.max(1, e.lanes)) : (v.l + .5) * Math.min(3.2, e.hw / n); }
  function spawn(v, first) {
    for (let k = 0; k < 14; k++) {
      const e = near[R() * near.length | 0]; if (!e) return false; const d = e.one ? 1 : R() < .5 ? 1 : -1, s = R() * e.L; at(e, s, d, 0, T); const r = Math.hypot(T.x - S.cx, T.z - S.cz);
      if (r > 430 || !first && r < 170) continue; v.e = e; v.d = d; v.s = s; v.l = R() * lanes(e, d) | 0; v.on = true; v.off = lane(v); v.v = 5; v.y = undefined;
      const q = R(); v.k = LF.vehicle ? LF.vehicle(e, q) : e.ref ? (q < .13 ? 'bus' : q < .42 ? 'taxi' : 'sedan') : q < .24 ? 'taxi' : q < .29 ? 'vocho' : q < .35 && e.c < 4 ? 'pesero' : 'sedan'; if (v.k === 'bus') v.l = lanes(e, d) - 1; v.len = v.k === 'bus' ? 11 : v.k === 'pesero' ? 7 : 4.6; v.c = v.k === 'vocho' ? pick(VOCHO, R()) : pick(PAINT, R()); return true;
    } return false;
  }
  for (let i = 0; i < NV; i++) cars.push({ on: false, k: 'sedan', x: 0, z: 0, a: 0, off: 0 });
  C.cars = cars;
  function traffic(dt, t) {
    const ph = Math.floor(t / 11) % 2, yel = t / 11 % 1 > .82, n = { sedan: 0, taxi: 0, vocho: 0, bus: 0, pesero: 0 };
    for (const v of cars) {
      if (!v.on && !(near.length && spawn(v, v.first === undefined))) continue; v.first = 1;
      const e = v.e, rest = e.L - v.s; let lim = [16, 12, 10.5, 8.5, 6.5, 4][e.c] || 6; if (v.k === 'bus') lim *= .8;
      const deg = (node.get(v.d > 0 ? e.b : e.a) || []).filter(q => q.c < 5).length;
      if (deg > 2 && e.c < 5 && e.c > 0) { const ax = Math.abs(v.dx || 1) > Math.abs(v.dz || 0) ? 0 : 1; if ((ax !== ph || yel) && rest < 24 && rest > 6) lim = Math.min(lim, Math.max(0, (rest - 9.5) * .8)); else if (rest < 14) lim = Math.min(lim, 6); }
      for (const o of cars) { if (o === v || !o.on) continue; const px = o.x - v.x, pz = o.z - v.z; if (px * px + pz * pz > 500) continue; const f = px * v.dx + pz * v.dz, l = Math.abs(px * -v.dz + pz * v.dx), gap = f - (v.len + o.len) / 2; if (f > 0 && l < 1.9 && gap < 9) { if (o.dx * v.dx + o.dz * v.dz > -.3 || v.x > o.x) lim = Math.min(lim, Math.max(0, (gap - 1.6) * 1.1)); } }
      if (S.mode === 'walk') { const px = S.x - v.x, pz = S.z - v.z, f = px * v.dx + pz * v.dz, l = Math.abs(px * -v.dz + pz * v.dx); if (f > 0 && f < 13 && l < 1.9) { lim = Math.min(lim, Math.max(0, (f - v.len / 2 - 2.4))); if (f < 8 && !v.honk && C.honk) { C.honk(v.x, v.z); v.honk = 1; } } else v.honk = 0; }
      v.v += clamp(lim - v.v, -11 * dt, 3.6 * dt); v.stuck = v.v < .3 ? (v.stuck || 0) + dt : 0; if (v.stuck > 26) { v.on = false; continue; } v.s += v.v * dt;
      if (v.s >= e.L) { // turn into another street, mostly straight on
        let best = null, w = 0; const k = v.d > 0 ? e.b : e.a;
        for (const q of node.get(k) || []) { if (q.c > 5 || q === e) continue; const d = q.a === k ? 1 : -1; if (q.one && d < 0) continue; at(q, .1, d, 0, T); const dot = T.dx * v.dx + T.dz * v.dz; if (dot < -.75) continue; const g = Math.pow(1.15 + dot, 3) * (6 - q.c) * (v.k === 'bus' ? (q.ref ? 50 : .01) : 1) * R(); if (g > w) { w = g; best = [q, d]; } }
        if (!best) { v.on = false; continue; } v.s -= e.L; v.e = best[0]; v.d = best[1]; if (R() < .3) v.l = R() * 4 | 0;
      }
      v.off += clamp(lane(v) - v.off, -2.4 * dt, 2.4 * dt); at(v.e, clamp(v.s, 0, v.e.L), v.d, v.off, T); if (v.y === undefined) { v.x = T.x; v.z = T.z; v.dx = T.dx; v.dz = T.dz; v.y = 0; }
      const g = 1 - Math.exp(-dt * (v.v < 1 ? 3 : 7)); v.x += (T.x - v.x) * g; v.z += (T.z - v.z) * g; const a = Math.atan2(T.dx, T.dz), cur = Math.atan2(v.dx, v.dz); let da = a - cur; da -= Math.round(da / 6.28319) * 6.28319; const na = cur + da * Math.min(1, dt * 4.5); v.dx = Math.sin(na); v.dz = Math.cos(na);
      if (Math.hypot(v.x - S.cx, v.z - S.cz) > 500) { v.on = false; continue; }
      const p = mv[v.k], i = n[v.k]; if (i < p.instanceMatrix.count) { put(p, i, v.x, 0, v.z, na, v.c); n[v.k]++; }
    }
    for (const k in mv) done(mv[k], n[k], true);
  }

  // ------------------------------------------------------------------ people
  const NP = C.touch ? 110 : 260, folk = [], pm = [pool(G.person, NP, matW), pool(G.woman, NP, matW)];
  const ZONES = LF.zones || [[-84, -76, 88, 58], [-98, -122, 100, -92], [-918, -136, -846, -102], [-1370, -330, -990, -130], [-2350, -138, -2212, -20], [-3512, 1100, -3480, 1136], [-4920, 2012, -4840, 2074], [-1948, 9462, -1862, 9558], [-2098, 9470, -1984, 9584], [-1815, 8941, -1750, 8953], [-1978, 9545, -1950, 9590]];
  for (let i = 0; i < NP; i++) folk.push({ on: false, g: i & 1, c: pick(CLOTH, R()), v: 1 + R() * .7, sz: .92 + R() * .16 });
  function spawnP(p, first) {
    const zn = ZONES.find(z => S.cx > z[0] - 70 && S.cx < z[2] + 70 && S.cz > z[1] - 70 && S.cz < z[3] + 70);
    if (zn && R() < Math.min(.55, (zn[2] - zn[0]) * (zn[3] - zn[1]) / 7500)) { p.zone = zn; p.e = null; p.x = zn[0] + R() * (zn[2] - zn[0]); p.z = zn[1] + R() * (zn[3] - zn[1]); p.tx = zn[0] + R() * (zn[2] - zn[0]); p.tz = zn[1] + R() * (zn[3] - zn[1]); p.on = C.floorAt(p.x, p.z) < 50; return; }
    for (let k = 0; k < 12; k++) { const e = nearP[R() * nearP.length | 0]; if (!e) return; const s = R() * e.L, d = R() < .5 ? 1 : -1; at(e, s, d, 0, T); const r = Math.hypot(T.x - S.cx, T.z - S.cz); if (r > 150 || !first && r < 55) continue; p.e = e; p.zone = null; p.s = s; p.d = d; side(p); at(e, s, d, p.off, T); p.x = T.x; p.z = T.z; p.on = true; return; }
  }
  const side = p => { const e = p.e; p.off = e.c >= 5 ? (R() * 2 - 1) * e.hw * .8 : (R() < .5 ? -1 : 1) * (e.hw + .9 + R() * 1.1); };
  function people(dt) {
    const n = [0, 0];
    for (const p of folk) {
      if (!p.on) { spawnP(p, p.first === undefined); p.first = 1; if (!p.on) continue; }
      if (p.zone) { const dx = p.tx - p.x, dz = p.tz - p.z, L = Math.hypot(dx, dz); if (L < 1) { const z = p.zone; p.tx = z[0] + R() * (z[2] - z[0]); p.tz = z[1] + R() * (z[3] - z[1]); } else { const x = p.x + dx / L * p.v * dt, z = p.z + dz / L * p.v * dt, h = C.floorAt(x, z), h0 = C.floorAt(p.x, p.z); if (h > h0 + 1.2) { p.tx = p.x - dx + R() * 8; p.tz = p.z - dz + R() * 8; } else { p.x = x; p.z = z; } p.a = Math.atan2(dx, dz); } }
      else {
        p.s += p.v * dt; if (p.s >= p.e.L) { const k = p.d > 0 ? p.e.b : p.e.a, o = (node.get(k) || []).filter(e => e.c > 0 && e.c < 9 && e.c !== 7), e = o[R() * o.length | 0]; if (!e || e === p.e) { p.d *= -1; p.s = 0; p.off *= -1; } else { p.e = e; p.d = e.a === k ? 1 : -1; p.s = 0; const f = p.off; side(p); if (e.c < 5 && Math.sign(f) !== Math.sign(p.off)) p.off *= -1; } }
        at(p.e, p.s, p.d, p.off, T); const g = 1 - Math.exp(-dt * 2.2), dx = (T.x - p.x) * g, dz = (T.z - p.z) * g; p.x += dx; p.z += dz; p.a = Math.atan2(T.dx, T.dz);
      }
      if (Math.hypot(p.x - S.cx, p.z - S.cz) > 165) { p.on = false; continue; }
      if (S.frozen && Math.hypot(p.x - C.cam.position.x, p.z - C.cam.position.z) < 6) continue; /* nobody walks through a conversation */
      const h = C.floorAt(p.x, p.z); if (h > 3 && h < 40 || h > 60) { p.hid = (p.hid || 0) + dt; if (p.hid > 3) { p.on = false; p.hid = 0; } continue; }
      put(pm[p.g], n[p.g]++, p.x, h, p.z, p.a || 0, p.c, p.sz);
    }
    done(pm[0], n[0], true); done(pm[1], n[1], true);
  }

  // ------------------------------------------------------------------ characters and sound sources
  const fixed = LF.fixed || [['organ', -46, 40, 2.6], ['organ', -545, -54, .3], ['organ', -1128, -118, 0], ['globero', 34, 34, 2], ['globero', -1096, -216, 1], ['globero', -872, -118, 0], ['globero', -5080, 1880, 0], ['cart', -690, -104, 1.4], ['cart', -2230, -30, 2], ['cart', -3440, 1085, 1], ['cart', 118, 210, 0], ['organ', -1868, 9512, -1], ['organ', -1806, 8944, .6], ['globero', -1916, 9476, 1], ['globero', -2008, 9540, -1], ['cart', -1812, 9240, 0], ['cart', -2070, 9500, 1.5]];
  C.sounds = [];
  const special = {}; for (const [k, x, z, a] of fixed) { const p = special[k] || (special[k] = Object.assign(pool(G[k], 12), { list: [] })); p.list.push([x, z, a]); if (k === 'organ') C.sounds.push({ k: 'organ', name: LF.organ || 'Organillero', x, z, c: '#f7b733' }); if (k === 'cart' && !CC) C.sounds.push({ k: 'camote', name: 'Camotes', x, z, c: '#ff8a5c' }); }
  for (const k in special) { special[k].list.forEach(([x, z, a], i) => put(special[k], i, x, 0, z, a, W)); done(special[k], special[k].list.length, true); }
  const DC = [84, -108], dancers = pool(G.dancer, 12, matW); if (CC) C.sounds.push(...LF.sounds); else C.sounds.push({ k: 'drum', name: 'Concheros', x: DC[0], z: DC[1], c: '#e0257c' }, { k: 'bell', name: 'Campanas', x: -20, z: -140, y: 34, c: '#ffe08a' }, { k: 'bell', name: 'Campanas', x: -1942, z: 9560, y: 20, c: '#ffe08a' });
  if (!CC) { // the line outside the Casa Azul
    const q = [pool(G.person, 12), pool(G.woman, 12)], n = [0, 0]; for (let i = 0; i < 19; i++) { const g = i * 7 % 3 ? 1 : 0; if (n[g] < 12) put(q[g], n[g]++, -1771 + i * 1.15 - (i > 12 ? 1 : 0), 0, 8941.3 + (i * 5 % 3) * .22, Math.PI / 2 * -1 + (i * 3 % 5 - 2) * .22, pick(CLOTH, (i * 37 % 100) / 100), .94 + (i % 4) * .04); } done(q[0], n[0], true); done(q[1], n[1], true); }
  for (const [x, z] of [[-881, -118], [-1170, -200], [-3879, 1381], [-1290, -190], [-1060, -190], [-2030, 9523]]) if (!CC) C.sounds.push({ k: 'water', name: 'Fuente', x, z, c: '#6fd3e0' });
  function dance(t) { if (CC) return; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + t * .16, b = t * 5.2; put(dancers, i, DC[0] + Math.cos(a) * 6.5, Math.abs(Math.sin(b)) * .22, DC[1] + Math.sin(a) * 6.5, -a - Math.PI / 2 + Math.sin(t * 1.3 + i) * .7, TARP[i % 8]); } done(dancers, 12, true); }
  dancers.frustumCulled = false;

  // ------------------------------------------------------------------ pigeons
  const flocks = (LF.flocks || [[-30, -104], [52, 20], [-1170, -160], [-881, -126], [-2281, -30], [-1908, 9508], [-2046, 9508]]).map(([x, z]) => ({ x, z, up: 0, tx: x, tz: z })), NB = 34, birds = pool(G.pigeon, NB * flocks.length, C.propMaterial({ walk: { value: 1.6 } }), false), bd = Array.from({ length: NB * flocks.length }, () => ({ x: (R() - .5) * 11, z: (R() - .5) * 11, a: R() * 6, h: 0, p: R() * 6 }));
  flocks.forEach(f => C.sounds.push(f.s = { k: 'pigeon', name: LF.pigeons || 'Palomas', x: f.x, z: f.z, c: '#c9d3dd' }));
  function pigeons(dt, t) {
    let n = 0; flocks.forEach((f, k) => {
      const d = Math.hypot(f.x - S.x, f.z - S.z); if (S.mode !== 'orbit' && S.y < 6 && d < 6 && f.up <= 0) { f.up = 6 + R() * 3; f.a = R() * 6.28; f.ox = f.x; f.oz = f.z; f.tx = f.x + (R() - .5) * 34; f.tz = f.z + (R() - .5) * 24; if (C.flap) C.flap(f.x, f.z); }
      if (f.up > 0) { f.up -= dt; f.x += (f.tx - f.x) * dt * .5; f.z += (f.tz - f.z) * dt * .5; f.s.x = f.x; f.s.z = f.z; }
      for (let i = 0; i < NB; i++) { const b = bd[k * NB + i], hi = f.up > .8 ? 5 + Math.sin(b.p * 7) * 3 : 0; b.h += (hi - b.h) * Math.min(1, dt * 1.6); let x = f.x + b.x, z = f.z + b.z, a = b.a; if (b.h > .3) { const w = t * 1.7 + b.p, r = 5 + 3 * Math.sin(b.p); x += Math.cos(w) * r * Math.min(1, b.h / 3); z += Math.sin(w) * r * Math.min(1, b.h / 3); a = -w; } else if (Math.sin(t * .7 + b.p * 9) > .93) { b.a += dt * 2; b.x += Math.sin(b.a) * dt * .5; b.z += Math.cos(b.a) * dt * .5; b.x = clamp(b.x, -6, 6); b.z = clamp(b.z, -6, 6); } put(birds, n++, x, b.h, z, a, undefined, 1.25); }
    }); done(birds, n);
  }

  // ------------------------------------------------------------------ the monumental flag: 25 x 14.3 m of half-metre cubes
  const FW = 50, FH = 28, flag = pool(new THREE.BoxGeometry(.52, .52, .16), FW * FH, C.propMaterial()); { const g = flag.geometry, n = g.attributes.position.count, a = new Float32Array(n * 3), w = new Float32Array(n * 3).fill(1); for (let i = 0; i < n; i++) a[i * 3] = 1; g.setAttribute('aF', new THREE.BufferAttribute(a, 3)); g.setAttribute('color', new THREE.BufferAttribute(w, 3)); }
  { const EG = ['....bb......', '...bbbb.b...', '..gb.bbbb...', '...bbbbbbb..', '....bbbbbbb.', '..rrbbbbbb..', '...ttbbbt...', '..tt.tt.tt..', '..ttttttttt.', '.ll..tt..ll.', '..lll..lll..', '....llll....']; for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const x = i * 3 / FW | 0, ex = i - 19, ey = 19 - j, k = (EG[ey] || '')[ex] || '.'; flag.setColorAt(j * FW + i, col.set(k === 'b' ? 0x7a4e2a : k === 'g' ? 0xd9a02e : k === 'r' ? 0xb23a2e : k === 't' ? 0x3f8a4e : k === 'l' ? 0x5f9a4a : [0x0b6b45, 0xf4f1e8, 0xc2202c][x])); } }
  function wave(t) { if (CC) return;
    for (let i = 0; i < FW; i++) { const u = i / FW, amp = .25 + u * 2.6, y = -u * u * 2.4; for (let j = 0; j < FH; j++) { const ph = t * 2.6 - i * .2 + j * .05, z = Math.sin(ph) * amp + Math.sin(ph * .47 + 1) * u * 1.6, s = Math.cos(ph) * .3 * u; M.compose(P.set(.5 + i * .485, 37.2 + j * .5 + y + Math.sin(ph * .8) * u * .5, z), Q.setFromAxisAngle(UP, -s), Z.setScalar(1)); flag.setMatrixAt(j * FW + i, M); } } done(flag, FW * FH);
  }

  // ------------------------------------------------------------------ clouds, smoke over Popocatepetl, a plane on approach
  const cb = []; for (let k = 0; k < 26; k++) { const a = R() * 6.28, r = 1400 + R() * 6000, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 1050 + R() * 500, w = 90 + R() * 160; for (let i = 0; i < 13; i++) { const s = 34 + R() * 60; cb.push([x + (R() - .5) * w * 2.4, y + (R() - .4) * 34, z + (R() - .5) * w, s * 1.35, s * (.4 + R() * .45), s]); } }
  const clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .93 }), cb.length + 24); clouds.frustumCulled = false; scene.add(clouds);
  const cq = new THREE.Quaternion(), cs = new THREE.Vector3(); let ct = -9;
  function sky(t) {
    if (t - ct > .1) { ct = t; cb.forEach((b, i) => { let x = b[0] + t * 3; x = (x + 7600) % 15200 - 7600; clouds.setMatrixAt(i, M.compose(P.set(x, b[1], b[2]), cq, cs.set(b[3], b[4], b[5]))); }); if (!CC) for (let i = 0; i < 24; i++) { const u = (i / 24 + t * .004) % 1, s = 60 + u * 330; clouds.setMatrixAt(cb.length + i, M.compose(P.set(C.cam.position.x + 8730 + u * 2300, 1540 + u * 620 + Math.sin(i * 9) * 60, C.cam.position.z + 5170 + Math.sin(i * 5 + u * 4) * 130 * u), cq, cs.set(s, s * .62, s))); } clouds.instanceMatrix.needsUpdate = true; clouds.material.color.setRGB(1, 1, 1).lerp(U.uHor.value, .35).multiplyScalar(1 - U.uNight.value * .86); }
    const k = (t % 75) / 75; plane.visible = k < .8; plane.position.set(-5200 + k * 11800, 760 - k * 520, 900 - k * 900); plane.rotation.set(-.04, Math.PI / 2 + .08, 0, 'YXZ');
  }
  const plane = new THREE.Mesh(G.plane, C.propMaterial()); scene.add(plane);

  // ------------------------------------------------------------------ frame
  let tk = 0;
  C.frame.push((dt, t) => {
    const o = S.mode === 'orbit' && !S.swoop; const px = o ? S.o.x : C.cam.position.x, pz = o ? S.o.z : C.cam.position.z; S.cx = px; S.cz = pz;
    const low = C.cam.position.y < 620; const nh = U.uNight.value; glow.material.opacity = nh * .9; glow.visible = nh > .05;
    if (Math.hypot(px - nx, pz - nz) > 60) { nx = px; nz = pz; const a = C.edgesNear(px, pz, 420); near = a.filter(e => e.c < 6 && e.L > 8); near = near.concat(near.filter(e => e.c < 4), near.filter(e => e.ref), near.filter(e => e.ref)); nearP = C.edgesNear(px, pz, 150).filter(e => e.c > 1 && e.c !== 7 || e.ref); nearP = nearP.concat(...Array(5).fill(nearP.filter(e => e.mad || e.c === 6))); }
    if (low) { traffic(dt, t); people(dt); dance(t); pigeons(dt, t); wave(t); } else wave(t); sky(t);
  });
})();
