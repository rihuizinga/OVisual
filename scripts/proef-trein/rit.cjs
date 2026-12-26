/* eslint-disable */
// node rit.cjs <type> <uitmap> [van] [naar] [seconden na vertrek]: Meerijden met een echte rijlijn en een gekozen trein
const {chromium}=require('playwright');(async()=>{const[t,map,a='UT',c='EHV',na='900']=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await(await b.newContext({viewport:{width:900,height:640}})).newPage();
p.on('pageerror',e=>console.log('FOUT',e.message));p.on('console',x=>x.type()==='error'&&console.log(x.text().slice(0,300)));
await p.route(/api\/treinbeeld/,r=>{const m=[...r.request().url().matchAll(/(virm|sng|slt|nsr_flirt|icm|icng|ddz)_[0-9]/g)].pop();return m?r.fulfill({path:__dirname+'/beeld/'+m[0]+'.png',contentType:'image/png'}):r.continue()});
await p.goto('http://localhost:5311/proef.html?stuk=geen');await p.waitForTimeout(3000);
await p.evaluate(async([t,a,c,na])=>{document.body.innerHTML='<div style="position:fixed;inset:0"><canvas style="width:100%;height:100%"></canvas></div>';
const{ovService}=await import('/src/services/ov/ovService.ts'),{maakBaan}=await import('/src/features/meerijden/baan.ts'),{maakRit3d}=await import('/src/features/meerijden/maakRit3d.ts');
const lijn=await ovService.ritlijn([{station:a,spoor:null},{station:c,spoor:null}]);const nu=Date.now(),iso=s=>new Date(nu+s*1000).toISOString();
const stop=(h,s)=>({halteId:h,halte:h,gepland:iso(s),verwacht:iso(s),spoor:null,spoorGewijzigd:false,plek:null});
const trein={delen:t.split(',').map(beeld=>({beeld,rijtuigen:+beeld.at(-1)})),voorkant:'links'};
window.rit=maakRit3d(document.querySelector('canvas'),{baan:maakBaan(lijn),stopmomenten:[stop(a,-na),stop(c,2700-na)],trein},m=>window.melding=m);rit.zetMoment(Date.parse('2026-06-21T10:00:00Z'),null)},[t,a,c,+na]);
await p.waitForTimeout(12000);
for(const u of['naast','raam','voorop','boven']){await p.evaluate(u=>rit.kijkNaar(u),u);await p.waitForTimeout(4000);await p.screenshot({path:`${map}/${u}.png`,timeout:60000})}
await p.evaluate(()=>rit.kijkNaar('raam'));await p.waitForTimeout(8000);await p.screenshot({path:`${map}/raam2.png`,timeout:60000});
console.log(JSON.stringify(await p.evaluate(()=>melding)));await p.evaluate(()=>rit.opruimen());await b.close()})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)})
