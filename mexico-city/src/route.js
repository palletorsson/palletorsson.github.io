/* How to get from one place to another: on foot over the real street graph, by Metro over the
   real network, whichever is quicker. Also draws the route and rides the camera along it. */
(function () {
  'use strict';
  const C = window.CDMX; if (!C.scene) return;
  const D = window.CITY, CC = window.CITYCONF || {}, LAT = D.lat0 || 19.43261, LON = D.lon0 || -99.13321, METRO = window.METRO, S = C.state, WALK = 76, RAD = Math.PI / 180; // metres a minute, crossings included
  const MX = 111320 * Math.cos(LAT * RAD), MY = D.lat0 ? 111200 : 110650;
  const REG = [{ id: 'centro', e0: 0, n0: 0, ...(D.base || { rot: D.rot, wx: 0, wz: 0, e: [-6570, 950], n: [-2150, 1465] }) }, ...(D.regions || [])].map(g => ({ ...g, c: Math.cos(g.rot * RAD), s: Math.sin(g.rot * RAD) }));
  const put = (g, e, n) => ({ x: g.wx + e * g.c - n * g.s, z: g.wz - e * g.s - n * g.c });
  C.toWorld = (lat, lon) => { const E = (lon - LON) * MX, N = (lat - LAT) * MY; for (const g of REG) { const e = E - g.e0, n = N - g.n0; if (e > g.e[0] && e < g.e[1] && n > g.n[0] && n < g.n[1]) return { ...put(g, e, n), g: g.id }; } return { ...put(REG[0], E, N), g: '' }; };
  C.northAt = (x, z) => { for (const g of REG) { const u = x - g.wx, w = z - g.wz, e = u * g.c - w * g.s, n = -u * g.s - w * g.c; if (e > g.e[0] && e < g.e[1] && n > g.n[0] && n < g.n[1]) return g.rot * RAD; } return D.rot * RAD; };

  // ------------------------------------------------------------------ Metro
  const ST = [], byName = {};
  for (const l of METRO) l.s.forEach(([n, la, lo], i) => { const q = { i: ST.length, n, l, k: i, ...C.toWorld(la, lo), adj: [] }; if (i) { const p = ST[ST.length - 1], dx = (lo - l.s[i - 1][2]) * MX, dz = (la - l.s[i - 1][1]) * MY, m = Math.hypot(dx, dz) / 1000 / (l.id === 'TL' ? 24 : 40) * 60 + .5; /* the light rail stops at street crossings */ p.adj.push([q.i, m]); q.adj.push([p.i, m]); } ST.push(q); (byName[n] ||= []).push(q); });
  for (const n in byName) for (const a of byName[n]) for (const b of byName[n]) if (a !== b) a.adj.push([b.i, 5.5]);

  for (const [a, b] of CC.sameStation || []) for (const p of byName[a] || []) for (const q of byName[b] || []) { p.adj.push([q.i, 6.5]); q.adj.push([p.i, 6.5]); }

  // ------------------------------------------------------------------ walking graph: streets cut wherever they meet
  let G = null;
  const pt = (e, s) => { let u = s; const p = e.p; for (let i = 0; i + 3 < p.length; i += 2) { const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (u <= L || i + 5 >= p.length) { const t = L ? Math.min(1, u / L) : 0; return [p[i] + (p[i + 2] - p[i]) * t, p[i + 1] + (p[i + 3] - p[i + 1]) * t]; } u -= L; } return [p[0], p[1]]; };
  function build(places) {
    const E = C.graph.E.filter(e => e.c > 0 && !e.shut), cuts = E.map(e => [0, e.L]), links = [], H = new Map(), K = 40, sg = [], key = (x, z) => Math.floor(x / K) * 100003 + Math.floor(z / K);
    E.forEach((e, ei) => { let u = 0; for (let i = 0; i + 3 < e.p.length; i += 2) { const [ax, az, bx, bz] = [e.p[i], e.p[i + 1], e.p[i + 2], e.p[i + 3]], L = Math.hypot(bx - ax, bz - az); if (!L) continue; const s = { e: ei, ax, az, dx: (bx - ax) / L, dz: (bz - az) / L, L, u }, done = new Set(); for (let t = 0; t <= L + 10; t += 10) { const k = key(ax + s.dx * Math.min(t, L), az + s.dz * Math.min(t, L)); if (!done.has(k)) { done.add(k); if (!H.has(k)) H.set(k, []); H.get(k).push(sg.length); } } sg.push(s); u += L; } });
    const near = (x, z, r, f) => { const seen = new Set(); for (let a = -r; a <= r; a += Math.min(K, r)) for (let b = -r; b <= r; b += Math.min(K, r)) for (const q of H.get(key(x + a, z + b)) || []) if (!seen.has(q)) { seen.add(q); const s = sg[q], t = Math.max(0, Math.min(s.L, (x - s.ax) * s.dx + (z - s.az) * s.dz)), d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t); if (d <= r) f(s, t, d); } };
    const link = (a, sa, b, sb, d) => { cuts[a].push(sa); cuts[b].push(sb); links.push([a, sa, b, sb, d]); };
    for (const list of H.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = sg[list[i]], b = sg[list[j]]; if (a.e === b.e) continue; const q = a.dx * b.dz - a.dz * b.dx; if (Math.abs(q) < 1e-4) continue; const x = b.ax - a.ax, z = b.az - a.az, t = (x * b.dz - z * b.dx) / q, w = (x * a.dz - z * a.dx) / q; if (t > 0 && t < a.L && w > 0 && w < b.L) link(a.e, a.u + t, b.e, b.u + w, 0); }
    E.forEach((e, ei) => { for (const s of [0, e.L]) { const [x, z] = pt(e, s); near(x, z, 11, (q, t, d) => { if (q.e !== ei) link(ei, s, q.e, q.u + t, d); }); } });
    const snap = (x, z) => { let b = null; for (const r of [30, 90, 220]) { near(x, z, r, (s, t, d) => { const w = d * (E[s.e].c > 6 ? 1.15 : 1); if (!b || w < b.d) b = { e: s.e, s: s.u + t, d: w }; }); if (b) break; } if (b) cuts[b.e].push(b.s); return b; };
    for (const p of places) p.snap = snap(p.w[0], p.w[1]); for (const q of ST) q.snap = q.g ? snap(q.x, q.z) : null;
    const id = new Map(), N = [], nid = (e, s) => id.get(e + ':' + Math.round(s * 5)), add = (a, b, w, e) => { N[a].adj.push([b, w, e]); N[b].adj.push([a, w, e]); };
    cuts.forEach((c, e) => { c.sort((a, b) => a - b); let last = null; for (const s of c) { const k = e + ':' + Math.round(s * 5); if (id.has(k)) continue; id.set(k, N.length); N.push({ e, s, adj: [] }); if (last !== null) add(last, N.length - 1, (s - N[last].s) * (E[e].c === 1 ? 1.15 : E[e].c === 6 || E[e].c === 8 ? .94 : 1), e); last = N.length - 1; } });
    for (const [a, sa, b, sb, d] of links) add(nid(a, sa), nid(b, sb), d, -1);
    for (const p of [...places, ...ST]) p.node = p.snap ? nid(p.snap.e, p.snap.s) : -1;
    G = { E, N };
  }
  // Dijkstra with a small binary heap. Distances must be doubles: rounded ones make zero-length junctions loop for ever.
  function flood(src, max) {
    const n = G.N.length, d = new Float64Array(n).fill(1e9), from = new Int32Array(n).fill(-1), h = [[0, src]]; d[src] = 0;
    while (h.length) {
      const [w, u] = h[0], l = h.pop(); if (h.length) { h[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= h[i][0]) break; [h[c], h[i]] = [h[i], h[c]]; i = c; } }
      if (w > d[u] || w > max) continue;
      for (const [v, c] of G.N[u].adj) { const q = w + c; if (q < d[v]) { d[v] = q; from[v] = u; h.push([q, v]); let i = h.length - 1; while (i && h[(i - 1) >> 1][0] > h[i][0]) { const p = (i - 1) >> 1;[h[p], h[i]] = [h[i], h[p]]; i = p; } } }
    } return { d, from };
  }
  function trail(f, to) { // points and street names from the flood's source to node `to`
    const ids = []; for (let u = to; u >= 0; u = f.from[u]) ids.push(u); ids.reverse(); const P = [], names = {};
    const push = (x, z) => { const l = P[P.length - 1]; if (!l || Math.hypot(l[0] - x, l[1] - z) > .4) P.push([x, z]); };
    ids.forEach((u, i) => { const a = G.N[u]; if (i) { const b = G.N[ids[i - 1]]; if (a.e === b.e) { const e = G.E[a.e], lo = Math.min(a.s, b.s), hi = Math.max(a.s, b.s), mid = []; let s = 0; for (let k = 0; k + 3 < e.p.length; k += 2) { if (s > lo && s < hi) mid.push([e.p[k], e.p[k + 1]]); s += Math.hypot(e.p[k + 2] - e.p[k], e.p[k + 3] - e.p[k + 1]); } if (a.s < b.s) mid.reverse(); mid.forEach(q => push(...q)); if (e.name) { const nm = e.name.replace(CC.metroWord ? /^$/ : /^(Calle|Avenida) (?=\S)/, ''); names[nm] = (names[nm] || 0) + hi - lo; } } } push(...pt(G.E[a.e], a.s)); });
    let m = 0; for (let i = 1; i < P.length; i++) m += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    return { P, m, via: Object.entries(names).filter(e => e[1] > 60).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]) };
  }
  const walk = (f, node, to, back) => { const t = trail(f, node); if (back) t.P.reverse(); return { k: 'walk', to, min: Math.max(1, Math.round(t.m / WALK)), m: t.m, P: t.P, via: t.via }; };

  C.findRoute = function (places, a, b) {
    if (!G) build(places); if (a === b || a.node < 0 || b.node < 0) return null;
    const A = flood(a.node, 3600), B = flood(b.node, 3600), opt = [];
    if (A.d[b.node] < 3600) opt.push({ t: A.d[b.node] / WALK });
    const n = ST.length, cost = new Float64Array(n).fill(1e9), from = new Int32Array(n).fill(-1), seen = new Uint8Array(n);
    for (const q of ST) if (q.node >= 0 && A.d[q.node] < 3600) cost[q.i] = A.d[q.node] / WALK + 4.5; // stairs, and a wait for the train
    for (;;) { let u = -1; for (let i = 0; i < n; i++) if (!seen[i] && cost[i] < 1e8 && (u < 0 || cost[i] < cost[u])) u = i; if (u < 0) break; seen[u] = 1; for (const [v, w] of ST[u].adj) if (cost[u] + w < cost[v]) { cost[v] = cost[u] + w; from[v] = u; } }
    let end = null, best = 1e9; for (const q of ST) if (q.node >= 0 && from[q.i] >= 0 && B.d[q.node] < 3600) { const t = cost[q.i] + 1.5 + B.d[q.node] / WALK; if (t < best) { best = t; end = q; } }
    if (end) opt.push({ t: best, end }); if (!opt.length) return null; opt.sort((x, y) => x.t - y.t); const o = opt[0];
    if (!o.end) return { min: o.t, legs: [walk(A, b.node, b.n)] };
    const ch = []; for (let u = end.i; u >= 0; u = from[u]) ch.push(ST[u]); ch.reverse(); while (ch.length > 1 && ch[0].n === ch[1].n) ch.shift(); while (ch.length > 1 && ch[ch.length - 1].n === ch[ch.length - 2].n) ch.pop();
    const legs = [walk(A, ch[0].node, (ch[0].l.id === 'TL' ? 'light rail' : CC.metroWord || 'Metro') + ' ' + ch[0].n)]; let i = 0;
    while (i < ch.length - 1) { let j = i; while (j + 1 < ch.length && ch[j + 1].l === ch[i].l) j++; if (j > i) { const l = ch[i].l, up = ch[i + 1].k > ch[i].k; let m = 0; for (let k = i; k < j; k++) m += ch[k].adj.find(q => q[0] === ch[k + 1].i)[1]; legs.push({ k: 'metro', line: l.id, c: l.c, from: ch[i].n, to: ch[j].n, stops: j - i, toward: (up ? l.s[l.s.length - 1] : l.s[0])[0], min: Math.round(m), change: i > 0, P: ch.slice(i, j + 1).map(q => [q.x, q.z]), names: ch.slice(i, j + 1).map(q => q.n) }); } i = j + 1; }
    legs.push(walk(B, ch[ch.length - 1].node, b.n, true)); return { min: o.t, legs };
  };

  // ------------------------------------------------------------------ the route in the city
  const box = new THREE.BoxGeometry(1, 1, 1), grp = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); C.scene.add(grp);
  let trailMesh = null, cur = null;
  const inst = (n, hex) => { const m = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: hex, toneMapped: false }), n); m.frustumCulled = false; grp.add(m); return m; };
  const along = (P, step, f) => { let s = 0, next = 0; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], L = Math.hypot(dx, dz); while (next <= s + L) { const t = L ? (next - s) / L : 0; f(P[i - 1][0] + dx * t, P[i - 1][1] + dz * t, Math.atan2(dx, dz)); next += step; } s += L; } };
  C.clearRoute = () => { cur = null; trailMesh = null; for (const m of [...grp.children]) { grp.remove(m); m.material.dispose(); m.dispose && m.dispose(); } stopRide(); };
  C.showRoute = function (r) {
    C.clearRoute(); cur = r; const pts = [];
    for (const l of r.legs) if (l.k === 'walk') along(l.P, 2.7, (x, z, a) => pts.push([x, z, a]));
    trailMesh = inst(pts.length, 0xff2d8f); trailMesh.pts = pts; pts.forEach((p, i) => trailMesh.setMatrixAt(i, M.compose(V.set(p[0], .16, p[1]), Q.setFromAxisAngle(UP, p[2]), Z.set(1.1, .24, 1.7))));
    for (const l of r.legs) if (l.k === 'metro') { const q = []; along(l.P, 46, (x, z, a) => q.push([x, z, a])); const m = inst(q.length + l.P.length, l.c); q.forEach((p, i) => m.setMatrixAt(i, M.compose(V.set(p[0], 74, p[1]), Q.setFromAxisAngle(UP, p[2]), Z.set(7, 5, 34)))); l.P.forEach((p, i) => m.setMatrixAt(q.length + i, M.compose(V.set(p[0], 40, p[1]), Q.identity(), Z.set(5, 80, 5)))); }
    const e = r.legs[r.legs.length - 1].P, d = e[e.length - 1], b = inst(1, 0xffd23f); b.setMatrixAt(0, M.compose(V.set(d[0], 34, d[1]), Q.identity(), Z.set(1.4, 68, 1.4)));
  };

  // ------------------------------------------------------------------ ride along
  let ride = null; S.rp = new THREE.Vector3(); S.rq = new THREE.Quaternion(); const look = new THREE.Vector3(), LM = new THREE.Matrix4(), tgt = new THREE.Vector3();
  const spot = (s, o) => { const R = ride.path; s = Math.max(0, Math.min(ride.L, s)); let i = 1; while (i < R.length - 1 && R[i].s < s) i++; const a = R[i - 1], b = R[i], t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0; o.x = a.x + (b.x - a.x) * t; o.z = a.z + (b.z - a.z) * t; o.leg = t > .5 ? b.leg : a.leg; o.k = cur.legs[o.leg].k; return o; };
  function aim(dt) { // where the camera wants to be, eased
    const p = spot(ride.s - (ride.k === 'metro' ? 60 : 12), {}), q = spot(ride.s + (ride.k === 'metro' ? 520 : 34), {}), high = p.z < 3000 ? 54 : 25, h = ride.k === 'metro' ? 185 : high; ride.k = spot(ride.s, {}).k;
    const g = dt === null ? 1 : 1 - Math.exp(-dt * 1.7); tgt.set(p.x, h, p.z); S.rp.lerp(tgt, g); tgt.set(q.x, ride.k === 'metro' ? 60 : 1, q.z); look.lerp(tgt, g); LM.lookAt(S.rp, look, UP); S.rq.setFromRotationMatrix(LM); return spot(ride.s, {}).leg;
  }
  C.ride = function (onLeg, onEnd) {
    if (!cur) return; const path = []; let s = 0; cur.legs.forEach((l, leg) => l.P.forEach(([x, z]) => { const p = path[path.length - 1]; if (p) s += Math.hypot(x - p.x, z - p.z); path.push({ x, z, s, leg }); }));
    const len = cur.legs.map((_, i) => { const q = path.filter(p => p.leg === i); return Math.max(1, q[q.length - 1].s - q[0].s); });
    ride = { path, L: s, s: 0, k: cur.legs[0].k, v: cur.legs.map((l, i) => len[i] / (l.k === 'metro' ? Math.max(5, Math.min(13, len[i] / 700)) : Math.max(4, Math.min(20, len[i] / 38)))), leg: -1, onLeg, onEnd, hold: 0 };
    aim(null); if (C.still) { ride.hold = 1; } C.go('ride', null, 2.4);
  };
  function stopRide() { ride = null; C.prefetch = null; } C.stopRide = stopRide; C.riding = () => !!ride;
  let tk = 0;
  C.frame.push(dt => {
    if (trailMesh && (tk += dt) > .5) { tk = 0; let ch = 0; const c = C.cam.position; trailMesh.pts.forEach((p, i) => { if (Math.abs(p[0] - c.x) > 130 || Math.abs(p[1] - c.z) > 130) return; let h = C.floorAt(p[0], p[1]); if (h > 60 || h > 3 && (Math.abs(p[0] + 4879) > 260 || Math.abs(p[1] - 2043) > 260)) h = 0; if (p[3] !== h) { p[3] = h; ch = 1; trailMesh.setMatrixAt(i, M.compose(V.set(p[0], h + .16, p[1]), Q.setFromAxisAngle(UP, p[2]), Z.set(1.1, .24, 1.7))); } }); if (ch) trailMesh.instanceMatrix.needsUpdate = true; }
    if (!ride || S.mode !== 'ride' || S.swoop) return;
    if (ride.hold) { // reduced motion: show each stage as a still picture
      if ((ride.t = (ride.t || 0) + dt) > 3.5 || ride.leg < 0) { ride.t = 0; const i = ride.leg + 1; if (i >= cur.legs.length) { const f = ride.onEnd; stopRide(); f(); return; } ride.leg = i; ride.s = ride.path.find(p => p.leg === i).s + 5; ride.k = cur.legs[i].k; aim(null); ride.onLeg(i); } return;
    }
    const leg = aim(dt); if (leg !== ride.leg) { ride.leg = leg; ride.onLeg(leg); } ride.s += ride.v[leg] * dt; const a = spot(ride.s + (ride.k === 'metro' ? 1500 : 260), {}); C.prefetch = tgt.clone().set(a.x, 30, a.z);
    if (ride.s >= ride.L + 6) { const f = ride.onEnd; stopRide(); f(); }
  });
})();
