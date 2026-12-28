import json,math,heapq,io,base64,urllib.request,urllib.parse,time,numpy as np
from PIL import Image,ImageFilter
F=json.load(open('trails.json'));R=json.load(open('river.json'))
def hv(a,b):
    r=math.radians;x=math.sin(r(b[1]-a[1])/2)**2+math.cos(r(a[1]))*math.cos(r(b[1]))*math.sin(r(b[0]-a[0])/2)**2;return 2*3958.8*math.asin(math.sqrt(x))
def parts(f):
    g=f['geometry'];return [[(round(c[0],6),round(c[1],6)) for c in l] for l in (g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']])]
TR=[(f['properties'].get('name'),l) for f in F for l in parts(f) if len(l)>1]
RV=[l for f in R for l in parts(f) if len(l)>1]
def graph(lines):
    G={}
    def add(a,b):
        if a!=b: d=hv(a,b);G.setdefault(a,{})[b]=d;G.setdefault(b,{})[a]=d
    for l in lines:
        for a,b in zip(l,l[1:]): add(a,b)
    ns=list(G)
    for a in [n for n in ns if len(G[n])==1]:
        c=[n for n in ns if n!=a and n not in G[a] and abs(n[0]-a[0])<.002 and abs(n[1]-a[1])<.002]
        if c:
            b=min(c,key=lambda n:hv(a,n))
            if hv(a,b)<.04: add(a,b)
    return G
def route(G,s,e):
    s=min(G,key=lambda n:hv(n,s));e=min(G,key=lambda n:hv(n,e));Q=[(0,s)];D={s:0};P={}
    while Q:
        d,n=heapq.heappop(Q)
        if n==e: break
        for m,w in G[n].items():
            if d+w<D.get(m,1e9): D[m]=d+w;P[m]=n;heapq.heappush(Q,(d+w,m))
    r=[e]
    while r[-1]!=s: r.append(P[r[-1]])
    return r[::-1]
def chain(names,pts,lines=None):
    G=graph(lines or [l for n,l in TR if n in names]);out=[]
    for a,b in zip(pts,pts[1:]):
        r=route(G,a,b);out+=r if not out else r[1:]
    return out
ln=lambda p:sum(hv(a,b) for a,b in zip(p,p[1:]))
GROTTO=(-112.9513,37.2592)
T={}
T['riverside-walk']=chain(['Riverside Walk'],[(-112.9477,37.2852),(-112.9481,37.2968)])
# Narrows: the paved walk, then up the river until 4.7 miles
rv=chain([],[(-112.9481,37.2968),(-112.9430,37.3420)],RV)
p=T['riverside-walk'][:]
for q in rv:
    if ln(p)>=4.7: break
    p.append(q)
T['narrows']=p
T['angels-landing']=chain(['West Rim Trail','Angels Landing Trail','Footbridge Trail','Access to Grotto Trail','Grotto Trail'],[GROTTO,(-112.9479,37.2693)])
em=['Kayenta Trail','Upper Kayenta Trail','Lower Kayenta Trail','Upper Emerald Pools Trail','Middle Emerald Pools Trail','Lower Emerald Pools Trail','Grotto Trail','Access to Grotto Trail','Footbridge Trail','West Rim Trail','Connector Trail']
T['emerald-pools']=chain(em,[GROTTO,(-112.9602,37.2572),(-112.9628,37.2576),(-112.9662,37.2574),(-112.9628,37.2576),(-112.9593,37.2511)])+chain(em,[(-112.9559,37.2520),GROTTO])
T['canyon-overlook']=chain(['Canyon Overlook Trail'],[(-112.9406,37.2135),(-112.9460,37.2132)])
T['west-rim']=chain(['West Rim Trail','Footbridge Trail','Access to Grotto Trail'],[GROTTO,(-113.0188,37.3790)])
T['observation-point']=chain(['East Mesa Trail','Observation Point Trail'],[(-112.9013,37.2963),(-112.9403,37.2782)])
T['watchman-trail']=chain(['Watchman Trail'],[(-112.9864,37.2014),(-112.9766,37.1995)])
T['kolob-arch']=chain(['La Verkin Creek Trail','Kolob Arch Trail'],[(-113.1913,37.4521),(-113.1524,37.4229)])
OUT={'riverside-walk','narrows','angels-landing','canyon-overlook','west-rim','observation-point','watchman-trail','kolob-arch'}
def get(u,p):
    for k in range(6):
        try:
            b=urllib.request.urlopen(u+'?'+urllib.parse.urlencode(p),timeout=100).read()
            Image.open(io.BytesIO(b)).load();return b
        except Exception as e: print('retry',str(e)[:80]);time.sleep(6)
    raise SystemExit('dem failed')
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
stops=[(0,'#A9BC8F'),(.18,'#C6CDA4'),(.42,'#EAD9B7'),(.7,'#E6C79A'),(1,'#F6EBD3')]
data={}
for k,path in T.items():
    xs=[a for a,b in path];ys=[b for a,b in path];cx=(min(xs)+max(xs))/2;cy=(min(ys)+max(ys))/2;c=math.cos(math.radians(cy))
    W,H=720,600;ar=W/H
    wx=(max(xs)-min(xs))*c;hy=max(ys)-min(ys)
    hy=max(hy*1.22,wx*1.22/ar,.008);wx=hy*ar
    bb=(cx-wx/c/2,cy-hy/2,cx+wx/c/2,cy+hy/2)
    common=dict(bbox=','.join(map(str,bb)),bboxSR=4326,imageSR=4326,size=f'{W},{round(W*(bb[3]-bb[1])/(bb[2]-bb[0]))}',f='image')
    U='https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
    dem=np.asarray(Image.open(io.BytesIO(get(U,dict(common,format='tiff',pixelType='F32'))))).astype(float)*3.28084
    hs=np.asarray(Image.open(io.BytesIO(get(U,dict(common,format='png',renderingRule=json.dumps({'rasterFunction':'Hillshade Multidirectional'}))))).convert('L')).astype(float)/255
    H2,W2=dem.shape
    t=np.clip((dem-np.percentile(dem,2))/(np.percentile(dem,98)-np.percentile(dem,2)+1e-9),0,1)
    img=np.stack([np.interp(t,[s[0] for s in stops],[hexc(s[1])[i] for s in stops]) for i in range(3)],-1)
    sh=np.clip((hs-.35)/.5,0,1);shade=(.62+.42*(.5*sh+.5*np.round(sh*5)/5))[...,None]
    im=Image.fromarray(np.clip(img*np.power(shade,np.array([1.,.97,.93])),0,255).astype('uint8')).filter(ImageFilter.ModeFilter(5)).filter(ImageFilter.SMOOTH)
    im=im.resize((W,H),Image.LANCZOS);b=io.BytesIO();im.save(b,'WEBP',quality=72)
    px=lambda q:((q[0]-bb[0])/(bb[2]-bb[0])*W,(bb[3]-q[1])/(bb[3]-bb[1])*H)
    def d(l):
        o=[px(q) for q in l];return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in o)
    inb=lambda l:any(bb[0]<x<bb[2] and bb[1]<y<bb[3] for x,y in l)
    # samples every ~1/150 of the route
    cum=[0]
    for a,bq in zip(path,path[1:]): cum.append(cum[-1]+hv(a,bq))
    L=cum[-1];S=[]
    for i in range(161):
        s=L*i/160;j=min(max(np.searchsorted(cum,s,'right')-1,0),len(path)-2);f=(s-cum[j])/((cum[j+1]-cum[j]) or 1)
        q=(path[j][0]+(path[j+1][0]-path[j][0])*f,path[j][1]+(path[j+1][1]-path[j][1])*f);x,y=px(q);gy=y*H2/H;gx=x*W2/W
        S.append([s,float(dem[min(max(int(gy),0),H2-1),min(max(int(gx),0),W2-1)]),x,y])
    e=np.array([s[1] for s in S]);e=np.convolve(np.pad(e,3,mode='edge'),np.ones(7)/7,'valid')
    up=down=0;ref=e[0]
    for v in e:
        if v-ref>15: up+=v-ref;ref=v
        elif ref-v>15: down+=ref-v;ref=v
    total=2*L if k in OUT else L
    if k=='watchman-trail': total=2*L+sum(ln(l) for n,l in TR if n=='Watchman Trail' and ln(l)<.5)
    if k=='west-rim': total=L
    mi=(bb[3]-bb[1])*69.0
    data[k]=dict(img='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(),path=d(path),
        loop=[d(l) for n,l in TR if k=='watchman-trail' and n=='Watchman Trail' and ln(l)<.5],other=[d(l) for n,l in TR if inb(l)],river=[d(l) for l in RV if inb(l)],
        s=[[round(s[0],3),round(float(v)),round(float(s[2]),1),round(float(s[3]),1)] for s,v in zip(S,e)],
        oneway=round(L,2),mapped=round(total,1),up=round(float(up)),down=round(float(down)),scale=round(H/mi,1),gap=round(max(hv(a,bq) for a,bq in zip(path,path[1:])),2))
    print(k,'mapped',data[k]['mapped'],'oneway',data[k]['oneway'],'up',data[k]['up'],'down',data[k]['down'],'biggest jump',data[k]['gap'],len(b.getvalue())//1000,'KB')
json.dump(data,open('data.json','w'))
