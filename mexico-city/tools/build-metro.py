"""Metro network -> data/metro-data.js. usage: python3 tools/build-metro.py <overpass json> [output file]"""
import json, re, sys
D = json.load(open(sys.argv[1]))['elements']; N = {e['id']: e for e in D if e['type'] == 'node'}; best = {}
for r in D:
    if r['type'] != 'relation': continue
    s = []
    for m in r['members']:
        n = N.get(m['ref'])
        if m['type'] == 'node' and m['role'].startswith('stop') and n and n.get('tags', {}).get('name'):
            nm = re.sub(r'\s*\(L[ií]nea.*?\)', '', n['tags']['name']).strip()
            if not s or s[-1][0] != nm: s.append([nm, round(n['lat'], 5), round(n['lon'], 5)])
    k = r['tags'].get('ref')
    if k not in best or len(s) > len(best[k]['s']): best[k] = dict(id={'L1': 'TL', 'A': 'RER A', 'C': 'RER C'}.get(k, k) if r['tags'].get('route') == 'train' or k == 'L1' else k, c=r['tags'].get('colour', '#888'), s=s)
# RER C forks at Champ de Mars: join the riverside half to the Versailles branch, as trains run
def variant(text):
    for r in D:
        if r['type'] == 'relation' and text in r['tags'].get('name', ''): return [[re.sub(r'\s*\(L[ií]nea.*?\)', '', N[m['ref']]['tags']['name']).strip(), round(N[m['ref']]['lat'], 5), round(N[m['ref']]['lon'], 5)] for m in r['members'] if m['type'] == 'node' and m['role'].startswith('stop') and N.get(m['ref'], {}).get('tags', {}).get('name')]
    return []
A, B = variant('PC - Choisy-le-Roi'), variant('C5 - Champ de Mars')
if A and B and 'C' in best: best['C']['s'] = A + [q for q in B if q[0] != A[-1][0]]
L = sorted(best.values(), key=lambda l: l['id'].zfill(3))
with open(sys.argv[2] if len(sys.argv) > 2 else 'data/metro-data.js', 'w') as f:
    f.write('// Metro lines and stations in order: [name, lat, lon]. Map data (c) OpenStreetMap contributors, ODbL 1.0.\nwindow.METRO=[\n' + ',\n'.join(json.dumps(l, ensure_ascii=False, separators=(',', ':')) for l in L) + '\n];\n')
print({l['id']: len(l['s']) for l in L}, 'stations', sum(len(l['s']) for l in L))
