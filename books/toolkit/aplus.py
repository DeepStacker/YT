import sys, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F='/Users/deepstacker/WorkSpace/dupcq/YT/books/toolkit/fonts/'; SP=sys.argv[1]
def font(n,s): return ImageFont.truetype(F+n,s)
def page(path,h):
    im=Image.open(path).convert('RGB'); w=int(im.width*h/im.height); return im.resize((w,h),Image.LANCZOS)
def shadowed(canvas, im, xy):
    sh=Image.new('RGBA',(im.width+24,im.height+24),(0,0,0,0)); d=ImageDraw.Draw(sh); d.rectangle([12,12,im.width+12,im.height+12],fill=(0,0,0,90))
    sh=sh.filter(ImageFilter.GaussianBlur(8)); canvas.paste(sh,(xy[0]-6,xy[1]-2),sh); canvas.paste(im,xy)
def build(book, pages, colour, head, sub, tiles):
    P=[sorted(glob.glob(f'{SP}/{book}-pg-*{n:03d}.png'))[0] for n in pages]
    # header 970x600
    c=Image.new('RGB',(970,600),colour); d=ImageDraw.Draw(c)
    d.text((40,40),head,font=font('Fredoka-600.ttf',46),fill='white'); d.text((40,104),sub,font=font('Nunito-700.ttf',24),fill='white')
    xs=[40,350,660]
    for i,(x,p) in enumerate(zip(xs,P[:3])):
        im=page(p,400); shadowed(c,im,(x,170))
    c.save(f'{SP}/{book}-aplus-header-970x600.jpg',quality=92)
    # three 300x300 tiles: crop the top of each page
    for i,(p,label) in enumerate(zip([P[0],P[1],P[3]],tiles)):
        im=Image.open(p).convert('RGB'); w=im.width; crop=im.crop((0,int(im.height*0.05),w,int(im.height*0.05)+w)).resize((300,300),Image.LANCZOS)
        crop.save(f'{SP}/{book}-aplus-tile{i+1}-300.jpg',quality=92)
build('first-how-to-draw',[8,9,12,109],(255,140,66),'Draw it in 3 simple steps','50 things kids 3-5 love: animals, food, vehicles and more',['Big, simple steps','Trace it, then draw it','A certificate at the end'])
build('how-to-draw-dinosaurs-dragons',[14,15,104,107],(58,134,90),'Roar-some drawing in 5 easy steps','48 dinosaurs, dragons and friendly monsters for ages 4-8',['5 easy steps','Trace it, then draw it','Your Roar-some certificate'])
print('ok')
