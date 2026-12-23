/* All sound is synthesised here: bells, the organ grinder's waltz, the sweet-potato cart's
   steam whistle, drums, pigeons, fountains, traffic, footsteps. Plus the sound map. */
(function () {
  'use strict';
  const C = window.CDMX; if (!C.scene) return;
  const S = C.state, R = Math.random; let A = null, out, noise, on = false, traf, wind, src = [];
  const buf = (d, f) => { const b = A.createBuffer(1, A.sampleRate * d, A.sampleRate), a = b.getChannelData(0); f(a, A.sampleRate); return b; };
  function init() {
    A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = 0; const c = A.createDynamicsCompressor(); out.connect(c); c.connect(A.destination);
    noise = buf(4, a => { let b = 0; for (let i = 0; i < a.length; i++) { b = b * .985 + (R() * 2 - 1) * .12; a[i] = b; } });
    const loop = (b, f, q, type) => { const s = A.createBufferSource(), g = A.createGain(), l = A.createBiquadFilter(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l); l.connect(g); s.start(); return g; };
    traf = loop(noise, 260, .3, 'lowpass'); traf.connect(out); wind = loop(noise, 520, .8, 'bandpass'); wind.connect(out);
    for (const s of C.sounds) { const p = A.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = s.k === 'bell' ? 42 : s.k === 'water' ? 5 : 9; p.rolloffFactor = 1.5; p.connect(out); const g = A.createGain(); g.connect(p); src.push({ s, p, g, next: 0, i: 0 }); if (s.k === 'water') { const w = loop(noise, 1900, .5, 'highpass'); w.gain.value = 1.4; w.connect(g); } }
  }
  const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(dst, t, f, d, v, type = 'sine', a = .006) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; env(g, t, a, d, v); o.connect(g); g.connect(dst); o.start(t); o.stop(t + a + d + .05); return o; }
  function hiss(dst, t, f, q, d, v, type = 'bandpass') { const s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; env(g, t, .004, d, v); s.connect(l); l.connect(g); g.connect(dst); s.start(t, R() * 3); s.stop(t + d + .1); }
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  // an original little waltz for the barrel organ: [note, beats]
  const TUNE = [[67, 1], [72, 1], [76, 1], [79, 2], [76, 1], [77, 1], [76, 1], [74, 1], [72, 3], [69, 1], [72, 1], [77, 1], [81, 2], [77, 1], [79, 1], [77, 1], [76, 1], [74, 3], [67, 1], [71, 1], [74, 1], [79, 2], [74, 1], [77, 1], [76, 1], [74, 1], [76, 3], [72, 1], [74, 1], [76, 1], [77, 1], [74, 1], [71, 1], [72, 3], [72, 2], [0, 1]], BASS = [48, 48, 53, 53, 53, 55, 55, 55, 48, 55, 48, 48];
  const PLAY = {
    organ(x, t) { let b = 0; const B = .36; for (const [n, d] of TUNE) { if (n) { const w = .012 * Math.sin(b); tone(x.g, t + b * B + w, midi(n), d * B * .95, .11, 'square', .02); tone(x.g, t + b * B, midi(n + 12) * 1.004, d * B * .9, .05, 'triangle', .02); } b += d; } for (let k = 0; k * 3 < b; k++) { const r = BASS[k % BASS.length]; tone(x.g, t + k * 3 * B, midi(r), .3, .13, 'triangle', .02); for (const q of [1, 2]) for (const n of [12, 16, 19]) tone(x.g, t + (k * 3 + q) * B, midi(r + n), .16, .028, 'square', .01); } return b * B + 1.5; },
    camote(x, t) { const o = A.createOscillator(), g = A.createGain(), v = A.createOscillator(), vg = A.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(1650, t); o.frequency.linearRampToValueAtTime(1960, t + .5); o.frequency.setValueAtTime(1960, t + 1.9); o.frequency.exponentialRampToValueAtTime(620, t + 4.2); v.frequency.value = 7; vg.gain.value = 16; v.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.34, t + .35); g.gain.setValueAtTime(.34, t + 2.2); g.gain.exponentialRampToValueAtTime(.0001, t + 4.3); o.connect(g); g.connect(x.g); o.start(t); v.start(t); o.stop(t + 4.4); v.stop(t + 4.4); hiss(x.g, t, 3000, .6, 3.6, .3); return 24 + R() * 16; },
    drum(x, t) { const B = .235; for (let k = 0; k < 16; k++) { const s = 'X.xX.xx.X.xX.xXx'[k]; if (s !== '.') { const f = s === 'X' ? 74 : 128, o = tone(x.g, t + k * B, f * 1.7, s === 'X' ? .42 : .2, s === 'X' ? .85 : .4, 'sine', .002); o.frequency.exponentialRampToValueAtTime(f, t + k * B + .06); hiss(x.g, t + k * B, 900, .8, .04, .3); } if (k % 2 === 0) hiss(x.g, t + k * B, 6200, 1.4, .09, .55); } return 16 * B; },
    bell(x, t) { const n = 5 + R() * 5 | 0; for (let k = 0; k < n; k++) { const f = [146, 196, 220][k % 3], u = t + k * 1.35 + R() * .1; for (const [m, v, d] of [[.5, .3, 6], [1, .5, 4.5], [1.19, .3, 3.4], [1.5, .2, 2.6], [2, .32, 2.2], [2.74, .16, 1.4], [3.76, .1, .9]]) tone(x.g, u, f * m, d, v * .42); hiss(x.g, u, 2400, 1, .05, .5); } return 38 + R() * 25; },
    pigeon(x, t) { for (let k = 0; k < 3; k++) { const u = t + k * .42 + R() * .1, o = tone(x.g, u, 380, .28, .12, 'sine', .05); o.frequency.linearRampToValueAtTime(455, u + .12); o.frequency.linearRampToValueAtTime(360, u + .3); } return 2 + R() * 5; }
  };
  C.toggleSound = function (v) { try { if (!A) init(); if (A.state === 'suspended') A.resume(); } catch (e) { return false; } on = v === undefined ? !on : v; out.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .15); return on; };
  const at = (x, z) => { const p = A.createPanner(); p.panningModel = 'equalpower'; p.refDistance = 7; p.positionX.value = x; p.positionY.value = 1; p.positionZ.value = z; p.connect(out); return p; };
  C.honk = (x, z) => { if (!on) return; const p = at(x, z), t = A.currentTime; for (const f of [415, 523]) { tone(p, t, f, .13, .22, 'square', .01); tone(p, t + .2, f, .3, .22, 'square', .01); } };
  C.flap = (x, z) => { if (!on) return; const p = at(x, z), t = A.currentTime; for (let k = 0; k < 26; k++) hiss(p, t + k * .055 + R() * .03, 1100 + R() * 700, 1.2, .05, .55 * (1 - k / 30)); };
  C.onStep = [(s, run) => { if (!on) return; const t = A.currentTime, v = run ? .34 : .2; if (s === 2) { hiss(out, t, 900, .5, .1, v); hiss(out, t + .03, 2600, .6, .07, v * .5); } else if (s === 1) hiss(out, t, 420, .7, .07, v * 1.7); else { hiss(out, t, 1500, 1.1, .045, v * 1.4); tone(out, t, 145, .05, v * .32); } }];

  // ------------------------------------------------------------------ the sound map
  const cv = C.$('radar'), g = cv.getContext('2d'), lab = C.$('step'), RR = 110; let tk = 0, edges = [], ex = 1e9, ez = 0;
  const dir = new THREE.Vector3();
  function draw(t) {
    if (S.mode === 'ride') C.cam.getWorldDirection(dir);
    const w = cv.width, k = w / 2 / RR, yaw = S.mode === 'orbit' ? -S.o.yaw : S.mode === 'ride' ? Math.atan2(dir.x, -dir.z) : S.yaw, cx = S.cx || 0, cz = S.cz || 0, c = Math.cos(yaw), s = Math.sin(yaw);
    if (Math.hypot(cx - ex, cz - ez) > 30) { ex = cx; ez = cz; edges = C.edgesNear(cx, cz, 150); }
    const X = (x, z) => w / 2 + ((x - cx) * c + (z - cz) * s) * k, Y = (x, z) => w / 2 + (-(x - cx) * s + (z - cz) * c) * k;
    g.clearRect(0, 0, w, w); g.save(); g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, 7); g.clip(); g.fillStyle = '#1b1420'; g.fillRect(0, 0, w, w); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const e of edges) { g.strokeStyle = e.ref ? '#8a5a72' : e.c < 4 ? '#6a4f61' : e.c < 7 ? '#4c3b49' : '#382c37'; g.lineWidth = Math.max(1.5, e.hw * 2 * k); g.beginPath(); for (let i = 0; i < e.p.length; i += 2) g.lineTo(X(e.p[i], e.p[i + 1]), Y(e.p[i], e.p[i + 1])); g.stroke(); }
    g.fillStyle = '#f7b9d4'; for (const v of C.cars) if (v.on) g.fillRect(X(v.x, v.z) - 1.5, Y(v.x, v.z) - 1.5, 3, 3);
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * .42); gr.addColorStop(0, 'rgba(255,255,255,.34)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, w / 2); g.arc(w / 2, w / 2, w * .42, -Math.PI / 2 - .5, -Math.PI / 2 + .5); g.fill(); g.restore();
    g.font = `500 ${Math.round(w * .062)}px Rubik, sans-serif`; g.textBaseline = 'middle';
    const seen = {}; for (const q of C.sounds.map(q => [Math.hypot(q.x - cx, q.z - cz), q]).sort((a, b) => a[0] - b[0])) {
      const [d, o] = q; if (d > RR * (o.k === 'bell' ? 5 : 2.2)) continue; let x = X(o.x, o.z), y = Y(o.x, o.z); const r = Math.hypot(x - w / 2, y - w / 2), m = w / 2 - 12;
      if (r > m) { const a = Math.atan2(y - w / 2, x - w / 2); g.strokeStyle = o.c; g.lineWidth = 5; g.globalAlpha = .75; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 6, a - .16, a + .16); g.stroke(); g.globalAlpha = 1; continue; }
      const p = (t * .8 + Math.abs(o.x) * .13) % 1; g.strokeStyle = o.c; g.lineWidth = 2; g.globalAlpha = 1 - p; g.beginPath(); g.arc(x, y, 4 + p * 15, 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = o.c; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill();
      if (!seen[o.k]) { seen[o.k] = 1; const tw = g.measureText(o.name).width, lx = x + 10 + tw > w - 8 ? x - 10 - tw : x + 10; g.lineWidth = 4; g.strokeStyle = 'rgba(20,12,22,.8)'; g.strokeText(o.name, lx, y); g.fillText(o.name, lx, y); }
    }
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w / 2, w / 2 - 9); g.lineTo(w / 2 + 6, w / 2 + 7); g.lineTo(w / 2, w / 2 + 3); g.lineTo(w / 2 - 6, w / 2 + 7); g.fill();
    // true north is a few degrees off the voxel grid, and differs by neighbourhood
    const n = -yaw - (C.northAt ? C.northAt(cx, cz) : .1396), nx = w / 2 + Math.sin(n) * (w / 2 - 15), ny = w / 2 - Math.cos(n) * (w / 2 - 15); g.fillStyle = '#ff5fa2'; g.beginPath(); g.arc(nx, ny, 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${Math.round(w * .055)}px Rubik, sans-serif`; g.fillText('N', nx, ny + 1); g.textAlign = 'start';
    lab.textContent = S.mode === 'walk' ? ['Steps: stone', 'Steps: asphalt', 'Steps: grass', 'Steps: water'][C.surfAt(S.x, S.z)] : S.mode === 'fly' ? 'In the air: ' + Math.round(S.y) + ' m' : S.mode === 'ride' ? 'On the way' : 'Over the city';
  }
  C.frame.push((dt, t) => {
    tk += dt; if (tk > .066) { tk = 0; draw(t); }
    if (!on) return; const L = A.listener, p = C.cam.position, T = A.currentTime, d = new THREE.Vector3(); C.cam.getWorldDirection(d);
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = d.x; L.forwardY.value = d.y; L.forwardZ.value = d.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(d.x, d.y, d.z, 0, 1, 0); }
    let n = 0; for (const v of C.cars) if (v.on) n += 1 / (1 + ((v.x - p.x) ** 2 + (v.z - p.z) ** 2) / 260); const alt = Math.min(1, p.y / 500);
    traf.gain.setTargetAtTime((.16 + Math.min(1.1, n * .5)) * (1 - alt * .8), T, .3); wind.gain.setTargetAtTime(.03 + alt * .5, T, .5);
    for (const x of src) { const s = x.s; x.p.positionX.value = s.x; x.p.positionY.value = s.y || 1.5; x.p.positionZ.value = s.z; const r = Math.hypot(s.x - p.x, s.z - p.z); if (PLAY[s.k] && T > x.next - .15 && r < (s.k === 'bell' ? 900 : 190)) { const u = Math.max(T + .05, x.next || T + R() * 3); x.next = u + PLAY[s.k](x, u); } }
  });
})();
