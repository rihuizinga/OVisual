# wc.sh <type> <uitmap> : 7 beelden rond toilet 0
S=$(dirname "$0"); mkdir -p $2
K="const t=proef.trein,k=t.toiletten[0];const d=t.naarTrein(k.voorDeur()),b=t.naarTrein(k.binnen());"
node $S/schot.cjs $1 $2 "$(python3 - "$K" <<'P'
import json,sys
K=sys.argv[1]
print(json.dumps([
["gang",K+"proef.kijk([d.langs-1.3,-1.0,d.hoogte+1.6],[d.langs+.2,.2,d.hoogte+1.55]);null"],
["open",K+"k.openVanBuiten();proef.kijk([d.langs-.35,-1.15,d.hoogte+1.65],[d.langs+.25,.9,d.hoogte+.9]);null"],
["binnen",K+"k.zeep();k.kraan();k.gooiWeg();proef.kijk([b.langs-.3,b.opzij-.25,d.hoogte+1.7],[b.langs+.5,1.3,d.hoogte+.75]);null"],
["pot",K+"(()=>{const w=t.bedienbaar.find(x=>x.id.endsWith('0-deksel'));t.ververs(0.01,k.binnen());w.handelingen()[0]?.doe()})();k.spoel();k.pakPapier();proef.kijk([b.langs-.45,b.opzij-.1,d.hoogte+1.75],[b.langs+1.1,b.opzij+.1,d.hoogte+.4]);null"],
["wand",K+"proef.kijk([b.langs-.3,b.opzij,d.hoogte+1.6],[b.langs+1,b.opzij+.1,d.hoogte+1.45]);null"],
["droger",K+"k.droog();t.bedienbaar.find(x=>x.id.endsWith('0-verschoontafel'))?.handelingen()[0]?.doe();proef.kijk([b.langs+.35,b.opzij-.3,d.hoogte+1.6],[b.langs-.45,b.opzij+.35,d.hoogte+1]);null"],
["bezet",K+"k.neemIn('proef');k.sluit();for(let i=0;i<30;i++)t.ververs(.1,k.binnen());k.zetSlot(true);t.ververs(.1,k.binnen());proef.kijk([d.langs-.3,-1.1,d.hoogte+1.6],[d.langs,.45,d.hoogte+1.75]);null"],
]))
P
)"
python3 $S/plak.py $2/samen.png 3 $2/gang.png $2/open.png $2/binnen.png $2/pot.png $2/droger.png $2/bezet.png $2/wand.png
