/* eslint-disable */
// node haperingen.cjs [spoor]: rijdt op gewone snelheid mee en meldt elke stap die meer dan 50 ms rekenwerk kost (tekenen telt niet mee: hier is geen grafische kaart)
const {chromium}=require('playwright');(async()=>{const[spoor='1']=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await(await b.newContext({viewport:{width:160,height:120}})).newPage();
p.on('pageerror',e=>console.log('FOUT',e.message));p.on('console',m=>/omroep|HAPERT/.test(m.text())&&console.log(m.text().slice(0,300)));
await p.route(/api\/treinbeeld/,r=>{const m=[...r.request().url().matchAll(/(virm|sng|slt|nsr_flirt|icm|icng|ddz)_[0-9]/g)].pop();return m&&require('fs').existsSync(__dirname+'/beeld/'+m[0]+'.png')?r.fulfill({path:__dirname+'/beeld/'+m[0]+'.png',contentType:'image/png'}):r.continue()});
await p.goto(`http://localhost:5311/proef.html?stuk=meereis&stil&spoor=${spoor}&over=110`);await p.waitForFunction(()=>window.reis,null,{timeout:120000});
for(let k=0;k<120;k++){const klaar=await p.evaluate(()=>{reis.spoel(3);const t=reis.halte().treinen.mijn();return t&&t.nog<8&&!!reis.straks()});if(klaar)break;await p.waitForTimeout(1500)}
await p.evaluate(()=>{const r=toneel.renderer,teken=r.render.bind(r);let getekend=0;r.render=(...a)=>{const t=performance.now();teken(...a);getekend+=performance.now()-t};
window.meting={stappen:0,som:0,lang:[],eind:false};let vorige=performance.now();
const uit=()=>{const nu=performance.now(),sec=Math.min(.1,(nu-vorige)/1000);vorige=nu;getekend=0;const waar=reis.onderweg()?'nog '+Math.round(reis.onderweg().nogMeters()):reis.halte().code+' '+Math.round(reis.halte().treinen.mijn()?.langs??0);const t=performance.now();reis.stap(sec);const ms=performance.now()-t-getekend;meting.stappen++;meting.som+=ms;if(ms>50){meting.lang.push([waar,Math.round(ms)]);console.log('HAPERT',waar,Math.round(ms)+' ms')}
if(reis.halte().code!=='DT'&&!reis.halte().treinen.mijn()){meting.eind=true;return}setTimeout(uit,12)};uit()});
const t0=Date.now();while(Date.now()-t0<15*60000){await p.waitForTimeout(10000);if(await p.evaluate(()=>meting.eind))break}
console.log(await p.evaluate(()=>JSON.stringify({klaar:meting.eind,stappen:meting.stappen,gemiddeld:+(meting.som/meting.stappen).toFixed(2),lang:meting.lang.length,waar:reis.halte().code})),Math.round((Date.now()-t0)/1000)+' s');
await b.close()})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)})
