import sys
from PIL import Image
u=sys.argv[1];k=int(sys.argv[2]);ims=[Image.open(f).convert('RGB') for f in sys.argv[3:]]
w,h=ims[0].size;r=(len(ims)+k-1)//k;B=Image.new('RGB',(w*k,h*r))
for i,m in enumerate(ims):B.paste(m,((i%k)*w,(i//k)*h))
B.save(u)
