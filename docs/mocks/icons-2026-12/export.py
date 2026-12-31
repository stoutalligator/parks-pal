import scene as S
from PIL import Image
D=S.S
jobs=[('lake-day',S.lake_scene,'Day'),('lake-night',S.lake_scene,'Night'),('arch-day',S.canyon_scene,'Day'),('arch-night',S.canyon_scene,'Night')]
def page(svg,w,h): return f'<!doctype html><meta charset="utf-8"><style>body{{margin:0;overflow:hidden}}svg{{display:block}}</style><body><svg width="{w}" height="{h}" viewBox="{svg[0]}">{S.DEFS}{svg[1]}</svg></body>'
mh=254; mw=mh*S.MW/S.MH
for slug,fn,name in jobs:
    bg=fn(S.PAL[name],name)
    moose=f'<image href="moose.png" x="{196-mw/2}" y="{754-mh}" width="{mw}" height="{mh}" filter="url(#deep)"/>'
    (D/f'final/{slug}.html').write_text(page(('0 0 390 844',bg+moose),390,844).replace('href="moose.png"','href="../moose.png"'),encoding='utf-8')
    # icon: a square of the same scene with the moose close up
    x,y,side=(-20,240,360)
    h=side*.64; w=h*S.MW/S.MH
    S.SUN=(296,276) if slug.startswith('lake') else (38,272)
    icon_bg=fn(S.PAL[name],name); S.SUN=(312,258)
    head=f'<image href="../moose.png" x="{x+side*.045}" y="{y+side*.965-h}" width="{w}" height="{h}" filter="url(#deep)"/>'
    (D/f'final/icon-{slug}.html').write_text(page((f'{x} {y} {side} {side}',icon_bg+head),1024,1024),encoding='utf-8')
