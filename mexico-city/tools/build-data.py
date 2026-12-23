"""Turns raw OpenStreetMap JSON into data/city-data.js for the voxel city.

usage: python3 tools/build-data.py <folder with bw.json be.json r.json l.json>
       python3 tools/build-data.py <folder with b.json r.json l.json> tools/regions/coyoacan.json   (an extra neighbourhood)
       python3 tools/build-data.py <folder> tools/cities/paris.json   (another city, with its own origin)

World frame: origin = Zocalo flagpole, 1 unit = 1 m, x = "grid east", z = "grid south".
The frame is turned ROT degrees so the Centro Historico street grid is axis aligned.
Map data (c) OpenStreetMap contributors, ODbL.
"""
import json, math, sys, os, collections
SRC = sys.argv[1]
REG = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None  # each neighbourhood is turned to suit its own streets
BASE = bool(REG and REG.get('base'))
LAT0, LON0 = (REG['lat'], REG['lon']) if BASE else (19.43261, -99.13321)
ROT = math.radians(REG['rot'] if REG else 8.0)
MX, MY = 111320 * math.cos(math.radians(LAT0)), 111200 if BASE else 110650
E0, N0, WX, WZ = 0, 0, 0, 0
if REG: E0, N0, WX, WZ = (REG['lon'] - LON0) * MX, (REG['lat'] - LAT0) * MY, REG['wx'], REG['wz']
C, S = math.cos(ROT), math.sin(ROT)
Q = 5  # stored integers are 1/Q metre

def xz(p):
    e, n = (p['lon'] - LON0) * MX - E0, (p['lat'] - LAT0) * MY - N0
    return (WX + e * C - n * S, WZ - (e * S + n * C))
def pack(pts):
    out, px, pz = [], 0, 0
    for x, z in pts:
        a, b = round(x * Q), round(z * Q)
        if out and a == px and b == pz: continue
        out += [a - px, b - pz]; px, pz = a, b
    return out
def load(n):
    if not os.path.exists(os.path.join(SRC, n)) or open(os.path.join(SRC, n)).read(1) != '{': print('missing', n); return []
    with open(os.path.join(SRC, n)) as f: return json.load(f)['elements']
def num(s):
    try: return float(str(s).split(';')[0].split()[0].replace(',', '.'))
    except Exception: return 0
def area(p): return abs(sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p)))) / 2
def simplify(p, eps):
    if len(p) < 3: return p
    (ax, az), (bx, bz) = p[0], p[-1]
    L = math.hypot(bx - ax, bz - az); best, k = 0, 0
    for i in range(1, len(p) - 1):
        x, z = p[i]
        d = abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / L if L > 1e-6 else math.hypot(x - ax, z - az)
        if d > best: best, k = d, i
    return simplify(p[:k + 1], eps)[:-1] + simplify(p[k:], eps) if best > eps else [p[0], p[-1]]
def rings(e, role='outer'):
    if e['type'] == 'way': return [[xz(g) for g in e.get('geometry', []) if g]] if role == 'outer' else []
    segs = [[(g['lon'], g['lat']) for g in m['geometry'] if g] for m in e.get('members', []) if m.get('role') == role and m.get('geometry')]
    out = []
    while segs:
        r = segs.pop()
        go = True
        while r[0] != r[-1] and go:
            go = False
            for i, s in enumerate(segs):
                if s[0] == r[-1]: r += s[1:]
                elif s[-1] == r[-1]: r += s[::-1][1:]
                else: continue
                segs.pop(i); go = True; break
        out.append([xz({'lon': a, 'lat': b}) for a, b in r])
    return out

# ---- roads, split at junctions -------------------------------------------------
CLS = dict(motorway=0, trunk=0, primary=1, secondary=2, tertiary=3, residential=4, unclassified=4,
           living_street=5, pedestrian=6, service=7, footway=8, path=8, steps=8, cycleway=8, busway=2)
LANES = {0: 3, 1: 4, 2: 3, 3: 2, 4: 2, 5: 2}
raw, use = [], collections.Counter()
plazas = []
for e in load('r.json'):
    t = e['tags']; h = t['highway'].replace('_link', '')
    if h not in CLS or t.get('tunnel') in ('yes', 'building_passage') or num(t.get('layer', 0)) < 0 or t.get('indoor') == 'yes': continue
    if t.get('area') == 'yes':
        plazas.append([xz(g) for g in e['geometry']]); continue
    if h == 'footway' and t.get('footway') in ('sidewalk', 'crossing'): continue
    if h == 'service' and t.get('service') in ('parking_aisle', 'drive-through'): continue
    raw.append((e, CLS[h], t))
    for i, n in enumerate(e['nodes']): use[n] += 1 if 0 < i < len(e['nodes']) - 1 else 1
drv = collections.Counter()
for e, c, t in raw:
    if c <= 5:
        for i, n in enumerate(e['nodes']): drv[n] += 2 if 0 < i < len(e['nodes']) - 1 else 1
shut = {e['id'] for e in load(REG['gates']) if e['tags'].get('access') in ('private', 'no') and e['tags'].get('foot') not in ('yes', 'permissive', 'designated')} if REG and REG.get('gates') else set()  # locked gates
names, roads = [''], []
for e, c, t in raw:
    lanes = int(num(t.get('lanes', 0))) or LANES.get(c, 0)
    if '_link' in t['highway']: lanes = min(lanes, 2)
    one = t.get('oneway') in ('yes', '1', 'true') or c == 0
    if t.get('oneway') == '-1': one = True; e['nodes'].reverse(); e['geometry'].reverse()
    if t['highway'] == 'busway': lanes = 2
    w = lanes * 3.2 + (2.0 if c in (3, 4) else 0) if c <= 4 else {5: 6, 6: 9, 7: 4, 8: 2.4}[c]
    if c == 4 and t.get('surface') in ('sett', 'cobblestone', 'unhewn_cobblestone', 'paving_stones'): c = 5
    if num(t.get('width', 0)): w = min(30, num(t['width'])) if c >= 5 else w
    nm = t.get('name', '')
    if nm and nm not in names: names.append(nm)
    ni = names.index(nm)
    ns, g = e['nodes'], [xz(p) for p in e['geometry']]
    a = 0
    for i in range(1, len(ns)):
        if i == len(ns) - 1 or (c <= 5 and drv[ns[i]] > 2):
            seg = simplify(g[a:i + 1], .35)
            roads.append([c, round(w * 10), lanes, int(one), ni, int(drv[ns[a]] > 2), int(drv[ns[i]] > 2), pack(seg)])
            if REG and REG.get('gates') and (t.get('access') in ('private', 'no') and t.get('foot') not in ('yes', 'permissive', 'designated') or shut.intersection(ns[a:i + 1])): roads[-1].append(1)  # directions keep out
            a = i
# ---- buildings -----------------------------------------------------------------
HINT = ['', 'church', 'hotel', 'office', 'house', 'commercial', 'tower']
blds, seen, bname = [], set(), []
for f in (REG.get('files', ['b.json']) if REG else ('bw.json', 'be.json')):
    for e in load(f):
        k = (e['type'], e['id'])
        if k in seen: continue
        seen.add(k); t = e['tags']
        if t.get('building') in ('roof', 'no', 'construction') or num(t.get('min_level', 0)) > 0: continue
        if BASE and (t.get('building:levels') == '0' or t.get('location') == 'underground' or num(t.get('layer', 0)) < 0): continue
        lev = num(t.get('building:levels', 0)); h = num(t.get('height', 0)) or (round(4 + lev * 3.1) + 3 if BASE and lev else lev * 3.9)
        b = t.get('building', '')
        hint = 1 if b in ('church', 'cathedral', 'chapel') or t.get('amenity') == 'place_of_worship' else 2 if t.get('tourism') == 'hotel' else 3 if b == 'office' else 4 if b in ('house', 'detached') else 5 if b in ('commercial', 'retail') else 0
        for r in rings(e):
            if len(r) < 4: continue
            r = r[:-1] if r[0] == r[-1] else r
            s = simplify(r + [r[0]], .3)[:-1]
            if len(s) < 3 or area(s) < 14: continue
            holes = [pack(q[:-1]) for q in rings(e, 'inner') if len(q) > 3]
            ni = 0
            if t.get('name'):
                bname.append(t['name']); ni = len(bname)
            blds.append([round(h), hint, ni, pack(s)] + holes)
# ---- ground areas ---------------------------------------------------------------
areas, trees, metro, info = [], [], [], []
def inside(p, r):
    c = False
    for i in range(len(r)):
        (x1, y1), (x2, y2) = r[i - 1], r[i]
        if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1: c = not c
    return c
def add(kind, r, holes=()):
    q = simplify(r, .5)
    if len(q) > 3 and area(q) > 20: areas.append([kind, pack(q[:-1] if q[0] == q[-1] else q)] + [pack(simplify(h, .5)[:-1]) for h in holes if len(h) > 4 and area(h) > 12 and inside(h[0], r)])
order = []
for e in [e for f in ['l.json'] + (REG.get('extra', []) if REG else []) for e in load(f)]:
    t = e['tags']
    if e['type'] == 'node':
        x, z = xz(e)
        if t.get('natural') == 'tree': trees += [round(x), round(z)]
        elif t.get('railway') == 'subway_entrance': metro += [round(x), round(z)]
        continue
    if t.get('building'): continue
    k = None
    if t.get('natural') == 'water' or t.get('amenity') == 'fountain': k = 5
    elif t.get('natural') in ('wood',) or t.get('landuse') == 'forest': k = 2
    elif t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('grass', 'recreation_ground') or t.get('natural') in ('grassland', 'scrub'): k = 1
    elif t.get('leisure') in ('pitch', 'playground'): k = 3
    elif t.get('place') == 'square' or t.get('area:highway'): k = 4
    elif REG and REG.get('campus') and t.get('amenity') in ('university', 'school'): k = 1  # grounds stay open: no invented houses on them
    if k is None: continue
    for r in rings(e):
        if len(r) > 3: order.append((k, area(r), r, rings(e, 'inner') if e['type'] == 'relation' else []))
for p in plazas: order.append((4, area(p), p, []))
if REG and REG.get('trees'):
    for e in load(REG['trees']): x, z = xz(e); trees += [round(x), round(z)]
rank = {2: 0, 1: 0, 4: 1, 3: 2, 5: 3}
for k, a, r, hl in sorted(order, key=lambda o: (rank[o[0]], -o[1])): add(k, r, hl)

J = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
out = REG.get('out') if BASE else 'data/%s-data.js' % (REG['id'] if REG else 'city')
if BASE: REG_BOX = REG; REG = None
with open(out, 'w') as f:
    f.write('// Generated by tools/build-data.py. Map data (c) OpenStreetMap contributors, ODbL 1.0.\n')
    f.write('// Coordinates are delta-coded integers, 1/%d m.\n' % Q)
    f.write('(function(P){const C=window.CITY,n=C.names.length,b=C.bnames.length;P.roads.forEach(r=>r[4]+=n);P.buildings.forEach(q=>{if(q[2])q[2]+=b});for(const k of["names","bnames","trees","metro","roads","areas","buildings"])for(const v of P[k])C[k].push(v);(C.regions||(C.regions=[])).push(P.region)})({\n' if REG else 'window.CITY={q:%d,rot:%g,\n' % (Q, REG_BOX['rot'] if BASE else 8))
    if BASE:
        a, b, c, d = REG_BOX['bbox']
        f.write('lat0:%s,lon0:%s,base:%s,\n' % (LAT0, LON0, J(dict(rot=REG_BOX['rot'], wx=0, wz=0, e=[round((b - LON0) * MX), round((d - LON0) * MX)], n=[round((a - LAT0) * MY), round((c - LAT0) * MY)]))))
    if REG:
        a, b, c, d = REG['bbox']  # south west north east -> local metres around the region centre
        f.write('region:%s,\n' % J(dict(id=REG['id'], rot=REG['rot'], wx=WX, wz=WZ, e0=round(E0, 1), n0=round(N0, 1), e=[round((b - LON0) * MX - E0), round((d - LON0) * MX - E0)], n=[round((a - LAT0) * MY - N0), round((c - LAT0) * MY - N0)])))
    f.write('names:%s,\nbnames:%s,\ntrees:%s,\nmetro:%s,\n' % (J(names), J(bname), J(trees), J(metro)))
    for n, v in (('roads', roads), ('areas', areas), ('buildings', blds)): f.write(n + ':[\n' + ',\n'.join(map(J, v)) + '\n],\n')
    f.write('});\n' if REG else '};\n')
print(out, 'roads', len(roads), 'buildings', len(blds), 'areas', len(areas), 'trees', len(trees)//2, 'metro', len(metro)//2, 'KB', os.path.getsize(out)//1024)
