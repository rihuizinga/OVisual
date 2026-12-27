import sys
from PIL import Image,ImageDraw
B,o,*f=sys.argv[1:]
B=B.rstrip('/')+'/'
im=[Image.open(B+x+'.png').convert('RGB') for x in f]
h=800; im=[i.resize((max(1,int(i.width*h/i.height)),h)) for i in im]
W=sum(i.width+6 for i in im); c=Image.new('RGB',(W,h+16),'white'); x=0; d=ImageDraw.Draw(c)
for i,n in zip(im,f): c.paste(i,(x,16)); d.text((x,2),n,fill='black'); x+=i.width+6
c.save(o)
