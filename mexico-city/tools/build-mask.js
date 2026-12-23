/* Works out which gaps in the map are real city blocks (so the generator may fill them with
   invented buildings) and which are medians, verges and yards. Appends the result to city-data.js.
   usage: node tools/build-mask.js [region id | --city paris] */
const fs = require('fs'), path = require('path');
const city = process.argv[2] === '--city' ? process.argv[3] : '', id = city ? '' : process.argv[2], base = path.join(__dirname, city ? `../${city}/data/${city}-data.js` : '../data/city-data.js'), file = id ? path.join(__dirname, `../data/${id}-data.js`) : base;
let src = fs.readFileSync(file, 'utf8').replace(/\nwindow\.CITY\.mask=.*\n/, '\n').replace(/\n\(window\.CITY\.masks.*\n/, '\n');
globalThis.window = {}; if (id) (0, eval)(fs.readFileSync(base, 'utf8')); (0, eval)(src);
globalThis.postMessage = () => {};
require('../src/voxel-kit.js')(); require(city ? `../${city}/landmarks.js` : '../src/landmarks.js')(); require('../src/worker.js')();
const I = globalThis.cityInternals; I.decode(window.CITY); const reg = id ? window.CITY.regions.find(g => g.id === id) : window.CITY.base;
let X0 = -6900, Z0 = -1700, W = 2080, H = 1220; const s = 4; // cells of 4 m
if (reg) { // bounding box of the turned rectangle
  const c = Math.cos(reg.rot * Math.PI / 180), q = Math.sin(reg.rot * Math.PI / 180), P = []; for (const e of reg.e) for (const n of reg.n) P.push([reg.wx + e * c - n * q, reg.wz - e * q - n * c]);
  X0 = Math.floor(Math.min(...P.map(p => p[0])) / 8) * 8; Z0 = Math.floor(Math.min(...P.map(p => p[1])) / 8) * 8; W = Math.ceil((Math.max(...P.map(p => p[0])) - X0) / 8) * 2; H = Math.ceil((Math.max(...P.map(p => p[1])) - Z0) / 8) * 2;
}
const free = new Uint8Array(W * H), solid = new Uint8Array(W * H), N = 260;
for (let bz = 0; bz < H; bz += N) for (let bx = 0; bx < W; bx += N) {
  I.raster(X0 + bx * s, Z0 + bz * s, s, N, true);
  const g = I.get();
  for (let j = 0; j < N && bz + j < H; j++) for (let i = 0; i < N && bx + i < W; i++) {
    const q = j * N + i, k = (bz + j) * W + bx + i, road = g.sd[q] <= 2.5 || g.pk[q];
    free[k] = !g.bid[q] && !g.gk[q] && !road ? 1 : 0; solid[k] = !g.gk[q] && !road ? 1 : 0;
  }
}
// distance from the edge of each block (buildings count as part of the block)
const d = new Uint8Array(W * H);
for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { const k = z * W + x; if (solid[k]) d[k] = Math.min(250, 1 + Math.min(d[k - 1], d[k - W], d[k - W - 1], d[k - W + 1])); }
for (let z = H - 2; z > 0; z--) for (let x = W - 2; x > 0; x--) { const k = z * W + x; if (solid[k]) d[k] = Math.min(d[k], 1 + Math.min(d[k + 1], d[k + W], d[k + W + 1], d[k + W - 1])); }
const comp = new Int32Array(W * H), depth = [0], st = [];
for (let k = 0; k < W * H; k++) if (solid[k] && !comp[k]) {
  const c = depth.length; let m = 0; st.push(k); comp[k] = c;
  while (st.length) { const q = st.pop(); if (d[q] > m) m = d[q]; for (const n of [q + 1, q - 1, q + W, q - W]) if (n >= 0 && n < W * H && solid[n] && !comp[n]) { comp[n] = c; st.push(n); } }
  depth.push(m);
}
// one bit per 8 m
const w = W / 2, h = H / 2, bits = Buffer.alloc(Math.ceil(w * h / 8)); let on = 0;
for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
  let n = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (z * 2 + b) * W + x * 2 + a; if (solid[k] && depth[comp[k]] >= 4) n++; }
  if (n) { bits[(z * w + x) >> 3] |= 1 << ((z * w + x) & 7); on++; }
}
const M = `{x0:${X0},z0:${Z0},s:8,w:${w},h:${h},bits:"${bits.toString('base64')}"}`;
src = src.trimEnd() + (id ? `\n(window.CITY.masks||(window.CITY.masks=[])).push(${M});\n` : `\nwindow.CITY.mask=${M};\n`);
fs.writeFileSync(file, src);
console.log('buildable cells', on, 'of', w * h, 'blocks', depth.length);
