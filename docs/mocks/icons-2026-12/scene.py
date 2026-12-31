import pathlib, random, math
from PIL import Image
S=pathlib.Path(__file__).resolve().parent; ROOT=S.parents[2]
MW,MH=Image.open(S/'moose.png').size
W,H=390,844
SUN=(312,258)

def mix(a,b,t):
    a=[int(a[i:i+2],16) for i in (1,3,5)]; b=[int(b[i:i+2],16) for i in (1,3,5)]
    return '#%02x%02x%02x'%tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def path(pts,close=True): return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+('Z' if close else '')
def smooth(pts):
    o=f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(len(pts)-1):
        p0,p1,p2,p3=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
        o+=f'C{p1[0]+(p2[0]-p0[0])/6:.1f} {p1[1]+(p2[1]-p0[1])/6:.1f} {p2[0]-(p3[0]-p1[0])/6:.1f} {p2[1]-(p3[1]-p1[1])/6:.1f} {p2[0]:.1f} {p2[1]:.1f}'
    return o
def sheet(d,c,edge=.35,sh='s'): return f'<path d="{d}" fill="{c}" filter="url(#{sh})" stroke="#fff" stroke-opacity="{edge}" stroke-width="1"/>'
def flat(d,c,o=1): return f'<path d="{d}" fill="{c}" fill-opacity="{o}"/>'
def jag(peaks,base,rnd,rough,depth=4):
    """A ridge through the given peaks, broken up by midpoint displacement."""
    pts=peaks
    for k in range(depth):
        out=[pts[0]]
        for a,b in zip(pts,pts[1:]):
            out+=[((a[0]+b[0])/2+rnd.uniform(-2,2),(a[1]+b[1])/2+rnd.uniform(-1,1)*rough/(1.9**k)),b]
        pts=out
    return pts
def pine(x,y,h,c,rnd,two=True):
    tiers=5; w=h*.42; L=[];R=[]
    for i in range(tiers):
        f=i/tiers; yy=y-h+h*.9*(f+1/tiers); ww=w*(.28+.72*(i+1)/tiers)*rnd.uniform(.9,1.08)
        R+=[(x+ww/2,yy),(x+ww*.2,yy-h*.055)]; L+=[(x-ww/2,yy),(x-ww*.2,yy-h*.055)]
    left=[(x,y-h)]+L[:-1]+[(x,y-h*.1)]
    right=[(x,y-h)]+R[:-1]+[(x,y-h*.1)]
    o=f'<rect x="{x-h*.018:.1f}" y="{y-h*.14:.1f}" width="{h*.036:.1f}" height="{h*.14:.1f}" fill="#5C4028"/>'
    o+=flat(path(left),mix(c,'#FFFFFF',.10 if two else 0))+flat(path(right),mix(c,'#000000',.10 if two else 0))
    return o
def forest(line,n,h,c,rnd,jit=6,sh='s'):
    """Pines standing along a line."""
    def at(x):
        for a,b in zip(line,line[1:]):
            if a[0]<=x<=b[0]: return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0] or 1)
        return line[-1][1]
    trees=[]
    x0,x1=line[0][0],line[-1][0]
    for i in range(n):
        x=x0+(x1-x0)*(i+rnd.uniform(.1,.9))/n
        trees.append((at(x)+rnd.uniform(0,jit),x,h*rnd.uniform(.65,1.3)))
    return f'<g filter="url(#{sh})">'+''.join(pine(x,y,hh,mix(c,'#000000',rnd.uniform(0,.12)),rnd) for y,x,hh in sorted(trees))+'</g>'
def cloud(x,y,s,c,o=1):
    d=f'M{x-30*s} {y}a{9*s} {9*s} 0 0 1 {10*s} {-11*s}a{13*s} {13*s} 0 0 1 {23*s} {-5*s}a{11*s} {11*s} 0 0 1 {19*s} {7*s}a{8*s} {8*s} 0 0 1 {6*s} {9*s}Z'
    return f'<path d="{d}" fill="{c}" fill-opacity="{o}" filter="url(#s)"/>'
def flower(x,y,kind,s,rnd,night):
    stem='#4F6B3E'
    o=f'<path d="M{x} {y}q{rnd.uniform(-2,2)*s} {-6*s} {rnd.uniform(-2,2)*s} {-11*s}" stroke="{stem}" stroke-width="{1.3*s}" fill="none"/>'
    dim=lambda c: mix(c,'#1F3154',.35) if night else c
    if kind=='lupine':
        for i in range(6):
            o+=f'<ellipse cx="{x+(-1)**i*1.6*s*(1-i/8):.1f}" cy="{y-7*s-i*2.3*s:.1f}" rx="{(2.6-i*.3)*s:.1f}" ry="{1.8*s:.1f}" fill="{dim(mix("#6A5C9C","#B9AEDC",i/7))}"/>'
    elif kind=='daisy':
        for k in range(6):
            a=k*math.pi/3; o+=f'<ellipse cx="{x+math.cos(a)*2.6*s:.1f}" cy="{y-11*s+math.sin(a)*2.6*s:.1f}" rx="{2*s:.1f}" ry="{1.5*s:.1f}" fill="{dim("#F7F2E6")}"/>'
        o+=f'<circle cx="{x}" cy="{y-11*s}" r="{1.8*s}" fill="{dim("#E8A93C")}"/>'
    else:
        for i in range(4): o+=f'<path d="M{x} {y-8*s-i*2*s}l{-2.5*s} {-3*s}l{2.5*s} {1*s}l{2.5*s} {-1*s}Z" fill="{dim("#D4603C")}"/>'
    return o
def rock(x,y,w,h,c,rnd):
    top=[(x-w/2,y),(x-w*.36,y-h*.7),(x-w*.05,y-h),(x+w*.3,y-h*.75),(x+w/2,y)]
    return f'<g filter="url(#s)">'+flat(path(top),c)+flat(path([(x-w*.05,y-h),(x+w*.3,y-h*.75),(x+w/2,y),(x+w*.02,y)]),'#000000',.13)+'</g>'

PAL={
 'Day':dict(sky=['#9CCBD6','#AFD6DC','#C6E2E0','#DDEDE0','#F2EDD6'],sun='#F4C24A',cloud='#FBF7EC',far='#A8BFD0',mid='#7F9CB3',midsh='#6B889F',snow='#F7F4EC',ridge='#6F9A8C',wood='#4E7C62',wood2='#3D6A50',water=['#8FC3C9','#A9D3D3'],shore='#B9C98E',meadow='#93AE6C',meadow2='#7F9C5C',path='#E8D3A2',rock='#B9AC98',stars=0,ink='#1C2B13',sub='#8E4F2E'),
 'Night':dict(sky=['#17244A','#1D2E57','#263A66','#314873','#3D567C'],sun='#EFE8D0',cloud='#5A6E94',far='#4A628C',mid='#384D75',midsh='#2C3F63',snow='#C9D3E6',ridge='#2F4C5C',wood='#25423F',wood2='#1C3432',water=['#2F4A70','#3A5880'],shore='#4C6256',meadow='#3B5646',meadow2='#30483B',path='#8D8668',rock='#6C7388',stars=60,ink='#F5F0E8',sub='#F0AE74'),
}

def sky(p,rnd):
    o=f'<rect width="{W}" height="{H}" fill="{p["sky"][0]}"/>'
    for i,c in enumerate(p['sky'][1:]):
        y=150+i*62
        o+=sheet(smooth([(-20,y+rnd.uniform(-10,30)),(90,y+rnd.uniform(-25,10)),(210,y+rnd.uniform(-5,30)),(300,y+rnd.uniform(-25,15)),(410,y+rnd.uniform(-10,20))])+f'V{H}H-20Z',c,.3,'soft')
    for _ in range(p['stars']):
        o+=f'<circle cx="{rnd.uniform(8,382):.0f}" cy="{rnd.uniform(8,330):.0f}" r="{rnd.choice([.7,.9,1.2,1.7])}" fill="#F3EEDB" fill-opacity="{rnd.uniform(.5,1):.2f}"/>'
    x,y=SUN
    for r,a in [(52,.12),(40,.18),(30,.28)]: o+=f'<circle cx="{x}" cy="{y}" r="{r}" fill="{p["sun"]}" fill-opacity="{a}"/>'
    o+=f'<circle cx="{x}" cy="{y}" r="21" fill="{p["sun"]}" filter="url(#s)"/>'
    if p['stars']: o+=''.join(f'<circle cx="{x+dx}" cy="{y+dy}" r="{r}" fill="#D9D2BA"/>' for dx,dy,r in [(-6,-5,4),(7,4,5),(-3,9,2.5)])
    return o

def lake_scene(p,name):
    rnd=random.Random(11); o=sky(p,rnd)
    o+=cloud(70,236,1.15,p['cloud'],.95)+cloud(232,214,.7,p['cloud'],.85)+cloud(372,306,.9,p['cloud'],.9)
    far=jag([(-20,395),(40,330),(95,375),(150,318),(205,372),(262,338),(320,386),(365,344),(410,378)],420,rnd,16)
    o+=sheet(path(far+[(410,520),(-20,520)]),p['far'])
    # the main peaks, each with a shaded face and snow
    peaks=[(-20,452),(52,372),(96,420),(182,288),(246,390),(286,352),(352,436),(410,396)]
    mid=jag(peaks,470,rnd,14)
    o+=sheet(path(mid+[(410,540),(-20,540)]),p['mid'])
    for px,py,dl,dr in [(182,288,70,78),(52,372,34,32),(286,352,36,40)]:
        face=jag([(px,py),(px+dr*.2,py+40),(px-4,py+72),(px+dr*.35,py+118)],0,rnd,9,3)
        o+=flat(path(face+[(px+dr,py+112),(px+dr*.55,py+62)]),p['midsh'])
        h=min(dl,dr)*.82
        snow=[(px,py),(px+h*.34,py+h*.42),(px+h*.62,py+h*.82),(px+h*.36,py+h*.70),(px+h*.24,py+h*1.05),(px+h*.02,py+h*.72),(px-h*.18,py+h*1.0),(px-h*.30,py+h*.66),(px-h*.66,py+h*.86),(px-h*.36,py+h*.44)]
        o+=sheet(path(snow),p['snow'],.6)
        o+=flat(path([(px,py),(px+h*.34,py+h*.42),(px+h*.62,py+h*.82),(px+h*.36,py+h*.70),(px+h*.24,py+h*1.05),(px+h*.02,py+h*.72)]),p['midsh'],.22)
    r1=jag([(-20,448),(60,420),(130,466),(200,474),(270,452),(335,416),(410,438)],0,rnd,9)
    o+=sheet(path(r1+[(410,540),(-20,540)]),p['ridge'])+forest(r1,95,17,p['ridge'],rnd,4,'soft')
    r2=jag([(-20,470),(50,462),(120,494),(205,500),(280,492),(350,462),(410,468)],0,rnd,7)
    o+=sheet(path(r2+[(410,540),(-20,540)]),p['wood'])+forest(r2,60,27,p['wood'],rnd,9)
    # lake, with the peak's reflection and ripples
    o+=sheet(smooth([(-20,510),(80,503),(200,508),(300,502),(410,508)])+'V640H-20Z',p['water'][0])
    o+=flat(path([(112,511),(252,511),(218,540),(198,537),(186,570),(170,540),(148,546)]),p['midsh'],.38)
    o+=flat(path([(160,512),(204,512),(194,530),(184,522),(174,534)]),p['snow'],.45)
    for _ in range(34):
        x,y=rnd.uniform(0,390),rnd.uniform(516,590); w=rnd.uniform(8,30)*(y-480)/90
        o+=f'<path d="M{x:.0f} {y:.0f}h{w:.0f}" stroke="{p["water"][1]}" stroke-width="1.6" stroke-linecap="round"/>'
    o+=f'<g filter="url(#s)"><path d="M58 548q18 7 40 0l-6 6q-14 4-28 0Z" fill="#B4583A"/><path d="M76 548v-8" stroke="#5C4028" stroke-width="1.5"/></g>'
    for a,b,c in [(-20,120,545),(268,410,540)]:
        line=[(a,c-8 if a<0 else c+24),((a+b)/2,c+8),(b,c+26 if a<0 else c-10)]
        o+=sheet(smooth(line)+f'V640H{a}Z',p['wood2'])+forest(line,17,46,p['wood2'],rnd,12)
    o+=sheet(smooth([(-20,578),(70,588),(160,574),(250,590),(330,576),(410,584)])+f'V{H}H-20Z',p['shore'])
    o+=sheet(smooth([(-20,628),(90,610),(190,628),(290,608),(410,624)])+f'V{H}H-20Z',p['meadow'])
    return o+foreground(p,name,rnd)

def canyon_scene(p,name):
    rnd=random.Random(21); night=name=='Night'
    r=lambda c: mix(c,'#1F3154',.52) if night else c
    o=sky(p,rnd)+cloud(70,232,1.1,p['cloud'],.95)+cloud(372,330,.9,p['cloud'],.9)+cloud(226,204,.6,p['cloud'],.8)
    # snowy mountains far off
    far=jag([(-20,452),(34,424),(78,440),(128,398),(170,430),(214,412),(262,446),(318,402),(362,428),(410,414)],0,rnd,12)
    o+=sheet(path(far+[(410,540),(-20,540)]),p['far'])
    for x,y,h in [(128,398,24),(318,402,22),(214,412,15)]:
        o+=sheet(path([(x,y),(x+h*1.15,y+h*.8),(x+h*.55,y+h*.66),(x+h*.25,y+h*.95),(x-h*.1,y+h*.62),(x-h*.45,y+h*.92),(x-h*.62,y+h*.62),(x-h*1.2,y+h*.86)]),p['snow'],.5)
    def butte(x,top,w,base,c):
        t=jag([(x-w/2,top),(x-w*.1,top-4),(x+w/2,top+3)],0,rnd,6,3)
        pts=[(x-w*.95,base),(x-w*.68,base-22),(x-w*.56,top+26),(x-w/2,top)]+t+[(x+w/2,top+3),(x+w*.55,top+30),(x+w*.7,base-24),(x+w,base)]
        out=sheet(path(pts),c)
        for k in (10,22,37):
            out+=flat(path([(x-w*.52,top+k),(x+w*.52,top+k+2),(x+w*.53,top+k+5),(x-w*.53,top+k+3)]),'#7A2E1C',.22)
        return out+flat(path([(x+w*.1,top),(x+w/2,top+3),(x+w*.55,top+30),(x+w*.7,base-24),(x+w,base),(x+w*.25,base)]),'#000000',.14)
    o+=sheet(path(jag([(-20,484),(70,470),(150,492),(250,478),(330,488),(410,468)],0,rnd,8)+[(410,560),(-20,560)]),r('#C98A72'))
    o+=butte(34,404,38,512,r('#B96C50'))+butte(72,446,22,510,r('#C67A5A'))+butte(362,424,46,514,r('#B96C50'))
    o+=sheet(smooth([(-20,500),(60,488),(150,512),(240,500),(330,510),(410,492)])+f'V{H}H-20Z',r('#D39468'))
    # the arch: thick right leg, thin left leg pinched near its foot, lumpy crown
    outer=[(116,548),(126,526),(139,507),(127,490),(116,462),(114,428),(124,396),(142,366),(150,348),(170,338),(188,322),(214,318),(232,326),(250,324),(268,340),(284,366),(294,396),(290,420),(300,440),(297,468),(306,500),(312,526),(330,548)]
    inner=[(262,548),(252,522),(250,498),(256,470),(248,440),(244,412),(230,388),(212,378),(196,388),(178,392),(166,412),(160,438),(164,462),(158,482),(166,498),(152,510),(147,528),(152,548)]
    shape=path(jag(outer,0,rnd,6,3))+' '+path(jag(inner,0,rnd,5,3))
    o+='<g transform="translate(0 -58)">'
    o+=f'<clipPath id="arch"><path d="{shape}" clip-rule="evenodd"/></clipPath>'
    o+=f'<path d="{shape}" fill-rule="evenodd" fill="{r("#C4603A")}" filter="url(#deep)"/>'
    g=''
    for y,t,c,al in [(346,7,'#F2B48A',.45),(366,5,'#8E3A20',.35),(394,11,'#E89468',.45),(424,4,'#8E3A20',.4),(448,13,'#A9482A',.45),(478,6,'#EDA476',.4),(500,9,'#8E3A20',.35),(526,5,'#EDA476',.4)]:
        g+=f'<path d="M100 {y+rnd.uniform(-3,3):.0f}C160 {y-9} 240 {y+10} 340 {y-2}v{t}C240 {y+t+12} 160 {y+t-6} 100 {y+t+2}Z" fill="{r(c)}" fill-opacity="{al}"/>'
    # shade down the right side and under the crown, light on the left shoulder
    g+=f'<path d="M250 324C286 366 296 420 297 468L312 526L330 548H296C284 520 280 470 278 430C276 392 266 356 236 332Z" fill="#3A1408" fill-opacity=".28"/>'
    g+=f'<path d="M244 412C230 388 212 378 196 388L178 392L166 412L160 438L172 414C186 398 214 390 232 404L244 428Z" fill="#3A1408" fill-opacity=".32"/>'
    g+=f'<path d="M116 462C112 420 132 372 170 340L196 322C172 346 140 386 134 430C130 462 138 482 146 500L139 507Z" fill="#FFE3C4" fill-opacity=".30"/>'
    for d in ['M186 326l6 22l-4 14','M270 344l-8 20l4 18','M124 470l10 14','M290 478l-12 16l2 18','M214 320l-3 18']:
        g+=f'<path d="{d}" stroke="#6E2A14" stroke-opacity=".45" stroke-width="1.4" fill="none"/>'
    o+=f'<g clip-path="url(#arch)">{g}</g><path d="{shape}" fill="none" stroke="#FFD9BC" stroke-opacity=".35" stroke-width="1"/>'
    o+='</g>'
    o+=sheet(smooth([(30,566),(78,520),(112,486),(160,494),(200,500),(250,488),(312,484),(350,512),(404,566)])+f'V{H}H30Z',r('#C97E52'),.5)
    # slickrock the arch stands on, in sweeping layers
    o+=sheet(smooth([(-20,556),(60,546),(110,540),(160,550),(220,544),(300,542),(344,546),(410,532)])+f'V{H}H-20Z',r('#DDA06C'),.5)
    o+=sheet(smooth([(-20,590),(80,566),(170,582),(260,570),(340,584),(410,568)])+f'V{H}H-20Z',r('#CE8657'),.45)
    o+=sheet(smooth([(-20,612),(90,604),(180,626),(290,600),(410,610)])+f'V{H}H-20Z',r('#DEA56D'),.45)
    for y in (562,598,630):
        o+=f'<path d="{smooth([(-20,y+8),(90,y-4),(200,y+10),(300,y-2),(410,y+6)])}" stroke="#9A5232" stroke-opacity=".28" stroke-width="2" fill="none"/>'
    def juniper(x,y,s):
        leaf=r('#566E48'); out=f'<g filter="url(#s)"><path d="M{x} {y}q{-4*s} {-10*s} {2*s} {-18*s}" stroke="{r("#6B4A33")}" stroke-width="{4*s}" fill="none"/>'
        for dx,dy,rr in [(-9,-18,9),(3,-24,11),(12,-15,8),(-1,-14,10)]:
            out+=f'<circle cx="{x+dx*s}" cy="{y+dy*s}" r="{rr*s}" fill="{mix(leaf,"#000000",(dx+9)/150)}"/>'
        return out+'</g>'
    o+=juniper(70,590,1.1)+juniper(344,582,1.3)+juniper(100,558,.7)+juniper(318,556,.6)
    def cactus(x,y,h,c):
        return f'<g filter="url(#s)" stroke="{c}" stroke-linecap="round" fill="none"><path d="M{x} {y}v{-h}" stroke-width="{h*.17}"/><path d="M{x} {y-h*.42}h{-h*.22}v{-h*.24}" stroke-width="{h*.12}"/><path d="M{x} {y-h*.56}h{h*.22}v{-h*.22}" stroke-width="{h*.12}"/></g>'
    o+=cactus(34,650,56,r('#5E8456'))+cactus(360,642,44,r('#5E8456'))
    sand=dict(p,meadow=r('#D8A468'),meadow2=r('#B97E4E'),wood2=r('#4F6B45'),rock=r('#B5654A'),path=r('#F0D6A8'))
    o+=sheet(smooth([(-20,656),(100,640),(200,660),(300,642),(410,654)])+f'V{H}H-20Z',sand['meadow'])
    return o+foreground(sand,name,rnd,False)

def foreground(p,name,rnd,trees=True):
    night=name=='Night'
    pa=smooth([(186,618),(168,650),(214,690),(150,740),(176,800),(120,860)])
    pb=smooth([(120+170,860),(268,800),(232,742),(262,688),(206,648),(196,618)])
    o=sheet(pa+'L290 860'+pb[pb.index('C'):]+'Z',p['path'])
    for t in range(40):
        y=rnd.uniform(640,838); x=rnd.uniform(160,250)-(y-640)*.12
        o+=f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{rnd.uniform(1,3.2):.1f}" ry="{rnd.uniform(.8,2):.1f}" fill="#8A7450" fill-opacity=".35"/>'
    o+=sheet(smooth([(-20,708),(50,690),(110,722),(140,790),(100,860)])+'H-20Z',p['meadow2'])
    o+=sheet(smooth([(410,698),(340,688),(292,724),(268,788),(300,860)])+'H410Z',p['meadow2'])
    for x,y,w,h in [(96,700,38,22),(122,712,22,13),(300,668,28,16),(330,742,52,30),(52,800,44,24)]: o+=rock(x,y,w,h,p['rock'],rnd)
    for _ in range(150):
        x,y=rnd.uniform(0,390),rnd.uniform(636,840)
        if 140-(y-640)*.2<x<262: continue
        s=.5+(y-630)/260
        o+=f'<path d="M{x-4*s} {y}l{2*s} {-7*s}l{2*s} {5*s}l{2*s} {-9*s}l{2*s} {11*s}" stroke="{mix(p["meadow"],"#1C2B13",.3)}" stroke-width="{1.2*s}" fill="none"/>'
    clumps=[(28,712,'lupine'),(70,742,'daisy'),(20,790,'paint'),(112,764,'daisy'),(360,706,'paint'),(316,790,'lupine'),(372,768,'daisy'),(286,822,'paint'),(84,828,'lupine'),(352,832,'lupine'),(58,670,'daisy'),(334,660,'lupine')]
    for x,y,k in clumps:
        for _ in range(9): o+=flower(x+rnd.uniform(-20,20),y+rnd.uniform(-10,10),k,.55+(y-640)/300+rnd.uniform(-.1,.1),rnd,night)
    # tall trees framing the edges
    if trees: o+='<g filter="url(#deep)">'+''.join(pine(x,y,h,p['wood2'],rnd) for x,y,h in [(-6,690,250),(34,668,150),(398,676,270),(354,648,140)])+'</g>'
    return o

DEFS='''<defs><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="2.5" dy="3.5" stdDeviation="2.5" flood-color="#0B1520" flood-opacity=".30"/></filter>
<filter id="soft" x="-10%" y="-20%" width="120%" height="140%"><feDropShadow dx="0" dy="-2" stdDeviation="3" flood-color="#0B1520" flood-opacity=".10"/></filter>
<filter id="deep" x="-40%" y="-20%" width="180%" height="140%"><feDropShadow dx="5" dy="7" stdDeviation="5" flood-color="#0B1520" flood-opacity=".38"/></filter></defs>'''

def screen(fn,name):
    p=PAL[name]; o=fn(p,name)
    h=254; w=h*MW/MH; o+=f'<image href="moose.png" x="{196-w/2}" y="{754-h}" width="{w}" height="{h}" filter="url(#deep)"/>'
    o+=f'<text x="195" y="104" class="w" fill="{p["ink"]}">PARKS PAL</text><text x="195" y="134" class="e" fill="{p["sub"]}">NATIONAL PARK TRACKER</text><text x="195" y="160" class="m" fill="{p["ink"]}">Collect memories. Explore more.</text>'
    o+='<g filter="url(#s)"><rect x="66" y="764" width="258" height="50" rx="25" fill="#fff" fill-opacity=".94"/></g><rect x="105" y="776" width="180" height="7" rx="3.5" fill="#E2DAD0"/><rect x="105" y="776" width="120" height="7" rx="3.5" fill="#D4845A"/><text x="195" y="802" class="m" fill="#1C2B13">Preparing your adventure...</text>'
    return f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" class="ph">{DEFS}{o}</svg>'

F=(ROOT/'src/assets/fonts').as_uri()
css=f'''@font-face{{font-family:Z;src:url({F}/ZillaSlab_700Bold.ttf)}}@font-face{{font-family:S;src:url({F}/SourceSans3_600SemiBold.ttf)}}
body{{margin:0;padding:24px;background:#EDEAE4;font-family:S;color:#1C2B13;display:flex;gap:22px}}.ph{{border-radius:40px;box-shadow:0 8px 24px rgba(0,0,0,.2);overflow:hidden}}h2{{font:22px Z;margin:0 0 10px}}
svg text{{text-anchor:middle}}.w{{font:700 46px Z}}.e{{font:600 15px S;letter-spacing:1px}}.m{{font:600 15px S}}'''
cols=[('1. Mountain lake, day',lake_scene,'Day'),('1. Mountain lake, night',lake_scene,'Night'),('2. Red rock arch, day',canyon_scene,'Day'),('2. Red rock arch, night',canyon_scene,'Night')]
# each column is its own page, so filter ids don't collide
for i,(t,fn,n) in enumerate(cols):
    (S/f'c{i}.html').write_text(f'<!doctype html><meta charset="utf-8"><style>{css}body{{padding:0;background:#EDEAE4}}.ph{{border-radius:0;box-shadow:none}}</style><body>{screen(fn,n)}</body>',encoding='utf-8')
