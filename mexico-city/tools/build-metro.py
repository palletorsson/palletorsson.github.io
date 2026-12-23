"""Metro and Tren Ligero network -> data/metro-data.js. usage: python3 tools/build-metro.py <overpass json>"""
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
    if k not in best or len(s) > len(best[k]['s']): best[k] = dict(id='TL' if k == 'L1' else k, c=r['tags'].get('colour', '#888'), s=s)
L = sorted(best.values(), key=lambda l: l['id'].zfill(3))
with open('data/metro-data.js', 'w') as f:
    f.write('// Metro lines and stations in order: [name, lat, lon]. Map data (c) OpenStreetMap contributors, ODbL 1.0.\nwindow.METRO=[\n' + ',\n'.join(json.dumps(l, ensure_ascii=False, separators=(',', ':')) for l in L) + '\n];\n')
print({l['id']: len(l['s']) for l in L}, 'stations', sum(len(l['s']) for l in L))
