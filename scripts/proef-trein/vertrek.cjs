/* eslint-disable */
// node vertrek.cjs <uitmap> <vast|nadert|geen> [seconden tot vertrek] [seconden kijken]: het echte scherm van Meerijden, Delft naar Den Haag HS.
// De posities zijn hier nagemaakt: `vast` hangt voor Delft met 100 km/u, `nadert` rijdt binnen en gaat op tijd weg, `geen` meldt niets.
const {chromium}=require('playwright');(async()=>{const[map,soort='vast',tot='180',kijk='240']=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await(await b.newContext({viewport:{width:390,height:760}})).newPage();
p.on('pageerror',e=>console.log('FOUT',e.message));
const lijn=await(await fetch('http://localhost:3311/api/ritlijn?stops=DT:1,GV:4')).json();const t0=Date.now()+tot*1000,iso=t=>new Date(t).toISOString();
const punt=i=>lijn.punten[Math.max(0,Math.min(lijn.punten.length-1,Math.round(i)))],[van,naar]=lijn.stops;
function plek(nu){const s=(nu-t0)/1000;if(soort==='vast')return{lat:punt(0)[0]-.0105,lng:punt(0)[1]-.002,snelheid:100};
 if(s<-60){const m=(s+60)*17,i=van*(1+m/600);return i>0?{lat:punt(i)[0],lng:punt(i)[1],snelheid:60}:{lat:punt(0)[0]+(m+600)*.000009,lng:punt(0)[1],snelheid:60}};if(s<0)return{lat:punt(van)[0],lng:punt(van)[1],snelheid:0};
 const[lat,lng]=punt(van+(naar-van)*Math.min(1,s/420));return{lat,lng,snelheid:70}}
await p.route(/api\/treinposities/,r=>r.fulfill({json:soort==='geen'?[]:[{ritnummer:'1',bijgewerkt:iso(Date.now()),...plek(Date.now())}]}));
await p.route(/api\/trein\?/,r=>r.fulfill({json:{delen:[{beeld:'https://vt.ns-mlab.nl/virm_4.png',rijtuigen:4}],voorkant:'links'}}));
await p.route(/api\/treinbeeld/,r=>r.fulfill({path:__dirname+'/beeld/virm_4.png',contentType:'image/png'}));
await p.goto('http://localhost:5311/proef.html?stuk=geen');await p.waitForTimeout(2500);
await p.evaluate(async([a,z])=>{document.body.innerHTML='<div id="hier"></div>';await import('/src/styles/basis.css');
const R=await import('/scripts/proef-trein/scherm.js');const stop=(halteId,halte,t,spoor)=>({halteId,halte,gepland:t,verwacht:t,spoor,spoorGewijzigd:false,plek:null});
R.toon(document.querySelector('#hier'),{soort:'trein',naam:'Intercity',ritnummer:'1',vertrek:stop('DT','Delft',a,'1'),aankomst:stop('GV','Den Haag HS',z,'4'),tussenstops:[]})},[iso(t0),iso(t0+420000)]);
let oud='',n=0;const einde=Date.now()+kijk*1000;while(Date.now()<einde){await p.waitForTimeout(1000);
const x=await p.evaluate(()=>[...document.querySelectorAll('[class*=paneel] p')].map(e=>e.innerText.replace(/\n/g,' ')).join(' | '));
if(x!==oud){oud=x;console.log(Math.round((Date.now()-t0)/1000)+'s',x)}if(n++%60===20)await p.screenshot({path:`${map}/${soort}-${n}.png`,timeout:60000})}
await b.close()})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)});
