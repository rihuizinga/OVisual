/* eslint-disable */
// Hoeveel geheugen de app gebruikt; zie LEESMIJ.md.
const {chromium}=require('playwright');const fs=require('fs');const D=__dirname;
const [,,wat='rit',poort='5173',uit='']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await(await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})).newPage();const cdp=await p.context().newCDPSession(p);p.on('pageerror',e=>console.log('FOUT',e.message));
await p.route(/api\/treinbeeld/,r=>{const m=[...r.request().url().matchAll(/(virm|sng|slt|nsr_flirt|icm|icng|ddz)_[0-9]/g)].pop();return m&&fs.existsSync(D+'/beeld/'+m[0]+'.png')?r.fulfill({path:D+'/beeld/'+m[0]+'.png',contentType:'image/png'}):r.continue()});
await p.addInitScript({path:D+'/geheugenteller.js'});const MB=n=>Math.round(n/1048576);let top=0,foto=0;
const meet=async(naam,gc)=>{if(gc){await p.waitForTimeout(400);await cdp.send('HeapProfiler.collectGarbage')}const h=await cdp.send('Runtime.getHeapUsage');const lij=h.backingStorageSize??0;const g=await p.evaluate(()=>({...gpu.nu,top:gpu.top,s:[...(window.sets??[])].map(t=>({in:!!t.group.parent,z:t.visibleTiles.size,b:t.stats.downloading+t.stats.parsing})),c:(()=>{const c=[...(window.sets??[])][0]?.lruCache;return c?[c.cachedBytes,c.itemSet.size,c.isFull()]:null})()}));
const tot=h.usedSize+lij+g.buffers+g.beelden+g.scherm;if(gc)top=Math.max(top,tot);
if(naam){console.log(naam.padEnd(30),`samen ${MB(tot)} = js ${MB(h.usedSize)} lijsten ${MB(lij)} kaart ${MB(g.buffers+g.beelden+g.scherm)} (vormen ${MB(g.buffers)} beelden ${MB(g.beelden)}) | gebouwen ${g.c?MB(g.c[0])+'MB '+g.c[1]+(g.c[2]?' VOL':''):'-'} | zichtbaar ${g.s.filter(x=>x.z||x.b).map(x=>(x.in?'':'los ')+x.z+(x.b?'+'+x.b:'')).join(', ')}`);
if(uit)await p.screenshot({path:`${uit}/${String(++foto).padStart(2,'0')}-${naam.replace(/\W+/g,'-')}.jpg`,type:'jpeg',quality:80})}};
await p.goto(`http://localhost:${poort}/`);await p.getByText('Stap in de wereld').click();await p.waitForFunction(()=>!!window.wereld?.halte,null,{timeout:180000});await p.waitForTimeout(45000);await meet('Delft, buiten',true);
const speel=s=>p.evaluate(s=>wereld.speel(s),s);
if(wat==='rand'){const s=await p.evaluate(()=>({...wereld.speler.stand()}));for(let i=1;i<=8;i++){await p.evaluate(([s,i])=>wereld.speler.verplaats({...s,x:s.x+i*110,z:s.z-i*60}),[s,i]);await speel(2);await p.waitForTimeout(6000);await meet('rand '+Math.round(i*125)+' m',true)}}
if(wat==='rit'){const st=()=>p.evaluate(()=>{const r=wereld.halte.rit();const m=wereld.halte.treinen().find(t=>t.ikBinnen);return {code:wereld.code,rit:!!r,nog:r?.nogMeters?.(),klaar:wereld.reis.staatKlaar(),naar:m?.mee?.volgende?.naam,binnen:!!m}});
let t=null;for(let k=0;k<900&&!t;k++){t=await p.evaluate(()=>{const t=wereld.halte.treinen().find(t=>t.fase==='staat'&&t.instappen&&t.nog>8&&/Dordrecht|Rotterdam/.test(t.naam));if(!t)return null;const z=t.trein.zitplekken[Math.floor(t.trein.zitplekken.length*.4)];wereld.speler.verplaats({...z.gang,hoek:z.hoek});return t.naam});if(!t){await speel(4);await p.waitForTimeout(150)}}
console.log('in',t);await speel(2);await p.waitForTimeout(3000);await meet('ingestapt',true);
for(let been=0;been<4;been++){let k=0,s;while(k++<900){s=await st();if(s.rit)break;await speel(1);await p.waitForTimeout(150)}
await meet('vertrokken naar '+(s.naar??'?'),true);let vorig=1e9;k=0;while(k++<2500){s=await st();if(!s.rit)break;await speel(1.5);await p.waitForTimeout(250);if(vorig-(s.nog??0)>900){vorig=s.nog;await meet('nog '+Math.round(s.nog),true)}}
await p.waitForTimeout(1500);await meet('net gewisseld',true);await speel(30);await p.waitForTimeout(8000);s=await st();await meet('aangekomen '+s.code,true);if(/^RTD$/i.test(s.code)||!s.binnen)break}
await p.evaluate(()=>wereld.naarStation());await speel(4);await p.waitForTimeout(15000);await meet('uit de trein',true)}
console.log('hoogste na opruimen',MB(top));await b.close()})().catch(e=>{console.log('STOP',e.message.slice(0,900));process.exit(1)})
