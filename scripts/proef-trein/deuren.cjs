/* eslint-disable */
// node deuren.cjs <type> <uitmap> <van:spoor,tussen:spoor,naar:spoor>: Meerijden, met foto's rond de tussenstop en de stand van de rit
const {chromium}=require('playwright');(async()=>{const[t,map,lijst]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await(await b.newContext({viewport:{width:900,height:640}})).newPage();
p.on('pageerror',e=>console.log('FOUT',e.message));
await p.route(/api\/treinbeeld/,r=>{const m=[...r.request().url().matchAll(/(virm|sng|slt|nsr_flirt|icm|icng|ddz)_[0-9]/g)].pop();return m?r.fulfill({path:__dirname+'/beeld/'+m[0]+'.png',contentType:'image/png'}):r.continue()});
await p.goto('http://localhost:5311/proef.html?stuk=geen');await p.waitForTimeout(3000);
await p.evaluate(async([t,lijst])=>{document.body.innerHTML='<div style="position:fixed;inset:0"><canvas style="width:100%;height:100%"></canvas></div>';
const{ovService}=await import('/src/services/ov/ovService.ts'),{maakBaan}=await import('/src/features/meerijden/baan.ts'),{maakRit3d}=await import('/src/features/meerijden/maakRit3d.ts');
const S=lijst.split(',').map(s=>s.split(':')),baan=maakBaan(await ovService.ritlijn(S.map(([station,spoor])=>({station,spoor}))));const nu=Date.now(),iso=s=>new Date(nu+s*1000).toISOString();
// De tussenstop is over 45 seconden; de tijden ervoor en erna volgen uit de afstand bij 100 km/u.
const tijd=i=>i===0?45-(baan.stops[1]-baan.stops[0])/28:i===1?45:45+(baan.stops[i]-baan.stops[1])/28;
const stops=S.map(([h,spoor],i)=>({halteId:h,halte:h,gepland:iso(tijd(i)),verwacht:iso(tijd(i)),spoor,spoorGewijzigd:false,plek:null}));
const trein={delen:t.split(',').map(beeld=>({beeld,rijtuigen:+beeld.at(-1)})),voorkant:'links'};
window.rit=maakRit3d(document.querySelector('canvas'),{baan,stopmomenten:stops,trein},m=>window.melding=m);rit.zetMoment(Date.parse('2026-06-21T10:00:00Z'),null);window.nul=nu},[t,lijst]);
for(let i=0;i<26;i++){await p.waitForTimeout(3500);const m=await p.evaluate(()=>[Math.round((Date.now()-nul)/1000),melding?.kmPerUur,melding?.station,melding?.volgende?.km]);console.log(m.join(' '));if(m[0]>30)await p.screenshot({path:`${map}/${String(i).padStart(2,'0')}.png`,timeout:60000})}
await b.close()})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)})
