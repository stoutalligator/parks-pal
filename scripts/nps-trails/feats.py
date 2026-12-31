import json,sys,urllib.request,urllib.parse,time
code,bb=sys.argv[1],sys.argv[2]
f=f'["name"]({bb});'
q='[out:json][timeout:180];('+''.join(f'nwr{t}{f}' for t in ['["natural"]','["waterway"="waterfall"]','["tourism"]','["amenity"]','["building"]','["highway"="trailhead"]','["place"]','["mountain_pass"]','["historic"]','["man_made"]'])+f'nwr["highway"="trailhead"]({bb});nwr["information"="trailhead"]({bb}););out geom;'
for k in range(4):
    try:
        d=json.load(urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter',data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'trail-research'}),timeout=240));break
    except Exception as e: print(e);time.sleep(20)
out=[]
for e in d['elements']:
    t=e.get('tags',{})
    if e['type']=='node': pts=[(e['lat'],e['lon'])]
    elif e['type']=='way': pts=[(p['lat'],p['lon']) for p in e.get('geometry',[])]
    else: pts=[(p['lat'],p['lon']) for m in e.get('members',[]) for p in m.get('geometry',[])]
    if pts: out.append({'n':t.get('name',''),'k':','.join(f'{a}={t[a]}' for a in ('natural','waterway','tourism','amenity','highway','information','building') if a in t),'p':pts})
json.dump(out,open(code+'.feats.json','w',encoding='utf-8'))
print(code,len(out))
