# ronde.sh uitmap
cd "$(dirname "$0")"
P="window.t=proef.trein;window.D=t.lokaal.vloeren.filter(v=>v.soort=='deur').map(v=>(v.vlak[0][0]+v.vlak[1][0])/2);t.deuren.zet(1);"
timeout 55 node schot.cjs ddz_4 $1 "[[\"ddz\",\"$P proef.kijk([D[1]-5,6,2.4],[D[1]+3,1,1.9])\"]]"
timeout 100 node schot.cjs virm_4 $1 "[[\"virm\",\"$P proef.kijk([D[1]-9,9,2.6],[D[1]+3,0,2.2])\"],[\"balkon\",\"proef.kijk([23,1,2.6],[18,-0.5,2.3])\"],[\"boven\",\"proef.kijk([8.5,0,3.9],[14,0,3.3])\"],[\"onder\",\"proef.kijk([8.5,0,1.9],[14,0,1.3])\"],[\"nacht\",\"proef.zetZon(-10);proef.kijk([D[1]-9,7,3.2],[D[1]+2,1.5,1.2])\"]]"
timeout 55 node schot.cjs sng_3 $1 "[[\"sng\",\"$P proef.kijk([D[1]+1,0.2,2.4],[D[1]+9,0,1.6])\"],[\"sngbuiten\",\"proef.kijk([D[1]-9,7,2.4],[D[1]+3,0,1.9])\"]]"
timeout 55 node schot.cjs icm_3 $1 "[[\"icm\",\"$P proef.kijk([D[1]+3,0.1,2.5],[D[1]+9,0,1.7])\"]]"
python3 plak.py $1/samen.png 3 $1/{ddz,virm,balkon,boven,onder,nacht,sng,sngbuiten,icm}.png
