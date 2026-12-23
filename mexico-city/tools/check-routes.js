/* Runs the route finder outside the browser. usage: node tools/check-routes.js [from to ...] */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), ev = f => (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
globalThis.window = globalThis; const K = function () { return new Proxy(function () { }, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : K(), construct: () => K(), apply: () => K() }); };
globalThis.THREE = new Proxy({}, { get: () => class { constructor() { return K(); } } });
ev('data/city-data.js'); ev('data/coyoacan-data.js'); ev('data/metro-data.js'); const D = window.CITY;
const life = fs.readFileSync(path.join(root, 'src/life.js'), 'utf8'), a = life.indexOf('  const un = p =>'), b = life.indexOf('  const cellE = new Map()');
const { E, node } = new Function('D', life.slice(a, b) + '\nreturn { E, node };')(D);
const C = window.CDMX = { scene: { add() { } }, frame: [], state: {}, graph: { E, node } }; ev('src/route.js');
const ui = fs.readFileSync(path.join(root, 'src/ui.js'), 'utf8'), ST = (0, eval)('[' + ui.slice(ui.indexOf('const ST = [') + 12, ui.indexOf('\n  ];')) + ']');
const f = id => ST.find(s => s.id === id), arg = process.argv.slice(2), pairs = arg.length ? [arg] : [['casaazul', 'zocalo'], ['casaazul', 'kiosko'], ['zocalo', 'bellas'], ['mviv', 'castillo'], ['casaazul', 'angel'], ['trotsky', 'revolucion'], ['castillo', 'casaazul']];
let t = performance.now(); const h0 = process.memoryUsage().heapUsed;
for (const [x, y] of pairs) { const r = C.findRoute(ST, f(x), f(y)); console.log(`${x} > ${y}:`, r ? Math.round(r.min) + ' min' : 'none', `(${Math.round(performance.now() - t)} ms)`); t = performance.now(); for (const l of r ? r.legs : []) console.log('   ', l.k === 'walk' ? `walk ${l.min} min, ${Math.round(l.m)} m, ${l.via.join(' / ')} -> ${l.to}` : `L${l.line} ${l.from} -> ${l.to}, towards ${l.toward}, ${l.stops} stops, ${l.min} min`); }
console.log('heap', Math.round((process.memoryUsage().heapUsed - h0) / 1e6), 'MB');
