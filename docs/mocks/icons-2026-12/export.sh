set -e
python export.py
E_="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"; D=$(pwd -W)/final
shot(){ "$E_" --headless=new --disable-gpu --allow-file-access-from-files --hide-scrollbars --force-device-scale-factor=$4 --window-size=$2,$3 --screenshot="$D/$1.png" "file:///$D/$1.html" 2>/dev/null; }
for s in lake-day lake-night arch-day arch-night; do shot $s 500 844 3; shot icon-$s 1024 1100 1; done
python - <<'P'
from PIL import Image, ImageDraw, ImageFont
names=['lake-day','lake-night','arch-day','arch-night']
for n in names:
    Image.open(f'final/{n}.png').crop((0,0,1170,2532)).convert('RGB').save(f'final/{n}.jpg',quality=88,optimize=True)
    Image.open(f'final/icon-{n}.png').crop((0,0,1024,1024)).convert('RGB').save(f'final/icon-{n}.png')
f=ImageFont.truetype('../../../src/assets/fonts/ZillaSlab_700Bold.ttf',30)
s=Image.new('RGB',(4*330+5*30,330+110+150),'#EDEAE4'); d=ImageDraw.Draw(s)
for i,(n,t) in enumerate(zip(names,['Mountain lake','Lake at night','Red rock arch','Arch at night'])):
    im=Image.open(f'final/icon-{n}.png')
    x=30+i*360
    m=Image.new('L',(1024,1024),0); ImageDraw.Draw(m).rounded_rectangle([0,0,1023,1023],228,fill=255)
    for size,y in [(330,30),(120,420)]:
        s.paste(im.resize((size,size),Image.LANCZOS),(x+(330-size)//2,y),m.resize((size,size),Image.LANCZOS))
    d.text((x+165,378),t,fill='#1C2B13',font=f,anchor='mm')
s.save('final/icons-sheet.png')
j=[Image.open(f'final/{n}.jpg').resize((390,844),Image.LANCZOS) for n in names]
c=Image.new('RGB',(4*390+5*20,884),'#EDEAE4')
for i,im in enumerate(j): c.paste(im,(20+i*410,20))
c.save('final/screens-sheet.png')
P
ls -l final/*.jpg
