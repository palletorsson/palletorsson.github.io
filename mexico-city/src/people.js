/* People you can talk to. They come from one of two places: talk.js, when the page has its own
   prepared dialogues, or another page that embeds the city with ?embed=1 and supplies them.
   In that case the two pages talk with postMessage, on the same origin only:

   from the host:  { source: 'city-host', type: 'people', people: [{ id, name, role, place, look, x, z, facing }], open: [ids] }
                   { type: 'go', id }            walk up to someone
                   { type: 'talking', id|null }  a conversation is open, or closed
   to the host:    { source: 'voxel-city', type: 'ready' | 'talk' | 'place', ... } */
(function () {
  'use strict';
  const C = window.CDMX, embed = /[?&]embed=1\b/.test(location.search) && parent !== window; if (!C.scene || !embed && !window.CITYTALK) return;
  const S = C.state, body = document.body, send = (type, d) => embed ? parent.postMessage({ source: 'voxel-city', type, ...d }, location.origin) : C.onPeople && C.onPeople(type, d || {}); if (embed) body.classList.add('embed');
  const SK = 0xb98260, HR = 0x221a17;
  const person = (o) => [[-.13, 0, 0, .21, .82, .23, o.legs], [.13, 0, 0, .21, .82, .23, o.legs], [0, .8, 0, .54, .64, .32, o.top], [-.34, .86, .02, .15, .56, .21, o.top], [.34, .86, .02, .15, .56, .21, o.top], [-.34, .78, .02, .14, .12, .18, SK], [.34, .78, .02, .14, .12, .18, SK],
    [0, 1.46, 0, .32, .32, .32, SK], [-.07, 1.61, .165, .05, .05, .02, 0x1a1412], [.07, 1.61, .165, .05, .05, .02, 0x1a1412], [0, 1.52, .165, .1, .025, .02, 0x8a4a3c], [0, 1.72, -.02, .36, .13, .36, o.hair], [0, 1.5, -.17, .34, .26, .07, o.hair]];
  const LOOK = {
    vendor: [...person({ legs: 0x3a2b3c, top: 0xd6457f, hair: HR }), [0, .5, .17, .46, .82, .04, 0xf6f1e6], [0, 1.1, -.22, .1, .5, .08, HR], [1.15, 0, .1, 1.3, .85, .8, 0x2f6fb0], [1.15, .85, .1, 1.45, .07, .95, 0xf0ebe0], ...[-.4, 0, .4].map((x, i) => [1.15 + x, .92, .15, .3, .06, .3, 0xe9e4d8]), ...[-.4, 0, .4].map((x, i) => [1.15 + x, .98, .15, .24, .07, .24, [0xd9a23c, 0xc4472e, 0x6fa03c][i]]), [.55, 0, -.3, .07, 2.5, .07, 0x8d9296], [1.75, 0, -.3, .07, 2.5, .07, 0x8d9296], [1.15, 2.45, .1, 1.8, .1, 1.5, 0xe0257c], [1.15, 2.3, .82, 1.8, .2, .06, 0xf2b71f]],
    abuela: [[0, .4, -.1, 1.9, .1, .55, 0x2f5a43], [0, .55, -.36, 1.9, .5, .08, 0x2f5a43], [-.8, 0, -.1, .1, .42, .45, 0x1d2321], [.8, 0, -.1, .1, .42, .45, 0x1d2321], [0, .5, .1, .54, .24, .62, 0x5c4a6e], [0, .05, .36, .46, .5, .2, 0x5c4a6e], [0, 0, .42, .42, .1, .3, 0x2a2226], [0, .7, -.05, .52, .56, .32, 0x7a5f8c], [0, .98, -.03, .72, .3, .42, 0xb23a62], [-.24, .72, .2, .16, .16, .32, 0xb23a62], [.24, .72, .2, .16, .16, .32, 0xb23a62], [0, 1.27, -.03, .31, .31, .31, 0xb07a5c], [-.07, 1.41, .13, .05, .05, .02, 0x1a1412], [.07, 1.41, .13, .05, .05, .02, 0x1a1412], [0, 1.33, .13, .12, .025, .02, 0x8a4a3c], [0, 1.53, -.05, .35, .12, .35, 0xd9d6d0], [0, 1.4, -.24, .22, .22, .14, 0xd9d6d0], [.62, .5, .05, .34, .26, .3, 0xc98a3c]],
    clerk: [...person({ legs: 0x2b3038, top: 0xe8641b, hair: HR }), [0, 1.66, -.24, .18, .18, .14, HR], [0, 1.1, .165, .3, .2, .02, 0xf6f1e6], [0, 0, .7, 1.5, 1, .3, 0x8d979c], [0, 1, .7, 1.6, .07, .42, 0xd7dadb]],
    guard: [...person({ legs: 0x1c2432, top: 0x24324a, hair: HR }), [0, 1.76, 0, .4, .12, .4, 0x182030], [0, 1.74, .22, .34, .04, .12, 0x101520], [-.14, 1.26, .165, .09, .1, .02, 0xe5b93c], [0, .8, 0, .56, .07, .34, 0x111]],
    student: [...person({ legs: 0x35507a, top: 0x3f8f5a, hair: 0x3a2417 }), [0, .88, -.27, .42, .52, .22, 0xe8a51e], [0, 1.78, 0, .42, .05, .1, 0x22252a], [-.2, 1.56, 0, .07, .16, .16, 0x22252a], [.2, 1.56, 0, .07, .16, .16, 0x22252a], [.36, .72, .16, .1, .2, .04, 0x14161a]],
    bolero: [...person({ legs: 0x3b4252, top: 0x2f6fb0, hair: 0xbdb8b0 }), [0, 1.8, 0, .62, .05, .62, 0xdcc58e], [0, 1.85, 0, .34, .15, .34, 0xdcc58e], [0, 1.47, .17, .2, .05, .03, 0xbdb8b0], [.85, 0, .2, .55, .42, .4, 0x6f3b22], [.85, .42, .2, .3, .1, .16, 0x3f2214], [1.5, 0, 0, .8, .7, .7, 0x8a2f2a], [1.5, .7, -.3, .8, .7, .12, 0x8a2f2a]]
  };
  Object.assign(LOOK, {
    baker: [...person({ legs: 0x4a5560, top: 0xf4f1ea, hair: 0x5a3a22 }), [0, 1.78, 0, .36, .3, .36, 0xffffff], [0, .5, .17, .46, .8, .04, 0xe9e4d8], [1.2, 0, .1, 1.5, .95, .7, 0x6d1f2a], [1.2, .95, .1, 1.6, .06, .85, 0xe0cfae], ...[-.5, -.2, .1].map(x => [1.2 + x, 1.01, .2, .2, .12, .3, 0xd9a14a]), ...[0, 1, 2, 3].map(i => [1.62, 1.01, -.12 + i * .1, .14, .75, .09, 0xc98a3c]), [.45, 0, -.35, .07, 2.6, .07, 0x3a3d40], [1.95, 0, -.35, .07, 2.6, .07, 0x3a3d40], [1.2, 2.5, .15, 1.8, .1, 1.3, 0x6d1f2a], [1.2, 2.32, .8, 1.8, .22, .06, 0xe9dcc0]],
    waiter: [...person({ legs: 0x1b1d20, top: 0xf4f1ea, hair: 0x2a1b14 }), [0, .82, .01, .56, .56, .34, 0x1b1d20], [0, .35, .17, .5, .6, .04, 0xf4f1ea], [0, 1.4, .17, .14, .06, .04, 0x1b1d20], [.42, 1.12, .3, .5, .04, .5, 0xb9bec2], [.42, 1.16, .3, .1, .18, .1, 0xe9e4d8], [1.6, 0, .1, .09, .72, .09, 0x2a2c2e], [1.6, .72, .1, .8, .05, .8, 0xe9e4d8], [1.6, .42, -.65, .45, .06, .45, 0xb0342c], [1.6, .48, -.85, .45, .5, .06, 0xb0342c]],
    bouquiniste: [...person({ legs: 0x3b4252, top: 0x5a6b4a, hair: 0xbdb8b0 }), [.04, 1.8, 0, .44, .1, .42, 0x23262b], [0, 1.36, .04, .4, .12, .38, 0xb0342c], [1.5, 0, .1, 2, .95, .5, 0x8a8478], [1.5, .95, .1, 2.1, .42, .8, 0x1f4d38], [1.5, 1.37, -.25, 2.1, .75, .1, 0x1f4d38], ...Array.from({ length: 11 }, (_, i) => [.6 + i * .18, 1.37, .14, .13, .26 + (i * 7 % 4) * .03, .5, [0xc4472e, 0xe9dcc0, 0x2f5f9e, 0xe0a52c, 0x7a5a9a, 0x3f7a58][i * 5 % 6]])],
    agent: [...person({ legs: 0x26343f, top: 0x2f8f86, hair: 0x3a2417 }), [0, 1.1, .165, .3, .16, .02, 0xf4f1ea], [0, 1.66, -.24, .18, .18, .14, 0x3a2417]],
    dame: [...person({ legs: 0x4a4048, top: 0x8c3b52, hair: 0xdedbd4 }), [0, .52, 0, .6, .4, .42, 0x8c3b52], [0, 1.36, .02, .42, .1, .4, 0xe0cfae], [0, 1.8, 0, .42, .08, .42, 0x3c2f4e], [-.42, .55, .1, .1, .3, .32, 0x6b4630], ...[[.7, .5], [.95, .2], [.55, .95], [1.2, .7], [-.6, .9]].flatMap(([x, z]) => [[x, .04, z, .13, .12, .22, 0x8a7358], [x, .13, z + .12, .09, .1, .09, 0x6b5a48]])],
    bookseller: [...person({ legs: 0x35507a, top: 0x1f4a3a, hair: 0xb0562c }), [1.4, 0, -.1, 1.5, .9, .6, 0x1f4a3a], ...Array.from({ length: 9 }, (_, i) => [.78 + i * .155, .9, -.1, .12, .24 + (i * 5 % 4) * .03, .42, [0xc4472e, 0xe9dcc0, 0x2f5f9e, 0xe0a52c, 0x3f7a58][i % 5]]), [1.4, 1.5, -.35, 1.7, .4, .06, 0xf2c53a]]
  });
  const mat = C.propMaterial(), gem = C.model([[0, 0, 0, .26, .26, .26, 0xffd23f, 'e']]), layer = document.createElement('div'); layer.id = 'people'; body.appendChild(layer);
  let P = [], near = null, talking = null, arrive = null, early = null; const v = new THREE.Vector3();

  function setPeople(list, open) {
    for (const p of P) { C.scene.remove(p.mesh, p.gem); p.mesh.geometry.dispose(); p.el.remove(); } near = null;
    P = list.map(d => {
      const mesh = new THREE.Mesh(C.model(LOOK[d.look] || LOOK.student), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(d.x, 0, d.z);
      const f = (d.facing || 0) * Math.PI / 180; mesh.rotation.y = Math.PI - f; C.scene.add(mesh); // facing: degrees clockwise from north
      const g = new THREE.Mesh(gem, mat); g.visible = open.includes(d.id); C.scene.add(g);
      const el = document.createElement('button'), b = document.createElement('b'), s = document.createElement('small'), t = document.createElement('i'); el.type = 'button'; b.textContent = d.name; s.textContent = d.place; t.textContent = C.touch ? 'Talk' : 'Talk (E)'; el.append(b, s, t); el.addEventListener('click', () => near === p ? talk(p) : go(p, true)); layer.appendChild(el);
      const p = { ...d, f, mesh, gem: g, el, top: d.look === 'abuela' ? 1.75 : 2.1 }; return p;
    });
  }
  const catchUp = () => { const p = early && P.find(q => q.id === early.id); if (p) { const m = early; early = null; go(p, !!m.talk); } };
  const talk = p => { if (!talking) send('talk', { id: p.id }); };
  function go(p, thenTalk) { // stand in front of them, looking them in the eye
    if (C.riding && C.riding()) C.stopRide(); body.classList.remove('riding'); document.getElementById('leg').hidden = true; if (C.begin) C.begin();
    C.go('walk', q => { q.x = p.x + Math.sin(p.f) * 3.3; q.z = p.z - Math.cos(p.f) * 3.3; q.y = 0; q.yaw = p.f + Math.PI; q.pitch = thenTalk ? -.36 : -.05; }, 3); arrive = thenTalk ? p : null;
  }
  function setTalking(id) { talking = P.find(p => p.id === id) || null; S.frozen = !!talking; body.classList.toggle('talking', !!talking); if (talking) { arrive = null; if (document.pointerLockElement) document.exitPointerLock(); } else if (S.mode === 'walk') S.pitch = -.05; }
  C.people = { set: setPeople, talking: setTalking, go: id => { const p = P.find(q => q.id === id); if (p) go(p, true); } };
  if (embed) addEventListener('message', e => {
    if (e.source !== parent || e.origin !== location.origin || !e.data || e.data.source !== 'city-host') return; const m = e.data;
    if (m.type === 'people' && Array.isArray(m.people)) { setPeople(m.people, m.open || []); catchUp(); } else if (m.type === 'go') { const p = P.find(q => q.id === m.id); if (p) go(p, !!m.talk); else early = m; } /* asked for before the people arrived */ else if (m.type === 'talking') setTalking(m.id);
  });
  (C.onKey = C.onKey || []).push(e => { if (e.code === 'KeyE' && !e.repeat && S.mode === 'walk' && near) talk(near); });
  (C.onPlace = C.onPlace || []).push(s => send('place', { id: s.id, title: s.t }));

  let told = false;
  C.frame.push((dt, t) => {
    if (C.ready && !told) { told = true; send('ready'); }
    if (arrive && !S.swoop && S.mode === 'walk') { const p = arrive; arrive = null; talk(p); }
    const c = C.cam.position; let best = null, bd = 4.8; const far = S.mode === 'orbit' ? 420 : 70, w = innerWidth, h = innerHeight;
    for (const p of P) {
      const d = Math.hypot(c.x - p.x, c.z - p.z), k = Math.sin(t * 1.8 + p.x); p.mesh.scale.y = 1 + k * .006;
      if (S.mode === 'walk' && d < 9 && p.look !== 'abuela') { let a = Math.atan2(c.x - p.x, c.z - p.z) - p.mesh.rotation.y; a -= Math.round(a / 6.28319) * 6.28319; if (Math.abs(a) < 1.1) p.mesh.rotation.y += a * Math.min(1, dt * 3); }
      p.gem.position.set(p.x, p.top + .55 + Math.sin(t * 2.4) * .09, p.z); p.gem.rotation.set(.6, t * 1.6, .6);
      if (S.mode === 'walk' && d < bd) { bd = d; best = p; }
      v.set(p.x, p.top + (S.mode === 'orbit' ? 2.2 : .95), p.z).project(C.cam); const show = !talking && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && c.distanceTo(p.mesh.position) < far && !body.classList.contains('going') && !body.classList.contains('riding');
      p.el.hidden = !show; if (show) p.el.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`;
    }
    if (best !== near) { if (near) near.el.classList.remove('near'); near = best; if (near) near.el.classList.add('near'); }
  });
})();
