/* Runs the route finder outside the browser. usage: node tools/check-routes.js [--paris] [from to] */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), ev = f => (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
globalThis.window = globalThis; globalThis.innerWidth = 2; globalThis.innerHeight = 1; const K = function () { return new Proxy(function () { }, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : K(), construct: () => K(), apply: () => K() }); };
globalThis.THREE = new Proxy({}, { get: () => class { constructor() { return K(); } } });
const PARIS = process.argv.includes('--paris'); if (PARIS) { ev('paris/city.js'); ev('paris/data/paris-data.js'); ev('paris/data/metro-data.js'); } else { ev('data/city-data.js'); ev('data/coyoacan-data.js'); ev('data/metro-data.js'); } const D = window.CITY;
const life = fs.readFileSync(path.join(root, 'src/life.js'), 'utf8'), a = life.indexOf('  const un = p =>'), b = life.indexOf('  const cellE = new Map()');
const { E, node } = new Function('D', 'LF', life.slice(a, b) + '\nreturn { E, node };')(D, window.CITYCONF ? window.CITYCONF.life : {});
const C = window.CDMX = { scene: { add() { } }, frame: [], state: {}, graph: { E, node } }; ev('src/route.js');
const ui = fs.readFileSync(path.join(root, 'src/ui.js'), 'utf8'), ST = PARIS ? window.CITYCONF.stops : (0, eval)('[' + ui.slice(ui.indexOf('CC.stops || [') + 13, ui.indexOf('\n  ];')) + ']');
if (window.CITYEXTRA) ST.push(...window.CITYEXTRA.stops);
const f = id => ST.find(s => s.id === id), arg = process.argv.slice(2).filter(a => a[0] !== '-'), pairs = arg.length ? [arg] : PARIS ? [['notredame', 'eiffel'], ['notredame', 'louvre'], ['luxembourg', 'concorde'], ['buci', 'eiffel']] : [['casaazul', 'zocalo'], ['casaazul', 'kiosko'], ['zocalo', 'bellas'], ['mviv', 'castillo'], ['casaazul', 'angel'], ['trotsky', 'revolucion'], ['castillo', 'casaazul']];
let t = performance.now(); const h0 = process.memoryUsage().heapUsed;
for (const [x, y] of pairs) { const r = C.findRoute(ST, f(x), f(y)); console.log(`${x} > ${y}:`, r ? Math.round(r.min) + ' min' : 'none', `(${Math.round(performance.now() - t)} ms)`); t = performance.now(); for (const l of r ? r.legs : []) console.log('   ', l.k === 'walk' ? `walk ${l.min} min, ${Math.round(l.m)} m, ${l.via.join(' / ')} -> ${l.to}` : `L${l.line} ${l.from} -> ${l.to}, towards ${l.toward}, ${l.stops} stops, ${l.min} min`); }
console.log('heap', Math.round((process.memoryUsage().heapUsed - h0) / 1e6), 'MB');
