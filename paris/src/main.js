/* Voxel CDMX: renderer, light, tile streaming, cameras. */
(function () {
  'use strict';
  const C = window.CDMX = { frame: [] };
  const $ = id => document.getElementById(id), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  Object.assign(C, { $, clamp, lerp, still, touch });

  // ------------------------------------------------------------------ renderer
  const canvas = $('view');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { document.body.classList.add('nogl'); $('loadtext').textContent = 'This page draws with WebGL, and the browser has it switched off right now. Reloading the page, or restarting the browser, usually brings it back.'; return; }
  let ratio = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  C.renderer = renderer;
  const scene = C.scene = new THREE.Scene(), cam = C.cam = new THREE.PerspectiveCamera(58, 1, .25, 17000);
  scene.matrixWorldAutoUpdate = true;
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 2048 : 3072); sun.shadow.bias = -.0004; sun.shadow.normalBias = .35;
  scene.add(sun, sun.target, hemi);
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 72 : 58; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  // ------------------------------------------------------------------ shared sky, haze and voxel shading
  const U = C.U = { uTime: { value: 0 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uFog: { value: .000105 }, uGrow: { value: 1e6 }, uWin: { value: window.CITYCONF && window.CITYCONF.windows || .9 } };
  const SKY = `
uniform vec3 uSun,uTop,uHor,uGlow; uniform float uTime,uNight,uFog,uWin;
vec3 skyCol(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uHor,uTop,1.-exp(-h*5.2)); float s=max(dot(d,uSun),0.); return c+uGlow*(pow(s,5.)*.30+pow(s,40.)*.45); }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }`;
  const HAZE = k => `
{ vec3 wd=vW-cameraPosition; float ds=length(wd); wd/=ds; float f=1.-exp(-ds*uFog*${k.toFixed(2)}*mix(1.,.62,smoothstep(20.,700.,cameraPosition.y)));
  outgoingLight=mix(outgoingLight,skyCol(normalize(vec3(wd.x,max(wd.y,.015),wd.z))),clamp(f,0.,1.)); }
#include <opaque_fragment>`;
  const bind = s => { for (const k in U) s.uniforms[k] = U[k]; };

  function voxelMaterial(fog = 1) {
    const m = new THREE.MeshLambertMaterial();
    m.onBeforeCompile = s => {
      bind(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aC; uniform float uGrow; varying vec3 vV,vW,vC; varying float vA; flat varying vec3 vN0,vO; flat varying float vT,vS;
const vec3 NN[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));`)
        .replace('#include <beginnormal_vertex>', `int pk=int(aC.w+.5),ty=pk/24,rr=pk-ty*24; vec3 objectNormal=NN[rr/4];
vA=float(rr-(rr/4)*4)/3.; vT=float(ty); vN0=objectNormal; vC=pow(aC.rgb/255.,vec3(2.2)); vV=position; vS=length(modelMatrix[0].xyz); vO=floor(modelMatrix[3].xyz/vS+.5);`)
        .replace('#include <begin_vertex>', `vec3 transformed=position; { vec3 q=(modelMatrix*vec4(position,1.)).xyz; float g=clamp((uGrow-length(q.xz))/700.,0.,1.); transformed.y=mix(1.,transformed.y,g*g*(3.-2.*g)); }`)
        .replace('#include <project_vertex>', `#include <project_vertex>
vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vV,vW,vC; varying float vA; flat varying vec3 vN0,vO; flat varying float vT,vS; ${SKY}`)
        .replace('#include <color_fragment>', `
vec3 cell=floor(vV-vN0*.25)+vO, eye=normalize(vW-cameraPosition), emit=vec3(0.); int T=int(vT+.5);
vec2 f2=abs(vN0.x)>.5?vV.zy:abs(vN0.y)>.5?vV.xz:vV.xy; float dist=length(vW-cameraPosition), h=h13(cell), up=max(vW.y,0.);
vec3 c=vC; float near=1.-smoothstep(12.,70.,dist), mid=1.-smoothstep(60.,240.,dist*(1./max(vS,.5)));
c*=T==3?.74+.5*h:T==7?.95+.1*h:.93+.14*h;
vec2 fm=f2*vS; c*=1.+near*(h13(vec3(floor(fm*8.),dot(cell,vec3(.37,1.7,2.3))))-.5)*(T==3?.34:T==7?.16:.13);          // 12 cm grain
if(T>7&&abs(vN0.y)<.5){ float row=floor(fm.y*2.); vec2 b=vec2(fract(fm.x*.8+mod(row,2.)*.5)/.8,fract(fm.y*2.)*.5); float j=min(min(b.x,1.25-b.x),min(b.y,.5-b.y)); c*=1.-.2*near*(1.-smoothstep(.015,.05,j)); c*=1.+.1*near*(h13(vec3(floor(fm.x*.8+mod(row,2.)*.5),row,3.))-.5); }
{ vec2 e=min(fract(f2),1.-fract(f2))*vS, w=fwidth(fm)*1.1+.018; float ln=1.-min(smoothstep(0.,w.x,e.x),smoothstep(0.,w.y,e.y)); c*=1.-ln*mid*(T==7?.08:.17); }  // voxel seams
if(T==0&&vS>1.5&&abs(vN0.y)<.5){ float x=abs(vN0.x)>.5?vW.z:vW.x, w=fwidth(x)+fwidth(vW.y), k=floor(vW.y/4.), q=floor(x/3.7); vec2 p=vec2(x-q*3.7,vW.y-k*4.);
  float g=step(vW.y,4.), wn=step(g>.5?.6:1.05,p.x)*step(p.x,g>.5?3.1:2.7)*step(g>.5?0.:1.,p.y)*step(p.y,3.); wn=mix(wn,g>.5?.42:.24,smoothstep(.5,2.4,w)); float hq=h13(vec3(q,k,floor(vC.r*90.)));
  c=mix(c,vec3(.035,.05,.07)*(.8+.7*hq),wn*uWin); emit+=wn*step(.52,mix(hq,.7,smoothstep(1.5,5.,w)))*uNight*vec3(1.,.58,.22)*.6*(.4+.8*hq); }
if(T==1||T==6){ vec3 r=reflect(eye,vN0); r.y=abs(r.y); float fr=pow(1.-abs(dot(eye,vN0)),3.); vec3 sk=skyCol(normalize(r+vec3(0.,.03*h,0.)));
  c=mix(c,sk*(T==6?.62:.5)*(.75+.5*h),(T==6?.34:.12)+.45*fr);
  float lit=T==6?step(.68,h13(vec3(floor(cell.xz*vS/3.),floor(cell.y*vS/4.)))):step(.5,h13(floor(cell*vS/vec3(3.,4.,3.))+7.));
  emit+=lit*uNight*(T==6?vec3(.95,.78,.52)*.36:vec3(1.,.58,.22)*.62)*(.5+.7*h); }
if(T==2){ emit+=vC*(.12+uNight*1.5); }
if(T==4){ float r=h13(vec3(floor(vW.xz*2.),floor(uTime*2.4))); c=mix(c,skyCol(normalize(reflect(eye,normalize(vec3(r*.12-.06,1.,.05-r*.1))))),.42)*(.9+.24*r); }
if(T==5){ vec3 r=reflect(eye,vN0); c=c*(.8+.5*skyCol(normalize(vec3(r.x,abs(r.y),r.z))))+vC*pow(max(dot(r,uSun),0.),10.)*1.6*(1.-uNight); emit+=vC*uNight*.55; }
if(T==9){ emit+=c*vec3(1.,.66,.36)*uNight*(vN0.y>.5?.05:vN0.y<-.5?.5:.1+.42*exp(-up*.04))*(abs(vN0.x)>.5?.8:1.); }
emit+=c*vec3(1.,.56,.25)*uNight*.62*exp(-up/6.5)*(.55+.45*h13(vec3(floor(vW.xz/13.),1.)));                                       // street light spill
diffuseColor.rgb=c*mix(vec3(.40,.38,.44),vec3(1.),vA); emit*=mix(.5,1.,vA);`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emit;')
        .replace('#include <opaque_fragment>', HAZE(fog)).replace('#include <fog_fragment>', '');
    };
    m.customProgramCacheKey = () => 'vox' + fog;
    return m;
  }
  // Props and people: vertex colours, aF = (takes instance colour, glows at night, swings)
  C.propMaterial = function (o = {}) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: o.side || THREE.FrontSide });
    m.onBeforeCompile = s => {
      bind(s); s.uniforms.uWalk = o.walk || { value: 0 };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aF; uniform float uTime,uWalk; varying vec3 vW; varying float vE;`)
        .replace('#include <color_vertex>', `vColor=color; vE=aF.y;
#ifdef USE_INSTANCING_COLOR
vColor=mix(color,color*instanceColor,aF.x);
#endif`)
        .replace('#include <begin_vertex>', `vec3 transformed=position;
#ifdef USE_INSTANCING
if(aF.z!=0.){ float ph=uTime*7.5+float(gl_InstanceID)*2.4; ${o.sway ? 'transformed.x+=sin(uTime*2.2+position.z*1.3+float(gl_InstanceID))*.16*aF.z;' : 'transformed.z+=sin(ph)*uWalk*aF.z*(.85-position.y)*.62;'} }
#endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vW=(modelMatrix*q).xyz; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying float vE; ${SKY}`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*(vE*(.15+uNight*2.2)+uNight*vec3(1.,.56,.25)*.42*exp(-max(vW.y,0.)/8.));`)
        .replace('#include <opaque_fragment>', HAZE(o.fog || 1)).replace('#include <fog_fragment>', '');
    };
    m.customProgramCacheKey = () => 'prop' + (o.sway ? 1 : 0) + (o.fog || 1);
    return m;
  };
  const vox = voxelMaterial();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...U }, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; ${SKY} void main(){ vec3 d=normalize(vD); vec3 c=skyCol(d); float s=dot(d,uSun);
if(uNight<.9) c+=uGlow*smoothstep(.99935,.99965,s)*9.*(1.-uNight);
vec3 q=floor(d*170.); float st=h13(q); c+=step(.9972,st)*smoothstep(.55,1.,uNight)*smoothstep(.05,.4,d.y)*(.35+.65*h13(q+floor(uTime*1.5)))*.8;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  // ------------------------------------------------------------------ time of day
  const K = [ // hour, sun strength, sun, zenith, horizon, glow, ambient, night
    [0, .45, 0x93a8dc, 0x0a1030, 0x3a2c46, 0x000000, .75, 1], [4.8, .45, 0x93a8dc, 0x0a1030, 0x3a2c46, 0x000000, .75, 1], [5.9, .1, 0xffb07a, 0x2c4478, 0xe09a78, 0x9c5a30, .8, .75], [6.8, 2.2, 0xffc48a, 0x4a80c0, 0xf1cda6, 0xb87840, .95, .08],
    [9, 3.3, 0xffe9c8, 0x2a6cc8, 0xb4cfe2, 0x7a6a50, 1.0, 0], [13, 3.7, 0xfff5e4, 0x2163c4, 0xadcbe2, 0x5a5648, 1.05, 0], [16.4, 3.7, 0xffdca4, 0x2b6cc4, 0xc9d0cf, 0x98703e, .98, 0], [17.6, 2.7, 0xffb264, 0x40629f, 0xffbd85, 0xd07c3a, .95, .08],
    [18.4, .5, 0xff7a48, 0x2e3f80, 0xf08a6c, 0xc0522c, .8, .6], [19.4, .3, 0x93a8dc, 0x10183e, 0x65405c, 0x30141c, .75, 1], [24, .45, 0x93a8dc, 0x0a1030, 0x3a2c46, 0x000000, .75, 1]];
  const ca = new THREE.Color(), cb = new THREE.Color(), mixc = (o, a, b, t) => o.copy(ca.setHex(a)).lerp(cb.setHex(b), t);
  C.hour = 16.3;
  C.setHour = function (h) {
    C.hour = h; let i = 0; while (i < K.length - 2 && K[i + 1][0] < h) i++;
    const a = K[i], b = K[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
    sun.intensity = lerp(a[1], b[1], t); mixc(sun.color, a[2], b[2], t); mixc(U.uTop.value, a[3], b[3], t); mixc(U.uHor.value, a[4], b[4], t); mixc(U.uGlow.value, a[5], b[5], t); U.uNight.value = lerp(a[7], b[7], t);
    hemi.color.copy(U.uTop.value).lerp(U.uHor.value, .55); hemi.groundColor.copy(U.uHor.value).multiplyScalar(.42); hemi.intensity = lerp(a[6], b[6], t) * 2.1;
    const q = (h - 6) / 12 * Math.PI, day = h > 5.6 && h < 18.7;
    if (day) U.uSun.value.set(Math.cos(q), Math.max(.03, Math.sin(q)), .42).normalize(); else U.uSun.value.set(.45, .75, .4).normalize();
    shadowKey = '';
  };
  let shadowKey = '';
  const right = new THREE.Vector3(), upv = new THREE.Vector3(), foc = new THREE.Vector3();
  function placeSun(force) {
    const alt = Math.max(0, cam.position.y), ext = clamp(alt * 1.9 + 120, 130, 1500);
    cam.getWorldDirection(foc); const k = foc.y < -.05 ? Math.min(alt / -foc.y, ext * .9) : ext * .62; foc.multiplyScalar(k).add(cam.position); foc.y = 0;
    const d = U.uSun.value; right.crossVectors(upv.set(0, 1, 0), d).normalize(); upv.crossVectors(d, right);
    const q = Math.pow(1.35, Math.round(Math.log(ext) / Math.log(1.35))), st = q / 12, a = Math.round(foc.dot(right) / st) * st, b = Math.round(foc.dot(upv) / st) * st, key = [q | 0, a | 0, b | 0, C.dirty | 0].join();
    if (key === shadowKey && !force) return; shadowKey = key;
    sun.target.position.copy(right).multiplyScalar(a).addScaledVector(upv, b); sun.position.copy(sun.target.position).addScaledVector(d, 1500);
    const s = sun.shadow.camera; if (s.right !== q) { s.left = s.bottom = -q; s.right = s.top = q; s.near = 10; s.far = 4200; s.updateProjectionMatrix(); sun.shadow.normalBias = q / 420; }
    renderer.shadowMap.needsUpdate = true;
  }

  // ------------------------------------------------------------------ workers
  const src = `(${VoxelKit})();(${CityLandmarks})();${window.CityExtra ? `(${window.CityExtra})();` : ''}(${CityWorker})();`, url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  const nw = clamp((navigator.hardwareConcurrency || 4) - 2, 2, touch ? 2 : 5), pool = [], jobs = new Map(); let jid = 0;
  const post = (w, m, cb) => { m.id = ++jid; w.busy++; jobs.set(m.id, cb); w.postMessage(m); };
  for (let i = 0; i < nw; i++) { const w = new Worker(url); w.busy = 0; w.onmessage = e => { w.busy--; const f = jobs.get(e.data.id); jobs.delete(e.data.id); f(e.data); pump(); }; w.onerror = e => { console.error('worker', e.message, e.lineno); }; w.postMessage({ city: window.CITY }); pool.push(w); }

  let IDX = new THREE.BufferAttribute(new Uint32Array(0), 1);
  function geom(m, r) {
    if (IDX.count < m.quads * 6) { const n = Math.max(120000, m.quads * 1.3 | 0), a = new Uint32Array(n * 6); for (let i = 0, k = 0, v = 0; i < n; i++, v += 4) { a[k++] = v; a[k++] = v + 1; a[k++] = v + 2; a[k++] = v; a[k++] = v + 2; a[k++] = v + 3; } IDX = new THREE.BufferAttribute(a, 1); }
    const g = new THREE.BufferGeometry(); const free = function () { this.array = null; }; g.setAttribute('position', new THREE.BufferAttribute(m.pos, 4).onUpload(free)); g.setAttribute('aC', new THREE.BufferAttribute(m.col, 4).onUpload(free)); /* the GPU copy is enough */ g.setIndex(IDX); g.setDrawRange(0, m.quads * 6);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...r), r[3]); return g;
  }
  const drop = g => { g.index = null; g.dispose(); };
  function solid(g, mat, x, y, z, s) { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.scale.setScalar(s); m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }

  // ------------------------------------------------------------------ tiles (quadtree, 1/2/4/8 m voxels)
  const RIVER = (window.CITYCONF && window.CITYCONF.river) || 0, tiles = new Map(); let Q = touch ? .62 : 1, RANGE = touch ? 3900 : 6000; const SPLIT = [0, 0, 0, 0];
  const quality = q => { Q = q; SPLIT[1] = 250 * q; SPLIT[2] = 680 * q; SPLIT[3] = 2100 * q; dirtySel = true; };
  let dirtySel = true, want = [], quads = 0, tick = 0, lastSel = ''; C.L0 = []; C.dirty = 0; C.tiles = tiles;
  const key = (l, x, z) => l * 16777216 + (x + 2048) * 4096 + z + 2048;
  const get = (l, x, z) => { const k = key(l, x, z); let t = tiles.get(k); if (!t) tiles.set(k, t = { k, l, x, z, st: 0, mesh: null, use: 0 }); return t; };
  const frus = new THREE.Frustum(), pm = new THREE.Matrix4(), bs = new THREE.Sphere();
  C.prefetch = null; quality(Q); const BUDGET = touch ? 1.6e6 : 4.2e6; // faces kept on the GPU, 48 bytes each
  function distTo(l, x, z, p) { const S = 128 << l, dx = Math.max(x * S - p.x, 0, p.x - x * S - S), dz = Math.max(z * S - p.z, 0, p.z - z * S - S); return Math.hypot(dx, dz, Math.max(0, p.y - 15)); }
  function visit(l, x, z, P, out) {
    const t = get(l, x, z), d = Math.min(distTo(l, x, z, P), C.prefetch ? distTo(l, x, z, C.prefetch) : 1e9); t.use = tick;
    if (t.st < 2) ask(t, d);
    if (l && d < SPLIT[l]) {
      let ok = true; const kids = [];
      for (let k = 0; k < 4; k++) { const c = get(l - 1, x * 2 + (k & 1), z * 2 + (k >> 1)); c.use = tick; kids.push(c); if (c.st < 2) { ok = false; ask(c, Math.min(distTo(c.l, c.x, c.z, P), C.prefetch ? distTo(c.l, c.x, c.z, C.prefetch) : 1e9)); } }
      if (ok) { for (const c of kids) visit(c.l, c.x, c.z, P, out); return; }
    }
    if (t.st === 2) out.push(t);
  }
  function ask(t, d) {
    const S = 128 << t.l; bs.center.set((t.x + .5) * S, 20, (t.z + .5) * S); bs.radius = S * .8;
    want.push([d / (S * (t.l === 3 ? 6 : 1)) * (frus.intersectsSphere(bs) || C.prefetch ? 1 : 2.5), t]);
  }
  let freed = false;
  function select() {
    tick++; freed = false; want = []; const P = cam.position, out = [], R = Math.ceil(RANGE / 1024), cx = Math.floor(P.x / 1024), cz = Math.floor(P.z / 1024);
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pm);
    for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (distTo(3, cx + x, cz + z, P) < RANGE) visit(3, cx + x, cz + z, P, out);
    want.sort((a, b) => a[0] - b[0]);
    const sel = out.map(t => t.k).join();
    if (sel !== lastSel) {
      lastSel = sel; C.dirty++; for (const t of tiles.values()) if (t.mesh) t.mesh.visible = false;
      for (const t of out) if (t.mesh) t.mesh.visible = true;
      C.L0 = out.filter(t => t.l === 0); for (const f of C.onTiles || []) f(C.L0);
    }
    if (quads > BUDGET) for (const t of [...tiles.values()].filter(t => t.st === 2 && t.use < tick - 4).sort((a, b) => a.use - b.use).slice(0, 90)) { if (t.mesh) { scene.remove(t.mesh); drop(t.mesh.geometry); quads -= t.q; } tiles.delete(t.k); freed = true; }
    pump();
  }
  function pump() {
    for (let n = 0; n < 2; n++) for (const w of pool) {
      if (w.busy > n) continue;
      if (lmq.length) { lmq.shift()(w); continue; }
      let t; while (want.length) { const c = want.shift()[1]; if (c.st === 0) { t = c; break; } } if (!t) return;
      t.st = 1; post(w, { l: t.l, x: t.x, z: t.z }, m => {
        if (t.dead) return; t.st = 2; t.q = m.quads; quads += m.quads; C.built = (C.built || 0) + 1; const s = 1 << t.l;
        if (m.quads) { t.mesh = solid(geom(m, [64, 20 / s, 64, 95 + 130 / s]), vox, t.x * 128 * s, -s - (s < 8 ? RIVER : 0), t.z * 128 * s, s); t.mesh.visible = false; }
        t.floor = m.floor; t.surf = m.surf; t.props = m.props; dirtySel = true;
      });
    }
  }
  // ------------------------------------------------------------------ landmarks
  VoxelKit(); CityLandmarks(); if (window.CityExtra) window.CityExtra(); /* a private copy's own models */ const LM = window.LANDMARKS.map(o => ({ ...o, mesh: [], cur: -1 })), lmq = []; C.LM = LM;
  function queueLandmarks() {
  LM.forEach((o, i) => lmq.push(w => post(w, { landmark: i }, m => {
    m.lods.forEach((l, k) => { const s = l.v; o.mesh[k] = solid(geom(l, [o.w / 2 / s, o.h / 2 / s, o.d / 2 / s, Math.hypot(o.w, o.h, o.d) / 2 / s + 2]), vox, o.cx - o.w / 2, (o.y || 0) - s, o.cz - o.d / 2, s); const M = o.mesh[k]; M.visible = false; if (o.rot) { const c = Math.cos(o.rot), q = Math.sin(o.rot); M.rotation.y = o.rot; M.position.x = o.cx - (o.w * c + o.d * q) / 2; M.position.z = o.cz - (-o.w * q + o.d * c) / 2; M.updateMatrix(); } });
    o.floor = m.floor; o.fw = m.fw; o.cur = -1; C.lmDone = (C.lmDone || 0) + 1; C.dirty++;
  })));
  if (!window.CITYCONF || window.CITYCONF.hills !== false) lmq.push(w => post(w, { mountains: 1 }, m => { const g = geom(m, [118, 20, 118, 180]), k = new THREE.Mesh(g, voxelMaterial(.42)); k.position.set(-118 * 110, -52, -118 * 110); k.scale.set(110, 46, 110); k.frustumCulled = false; scene.add(k); C.hills = k; }));
  }
  queueLandmarks();
  { const m = voxelMaterial(), g = new THREE.CircleGeometry(15500, 48); g.rotateX(-Math.PI / 2); const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a.set([168, 156, 144, 7 * 24 + 2 * 4 + 3], i * 4); g.setAttribute('aC', new THREE.BufferAttribute(a, 4)); const d = new THREE.Mesh(g, m); d.position.y = -9; d.frustumCulled = false; scene.add(d); C.frame.push(() => { d.position.x = cam.position.x; d.position.z = cam.position.z; d.updateMatrix(); if (C.hills) { C.hills.position.x = cam.position.x - 118 * 110; C.hills.position.z = cam.position.z - 118 * 110; } }); }
  function lodLandmarks() {
    for (const o of LM) if (o.mesh.length) {
      const d = Math.hypot(Math.max(0, Math.abs(cam.position.x - o.cx) - o.w / 2), Math.max(0, cam.position.y - o.h - (o.y || 0)), Math.max(0, Math.abs(cam.position.z - o.cz) - o.d / 2)) / Q;
      const n = o.near || 1, k = d < (70 + o.v * 620) * n ? 0 : d < (200 + o.v * 2200) * n ? 1 : 2; if (k !== o.cur) { o.cur = k; o.mesh.forEach((m, i) => m.visible = i === k); C.dirty++; }
    }
  }
  // height you can stand on, and what it is made of
  C.tileAt = (x, z) => tiles.get(key(0, Math.floor(x / 128), Math.floor(z / 128)));
  C.floorAt = function (x, z) {
    let h = 0; const t = C.tileAt(x, z); if (t && t.floor) h = t.floor[(Math.floor(z) & 127) * 128 + (Math.floor(x) & 127)];
    for (const o of LM) if (o.floor && Math.abs(x - o.cx) < 120 && Math.abs(z - o.cz) < 120) { let dx = x - o.cx, dz = z - o.cz; if (o.rot) { const c = Math.cos(o.rot), q = Math.sin(o.rot), t = dx * c - dz * q; dz = dx * q + dz * c; dx = t; } if (Math.abs(dx) >= o.w / 2 || Math.abs(dz) >= o.d / 2) continue; const i = Math.floor((dx + o.w / 2) / o.v), j = Math.floor((dz + o.d / 2) / o.v), f = o.floor[j * o.fw + i] / 4; if (f) h = Math.max(h, f + (o.y || 0)); }
    return h;
  };
  C.surfAt = (x, z) => { const t = C.tileAt(x, z); return t && t.surf ? t.surf[(Math.floor(z) & 127) * 128 + (Math.floor(x) & 127)] : 0; };

  // ------------------------------------------------------------------ cameras
  // yaw 0 looks north (-z), positive turns right
  const S = C.state = { mode: 'orbit', yaw: 0, pitch: 0, x: 0, y: 0, z: 0, vy: 0, bob: 0, speed: 0, o: { x: 0, y: 10, z: 0, yaw: 2.4, pitch: .5, dist: 900 }, auto: !still, swoop: null };
  const e_ = new THREE.Euler(0, 0, 0, 'YXZ'), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), M = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0);
  const pose = {
    orbit(p, q) { const o = S.o, r = o.dist, cp = Math.cos(o.pitch); p.set(o.x + Math.sin(o.yaw) * cp * r, o.y + Math.sin(o.pitch) * r, o.z + Math.cos(o.yaw) * cp * r); q.setFromRotationMatrix(M.lookAt(p, p1.set(o.x, o.y, o.z), Y)); },
    walk(p, q) { p.set(S.x, S.y + 1.72 + Math.sin(S.bob * 2) * .035, S.z); q.setFromEuler(e_.set(S.pitch, -S.yaw, 0)); },
    fly(p, q) { p.set(S.x, S.y, S.z); q.setFromEuler(e_.set(S.pitch, -S.yaw, 0)); },
    ride(p, q) { p.copy(S.rp); q.copy(S.rq); } // route.js steers
  };
  C.go = function (mode, set, dur = 3.2) {
    p0.copy(cam.position); q0.copy(cam.quaternion); if (set) set(S); S.mode = mode; S.vy = 0; S.near = 0;
    const a = new THREE.Vector3(), b = new THREE.Quaternion(); pose[mode](a, b); C.prefetch = a.clone(); C.prefetch.y = Math.max(C.prefetch.y, 2);
    const far = p0.distanceTo(a); if (still) dur = .01; else dur = Math.min(5, dur * (.6 + far / 2500));
    S.swoop = { t: 0, d: dur, p: p0.clone(), q: q0.clone(), arc: mode === 'orbit' && far < 1500 ? 0 : Math.min(420, far * .16) }; document.body.dataset.mode = mode; for (const f of C.onMode || []) f(mode);
  };
  const keys = C.keys = {}, stick = C.stick = { x: 0, y: 0 };
  const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range';
  addEventListener('keydown', e => { if (typing(e) || e.metaKey || e.ctrlKey) return; keys[e.code] = 1; if (/^(Space|Arrow)/.test(e.code) && e.target.tagName !== 'BUTTON' && e.target.type !== 'range') e.preventDefault(); for (const f of C.onKey || []) f(e); });
  addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  const look = (dx, dy, k) => { if (S.mode === 'ride') return; if (S.mode === 'orbit') { S.auto = false; S.o.yaw -= dx * k; S.o.pitch = clamp(S.o.pitch + dy * k, .06, 1.45); } else { S.yaw += dx * k; S.pitch = clamp(S.pitch - dy * k, -1.45, 1.45); } };
  const ptr = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => {
    canvas.focus(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, stick: e.pointerType === 'touch' && (S.mode === 'walk' || S.mode === 'fly') && e.clientX < innerWidth * .42, b: e.button }); try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
    if (e.pointerType === 'mouse' && (S.mode === 'walk' || S.mode === 'fly') && document.pointerLockElement !== canvas) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (_) { } }
  });
  canvas.addEventListener('pointermove', e => {
    if (document.pointerLockElement === canvas) { look(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0021); return; }
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (p.stick) { stick.x = clamp((p.x - p.sx) / 52, -1, 1); stick.y = clamp((p.y - p.sy) / 52, -1, 1); for (const f of C.onStick || []) f(p, stick); return; }
    if (ptr.size === 2 && S.mode === 'orbit') { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) S.o.dist = clamp(S.o.dist * pinch / d, 40, 3200); pinch = d; S.auto = false; return; }
    if (S.mode === 'orbit' && (p.b === 2 || e.shiftKey)) { const k = S.o.dist * .0014, s = Math.sin(S.o.yaw), c = Math.cos(S.o.yaw); S.o.x -= (dx * c + dy * s) * k; S.o.z -= (-dx * s + dy * c) * k; S.auto = false; return; }
    look(dx, dy, e.pointerType === 'touch' ? .005 : .0042);
  });
  const up = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; if (p && p.stick) { stick.x = stick.y = 0; for (const f of C.onStick || []) f(null, stick); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (S.mode === 'orbit') { S.o.dist = clamp(S.o.dist * Math.exp(e.deltaY * .0011), 40, 3200); S.auto = false; } else if (S.mode === 'fly') S.boost = clamp((S.boost || 1) * Math.exp(-e.deltaY * .001), .3, 6); }, { passive: false });

  const blocked = (x, z, y) => { const r = .32; for (const [a, b] of [[r, r], [-r, r], [r, -r], [-r, -r]]) { if (C.floorAt(x + a, z + b) > y + 1.05) return true; if (y < 1 && C.props && C.props.has(Math.floor((x + a) * 2) * 65536 + Math.floor((z + b) * 2))) return true; } return false; };
  function move(dt) {
    if (S.mode === 'ride' || S.frozen) { S.speed = 0; return; }
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD || (keys.ArrowRight && 0) ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x, run = keys.ShiftLeft || keys.ShiftRight;
    const tr = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); if (tr) { if (S.mode === 'orbit') { S.o.yaw -= tr * dt; S.auto = false; } else S.yaw += tr * dt * 1.9; }
    if (S.mode === 'orbit') {
      if (S.auto) S.o.yaw += dt * .028;
      if (f || s) { const k = S.o.dist * .55 * dt, a = Math.sin(S.o.yaw), b = Math.cos(S.o.yaw); S.o.x += (-a * f + b * s) * k; S.o.z += (-b * f - a * s) * k; S.auto = false; }
      const v = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0); if (v) S.o.dist = clamp(S.o.dist * Math.exp(v * dt), 40, 3200); return;
    }
    const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw), n = Math.max(1, Math.hypot(f, s));
    if (S.mode === 'fly') {
      const v = (run ? 130 : 42) * (S.boost || 1) * dt / n, cp = Math.cos(S.pitch); S.x += (sy * cp * f + cy * s) * v; S.z += (-cy * cp * f + sy * s) * v; S.y += (Math.sin(S.pitch) * f + (keys.KeyE || keys.Space ? 1 : 0) - (keys.KeyQ ? 1 : 0)) * v;
      S.y = clamp(S.y, C.floorAt(S.x, S.z) + 2, 1600); S.speed = 0; return;
    }
    const v = (run ? 9.5 : 4.6) * dt / n, ox = S.x, oz = S.z, nx = S.x + (sy * f + cy * s) * v, nz = S.z + (-cy * f + sy * s) * v;
    const t = C.tileAt(S.x, S.z); if (!t || !t.floor) { S.speed = 0; return; } // wait for the ground to arrive
    if (blocked(S.x, S.z, S.y)) { let hit = false; for (let r = 1; r < 60 && !hit; r += 1.5) for (let a = 0; a < 6.28 && !hit; a += Math.min(.8, 2 / r)) { const x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r, u = C.tileAt(x, z); if (u && u.floor && !blocked(x, z, S.y) && !blocked(x + 1.5, z, S.y) && !blocked(x - 1.5, z, S.y) && !blocked(x, z + 1.5, S.y) && !blocked(x, z - 1.5, S.y)) { S.x = x; S.z = z; hit = true; } } if (!hit) S.y = C.floorAt(S.x, S.z); } else { if (!blocked(nx, S.z, S.y)) S.x = nx; if (!blocked(S.x, nz, S.y)) S.z = nz; }
    let g = 0; for (const [a, b] of [[0, 0], [.25, 0], [-.25, 0], [0, .25], [0, -.25]]) { const h = C.floorAt(S.x + a, S.z + b); if (h <= S.y + 1.05) g = Math.max(g, h); }
    if (keys.Space && S.y <= g + .02) S.vy = 5.6; S.vy -= 15 * dt; S.y += S.vy * dt; if (S.y <= g) { S.y += (g - S.y) * Math.min(1, dt * 14); if (g - S.y < .02) S.y = g; S.vy = Math.max(0, S.vy); }
    const d = Math.hypot(S.x - ox, S.z - oz); S.speed = d / dt; const o = S.bob; S.bob += d * 1.9; if (Math.floor(o / Math.PI) !== Math.floor(S.bob / Math.PI) && S.y - g < .2) for (const h of C.onStep || []) h(C.surfAt(S.x, S.z), run);
  }

  // ------------------------------------------------------------------ frame
  let relT = 0, last = performance.now(), acc = 0, slow = 0, cnt = 0, lp = new THREE.Vector3(1e9, 0, 0);
  C.start = function () { renderer.setAnimationLoop(frame); }; C.tick = n => frame(n); // tick: step one frame by hand when testing
  function frame(now) {
    const dt = clamp((now - last) / 1000, .001, .06); last = now; U.uTime.value = (U.uTime.value + dt) % 3600; acc += dt; C.dt = dt;
    if (S.swoop) {
      const w = S.swoop; w.t += dt / w.d; const k = ease(clamp(w.t, 0, 1)); pose[S.mode](p1.clone(), q1); const a = new THREE.Vector3(); pose[S.mode](a, q1);
      cam.position.lerpVectors(w.p, a, k); cam.position.y += Math.sin(k * Math.PI) * w.arc; cam.quaternion.slerpQuaternions(w.q, q1, k); if (w.t >= 1) { S.swoop = null; C.prefetch = null; }
    } else { move(dt); pose[S.mode](cam.position, cam.quaternion); }
    const nr = cam.position.y > 60 ? 2 : .2; if (cam.near !== nr) { cam.near = nr; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    for (const f of C.frame) try { f(dt, now / 1000); } catch (e) { if (!f.err) { f.err = 1; console.error(e); } } // a cosmetic failure must not stop the city
    if (acc > .12 && (dirtySel || lp.distanceTo(cam.position) > 3 || want.length || freed || quads > BUDGET && now - relT > 2000)) { relT = now; acc = 0; dirtySel = false; lp.copy(cam.position); select(); lodLandmarks(); }
    placeSun(); renderer.render(scene, cam); C.info = renderer.info.render;
    // drop resolution if this machine cannot keep up
    if (document.hasFocus() && !S.swoop && C.ready) { cnt++; if (dt > .03) slow++; if (cnt > 150) { if (slow > 90) { if (ratio > 1) { ratio = Math.max(1, ratio * .8); renderer.setPixelRatio(ratio); resize(); } else if (Q > .45) quality(Q * .8); } cnt = slow = 0; } }
  }
  // If the graphics card drops the scene, build it again from the map at lower quality.
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); console.warn('graphics context lost'); $('hint').textContent = 'The graphics card dropped the scene. Rebuilding the city.'; $('hint').classList.remove('off'); });
  canvas.addEventListener('webglcontextrestored', () => {
    for (const t of tiles.values()) { if (t.mesh) { scene.remove(t.mesh); t.mesh.geometry.index = null; } t.dead = 1; } tiles.clear(); quads = 0; lastSel = ''; want = []; C.L0 = [];
    for (const o of LM) { for (const m of o.mesh) { scene.remove(m); m.geometry.index = null; } o.mesh = []; o.cur = -1; } if (C.hills) { scene.remove(C.hills); C.hills.geometry.index = null; }
    IDX = new THREE.BufferAttribute(new Uint32Array(0), 1); ratio = Math.max(1, ratio * .8); renderer.setPixelRatio(ratio); resize(); quality(Math.max(.45, Q * .75)); queueLandmarks(); shadowKey = ''; C.setHour(C.hour); $('hint').classList.add('off'); pump();
  });
  C.pending = () => want.length + jobs.size;
  C.quads = () => quads;
  C.setHour(C.hour);
})();
