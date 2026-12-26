import pyarrow.parquet as pq,json,math,struct,gzip,collections
# pandkleuren.py stations.json panden.parquet uit.json.gz ; stations.json = [[code,lat,lng],...], panden.parquet uit leesOverture.py
import sys
st=json.load(open(sys.argv[1])); cel=collections.defaultdict(list)
for c,la,lo in st:
    for a in(-1,0,1):
        for b in(-1,0,1): cel[(round(la*100)+a,round(lo*60)+b)].append((la,lo))
def ring(g):
    e='<' if g[0]==1 else '>'; t=struct.unpack(e+'I',g[1:5])[0]
    if t==6: g=g[9:]
    n=struct.unpack(e+'I',g[9:13])[0]; return [struct.unpack(e+'dd',g[13+16*i:29+16*i]) for i in range(n)]
uit=[]
for r in pq.read_table(sys.argv[2]).to_pylist():
    b=r['bbox']; la,lo=(b['ymin']+b['ymax'])/2,(b['xmin']+b['xmax'])/2; k=math.cos(math.radians(la))
    if not any(math.hypot((la-a)*111320,(lo-o)*111320*k)<700 for a,o in cel.get((round(la*100),round(lo*60)),[])): continue
    try: p=ring(r['geometry'])
    except Exception: continue
    x=[(q[0]-lo)*111320*k for q in p]; y=[(q[1]-la)*111320 for q in p]
    A=cx=cy=0
    for i in range(len(p)-1):
        d=x[i]*y[i+1]-x[i+1]*y[i]; A+=d; cx+=(x[i]+x[i+1])*d; cy+=(y[i]+y[i+1])*d
    if abs(A)<20: continue
    cx/=3*A; cy/=3*A
    uit.append([round(la+cy/111320,6),round(lo+cx/(111320*k),6),round(abs(A)/2),r['facade_color'],r['facade_material'],r['roof_color'],r['roof_material']])
print(len(uit)); s=json.dumps(uit,separators=(',',':')).encode(); g=gzip.compress(s,9,mtime=0); print(len(s),len(g)); open(sys.argv[3],'wb').write(g)
for n,la,lo in(('Dt',52.0067,4.3564),('Ut',52.0893,5.1101),('Asd',52.3789,4.9003),('Rtd',51.925,4.4692),('Gvc',52.0808,4.3248),('Dbz',52.0646,5.2822)): print(n,sum(abs(u[0]-la)<.0055 and abs(u[1]-lo)<.009 for u in uit))
