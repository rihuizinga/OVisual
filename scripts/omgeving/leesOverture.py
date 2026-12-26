# Leest uit Overture alleen de panden in Nederland met een vastgelegde kleur, materiaal of naam.
import re,sys,time,requests,pyarrow as pa,pyarrow.parquet as pq,concurrent.futures as cf,threading
H='https://overturemaps-us-west-2.s3.amazonaws.com/'
thema,uit=sys.argv[1],sys.argv[2]
kolommen=sys.argv[3].split(',')
r=requests.get(H+f'?list-type=2&prefix=release/2026-12-16.0/{thema}/&max-keys=1000',timeout=60)
bestanden=re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)',r.text)
lok=threading.local()
class Ver:
    def __init__(s,k,n): s.k,s.n,s.p,s.closed=k,n,0,False
    def readable(s): return True
    def seekable(s): return True
    def writable(s): return False
    def tell(s): return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def close(s): pass
    def flush(s): pass
    def read(s,n=-1):
        if n is None or n<0: n=s.n-s.p
        if n==0: return b''
        for i in range(5):
            try:
                ses=getattr(lok,'s',None) or requests.Session(); lok.s=ses
                b=ses.get(H+s.k,headers={'Range':f'bytes={s.p}-{s.p+n-1}'},timeout=60)
                if b.status_code==206: s.p+=len(b.content); return b.content
            except requests.RequestException: pass
            time.sleep(1+i)
        raise OSError('leest niet')
W,O,Z,N=3.3,7.25,50.7,53.6
def doe(b):
    k,n=b; f=pq.ParquetFile(pa.PythonFile(Ver(k,int(n)),'r')); md=f.metadata; ix={md.schema.column(i).path:i for i in range(md.num_columns)}
    g=[]
    for i in range(md.num_row_groups):
        s=lambda c:md.row_group(i).column(ix[c]).statistics
        if s('bbox.xmin').max>=W and s('bbox.xmin').min<=O and s('bbox.ymin').max>=Z and s('bbox.ymin').min<=N: g.append(i)
    return (k,int(n),g)
with cf.ThreadPoolExecutor(8) as ex: L=[x for x in ex.map(doe,bestanden) if x[2]]
print(len(bestanden),'bestanden,',len(L),'raak, groepen',sum(len(x[2]) for x in L),flush=True)
import pyarrow.compute as pc
def lees(x):
    k,n,g=x; f=pq.ParquetFile(pa.PythonFile(Ver(k,n),'r')); out=[]
    for i in g:
        t=f.read_row_group(i,columns=kolommen+['bbox'])
        bb=t['bbox'].combine_chunks(); x0,y0=bb.field('xmin'),bb.field('ymin')
        m=pc.and_(pc.and_(pc.greater(x0,W),pc.less(x0,O)),pc.and_(pc.greater(y0,Z),pc.less(y0,N)))
        if len(sys.argv)>4:
            e=None
            for c in sys.argv[4].split(','):
                v=pc.is_valid(t[c]); e=v if e is None else pc.or_(e,v)
            m=pc.and_(m,e.combine_chunks() if hasattr(e,'combine_chunks') else e)
        out.append(t.filter(m))
    return out
T=[]
with cf.ThreadPoolExecutor(4) as ex:
    for o in ex.map(lees,L): T+=o; print(sum(len(t) for t in T),flush=True)
pq.write_table(pa.concat_tables(T),uit)
