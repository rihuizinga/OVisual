/* eslint-disable */
// node schot.cjs <type> <uitmap> '<json [[naam, js], ...]>' [extra query]
const {chromium}=require('playwright');(async()=>{const[t,map,lijst,q='']=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await(await b.newContext({viewport:{width:1000,height:620}})).newPage();
p.on('pageerror',e=>console.log('FOUT',e.message));p.on('console',x=>x.type()==='error'&&console.log(x.text().slice(0,1500)));
await p.route(/api\/treinbeeld/,r=>{const m=[...r.request().url().matchAll(/(virm|sng|slt|nsr_flirt|icm|icng|ddz)_[0-9]/g)].pop();return m?r.fulfill({path:__dirname+'/beeld/'+m[0]+'.png',contentType:'image/png'}):r.continue()});await p.goto(`http://localhost:5311/proef.html?stuk=trein&type=${t}${q}`);await p.waitForFunction('window.proef',null,{timeout:60000});
for(const[n,js]of JSON.parse(lijst)){const r=await p.evaluate(js);if(r!==undefined&&r!==null&&typeof r!=='object')console.log(n,r);await p.waitForTimeout(1800);await p.screenshot({path:`${map}/${n}.png`,timeout:60000})}
await b.close()})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)})
