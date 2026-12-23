/* Tools for hand-building voxel landmarks, shared by every city. Runs in the workers, and once on
   the page. A model is written in metres around its own centre, then carved into a voxel grid. */
function VoxelKit() {
  'use strict';
  const G = globalThis;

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

  function half(g) {
    const nx = (g.nx - 2 >> 1) + 2, nz = (g.nz - 2 >> 1) + 2, ny = (g.ny - 3 >> 1) + 4, V = new Uint16Array(nx * ny * nz), O = g.V;
    for (let y = 1; y < ny - 1; y++) for (let z = 1; z < nz - 1; z++) for (let x = 1; x < nx - 1; x++) {
      let n = 0, k = 0;
      for (let b = 1; b >= 0; b--) for (let a = 1; a >= 0; a--) for (let d = 0; d < 2; d++) { const Y = y * 2 - 1 + b; if (Y >= g.ny) continue; const c = O[(Y * g.nz + z * 2 - 1 + a) * g.nx + x * 2 - 1 + d]; if (c) { n++; if (!k) k = c; } }
      if (n > (g.thin ? 0 : 2)) V[(y * nz + z) * nx + x] = k;
    }
    return { V, nx, ny, nz, v: g.v * 2, thin: g.thin };
  }

  // builders: { id: (grid, colour, landmark) => ... }
  G.landmarkBuilder = builders => function (i) {
    const o = G.LANDMARKS[i], c = (h, t = 0) => G.col(h, t);
    let g = Grid(o); (builders[o.id] || builders[o.build])(g, c, o);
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

  // ground rectangles, turned by a radians round their centre
  G.setClear = list => {
    G.CLEAR = list;
    for (const c of G.CLEAR) if (c.a !== undefined) { const r = Math.abs(Math.cos(c.a)), q = Math.abs(Math.sin(c.a)), X = (c.w * r + c.d * q) / 2, Z = (c.w * q + c.d * r) / 2; Object.assign(c, { x0: c.cx - X, x1: c.cx + X, z0: c.cz - Z, z1: c.cz + Z }); }
  };
  G.inClear = (c, x, z, m = 0) => { if (x < c.x0 - m || x > c.x1 + m || z < c.z0 - m || z > c.z1 + m) return false; if (!c.a) return true; const dx = x - c.cx, dz = z - c.cz, r = Math.cos(c.a), q = Math.sin(c.a); return Math.abs(dx * r - dz * q) < c.w / 2 + m && Math.abs(dx * q + dz * r) < c.d / 2 + m; };
}
if (typeof module !== 'undefined') module.exports = VoxelKit;
