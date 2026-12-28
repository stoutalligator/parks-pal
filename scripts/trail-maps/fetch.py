import json,urllib.request,urllib.parse,time,collections
def get(u,p):
    for k in range(6):
        try:
            d=json.loads(urllib.request.urlopen(u+'?'+urllib.parse.urlencode(p),timeout=100).read())
            if 'features' in d: return d
            raise Exception(str(d)[:200])
        except Exception as e: print('retry',e); time.sleep(6)
    raise SystemExit('failed '+u)
base=dict(geometry='-113.25,37.13,-112.85,37.52',geometryType='esriGeometryEnvelope',inSR=4326,spatialRel='esriSpatialRelIntersects',outFields='*',outSR=4326,f='geojson',where='1=1')
out=[];off=0
while True:
    d=get('https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer/37/query',dict(base,resultOffset=off,resultRecordCount=1000))
    out+=d['features'];off+=len(d['features'])
    if len(d['features'])<1000: break
json.dump(out,open('trails.json','w'))
print(len(out));print(collections.Counter(f['properties'].get('name') for f in out).most_common(90))
r=get('https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/6/query',dict(base,where="gnis_name IN ('North Fork Virgin River','La Verkin Creek','Pine Creek','Virgin River','Timber Creek')"))
json.dump(r['features'],open('river.json','w'));print('river',len(r['features']))
