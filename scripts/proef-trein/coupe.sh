# coupe.sh <type> <uitmap> [extra query]: alle soorten bruikbare spullen in de wagon, dichtbij en in gebruik
S=$(cd "$(dirname "$0")" && pwd); mkdir -p "$2"
node "$S/schot.cjs" "$1" "$2" "$(python3 - <<'P'
import json
K="""(()=>{const t=proef.trein,z=window.zoek=(d,n,ok=()=>true)=>{const l=t.bedienbaar.filter(b=>b.id.includes('-'+d+'-')&&!b.id.includes('toilet')).filter(b=>ok(t.naarTrein(b.plek())));return l[Math.min(l.length-1,Math.floor(l.length*n))]};
window.bij=(b,l,o,h,dz=0)=>{if(!b){return 'ontbreekt'}const p=t.naarTrein(b.plek()),k=Math.sign(p.opzij);proef.kijk([p.langs+l,p.opzij-k*o,p.hoogte+h],[p.langs,p.opzij,p.hoogte+dz]);return b.id+' '+p.langs.toFixed(1)+' '+p.hoogte.toFixed(2)+' '+p.opzij.toFixed(2)};
window.aan=(b)=>{b&&b.handelingen()[0]?.doe()}})();"""
def s(n,js): return [n,K+js]
print(json.dumps([
 s("bak","var b=zoek('bak',.4);t=proef.trein;const w=t.standen;aan(b);bij(b,.35,.55,.75)"),
 s("klaptafel","var b=zoek('klaptafel',.4);aan(b);bij(b,-.5,.45,.55)"),
 s("lampje","var b=zoek('leeslampje',.4);aan(b);bij(b,.5,.7,-.5)"),
 s("stopcontact","var b=zoek('stopcontact',.45);aan(b);bij(b,.25,.6,.35)"),
 s("noodrem","var b=zoek('noodrem',.4);bij(b,.35,.8,.05,-.25)"),
 s("hamer","var b=zoek('hamer',.4);bij(b,.3,.8,0)"),
 s("knopin","var b=zoek('deurknop',.4);bij(b,.5,.8,.3)"),
 s("knopuit","var b=proef.trein.bedienbaar.filter(b=>b.id.includes('-deurknop-')&&!b.sta&&proef.trein.naarTrein(b.plek()).opzij>0)[1];bij(b,.7,-1.2,.3)"),
 s("deur","(()=>{const i=t.deurstaten()[1]&&1,d=t.naarTrein(t.deurstaten()[i].plaats),q=t.bedienbaar.filter(b=>b.id.includes('-deurknop-')&&!b.sta).find(b=>{const p=t.naarTrein(b.plek());return p.opzij>0&&Math.abs(p.langs-d.langs)<1.6});aan(q);for(let j=0;j<40;j++)t.ververs(.1,t.deurstaten()[i].plaats);proef.kijk([d.langs-9,7,3.2],[d.langs+3,1.4,2]);return t.deurstaten().map(e=>e.stand).join(' ')})()"),
]))
P
)" "${3:-}"
python3 "$S/plak.py" "$2/samen.png" 3 $(for n in bak klaptafel lampje stopcontact noodrem hamer knopin knopuit deur; do echo "$2/$n.png"; done)
