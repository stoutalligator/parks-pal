"""Point-to-point hikes: trailhead and destination looked up in OSM places, snapped to the measured network."""
import json,math,re
def load(code):
    F=json.load(open(code+'.feats.json',encoding='utf-8'))
    N=json.load(open(code+'.network.json',encoding='utf-8'))
    road=re.compile(r'\b(Road|Drive|Highway|Street|Avenue|Boulevard|Lane)\b')
    V=[(q[1],q[0]) for c in N if not road.search(c['n'] or '') for q in c['line']]
    cells={}
    for v in V: cells.setdefault((int(v[0]/.01),int(v[1]/.01)),[]).append(v)
    also=sorted({c['n'] for c in N if c['n'] and re.search(r'(?i)trail|walk|loop|path|route',c['n'])})
    return F,cells,also
def mi(a,b): return math.hypot((a[0]-b[0])*69,(a[1]-b[1])*69*math.cos(math.radians(a[0])))
def snap(cells,pts):
    best=(9e9,None)
    for p in pts[::max(1,len(pts)//400)]:
        i,j=int(p[0]/.01),int(p[1]/.01)
        for di in (-1,0,1):
            for dj in (-1,0,1):
                for v in cells.get((i+di,j+dj),()):
                    d=mi(p,v)
                    if d<best[0]: best=(d,v)
    return best
def find(F,pattern,kinds=None,near=None):
    hit=[f for f in F if re.search(pattern,f['n'],re.I) and (not kinds or re.search(kinds,f['k']))]
    if near: hit.sort(key=lambda f:mi(near,f['p'][0]))
    return hit
