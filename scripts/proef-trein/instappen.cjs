/* eslint-disable */
// node instappen.cjs <uitmap> [seconden tot vertrek] [spoor] [hoe lang kijken] [conducteur of wacht]: treinen in Delft, met foto's van binnenrijden tot vertrek
const {chromium}=require('playwright');(async()=>{const[map,over='100',spoor='1',kijk='150']=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await(await b.newContext({viewport:{width:900,height:600}})).newPage();
p.on('pageerror',e=>console.log('FOUT',e.message));p.on('console',m=>(m.type()==='error'||/deur|fluit/.test(m.text()))&&console.log(m.type(),m.text().slice(0,300)));
await p.route(/api\/treinbeeld/,r=>{const m=[...r.request().url().matchAll(/(virm|sng|slt|nsr_flirt|icm|icng|ddz)_[0-9]/g)].pop();return m&&require('fs').existsSync(__dirname+'/beeld/'+m[0]+'.png')?r.fulfill({path:__dirname+'/beeld/'+m[0]+'.png',contentType:'image/png'}):r.continue()});
await p.goto(`http://localhost:5311/proef.html?stuk=instappen&spoor=${spoor}&over=${over}${process.argv[6]==='wacht'?'&wacht':''}`);await p.waitForFunction(()=>window.halte,null,{timeout:90000});
const t0=Date.now();let n=0,vorige='';while(Date.now()-t0<kijk*1000){await p.waitForTimeout(1500);
const s=await p.evaluate(()=>({treinen:halte.treinen().map(t=>`${t.spoor}:${t.fase} ${Math.round(t.langs)}m nog ${t.nog===null||t.nog>999?'-':Math.round(t.nog)} deur ${t.trein.deuren.stand.toFixed(1)} kant ${t.trein.kant} cond ${t.conducteur?.gebaar??'-'}`),ik:[ik.houding().gebaar,...['x','y','z'].map(k=>ik.houding()[k].toFixed(1))].join(' ')}));
s.treinen.push('knop '+await p.evaluate(()=>halte.bedienbaar()[0]?.handelingen()[0]?.naam+' '+halte.bedienbaar().length+' stoelen '+halte.zitplekken().length));
console.log(Math.round((Date.now()-t0)/1000)+'s',s.treinen.join(' | '),'| ik',s.ik);if(process.argv[6]==='conducteur')await p.evaluate(()=>{const t=halte.treinen().find(t=>t.conducteur&&t.spoor===new URLSearchParams(location.search).get('spoor'));if(!t)return;const c=t.trein.conducteursdeur.perron,s=Math.sin(c.hoek),k=Math.cos(c.hoek);kijk([c.x+s*2.6+k*2.6,c.y+1.7,c.z-k*2.6+s*2.6],[c.x-s*.4,c.y+1.2,c.z+k*.4])});
if(n<40)await p.screenshot({path:`${map}/${String(n++).padStart(2,'0')}.png`,timeout:60000})}
await b.close()})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)})
