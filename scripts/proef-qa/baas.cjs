/* eslint-disable */
// Houdt één browser open; opdrachten komen via http://127.0.0.1:4777 als JS-tekst.
const {chromium}=require('playwright');const http=require('http');const D=(process.argv[2]||'.')+'/';
(async()=>{const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'},args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'nl-NL',timezoneId:'Europe/Amsterdam'});const p=await c.newPage();p.setDefaultTimeout(60000);
let uit=[];const t0=Date.now();const log=(...x)=>uit.push(new Date().toLocaleTimeString('nl',{timeZone:'Europe/Amsterdam'})+' '+x.map(q=>typeof q==='string'?q:JSON.stringify(q)).join(' '));
p.on('pageerror',e=>log('PAGINAFOUT',e.message.slice(0,300)));p.on('response',r=>r.status()>=400&&log('HTTP',r.status(),r.url().slice(0,120)));p.on('load',()=>log('PAGINA GELADEN'));
const cdp=await c.newCDPSession(p);const raak=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
const w=ms=>p.waitForTimeout(ms);const veeg=async(x0,y0,x1,y1,houd=0)=>{await raak('touchStart',[[x0,y0]]);for(let i=1;i<=6;i++)await raak('touchMove',[[x0+(x1-x0)*i/6,y0+(y1-y0)*i/6]]);await w(houd);await raak('touchEnd',[])};
const s={w,veeg,duim:(dx,dy,ms)=>veeg(120,700,120+dx,700+dy,ms),kijk:(dx,dy=0)=>veeg(195,300,195+dx,300+dy),f:n=>p.screenshot({path:D+n+'.png',timeout:120000}),tik:(x,y)=>p.touchscreen.tap(x,y),
knop:(n,ms=30000)=>p.getByRole('button',{name:n}).filter({visible:true}).first().tap({timeout:ms}),
zie:async()=>log(await p.evaluate(()=>({knoppen:[...document.querySelectorAll('button,a,[role=option]')].filter(e=>e.checkVisibility()&&!e.disabled).map(e=>(e.getAttribute('aria-label')||e.innerText).replace(/\s+/g,' ').slice(0,60)),tekst:document.body.innerText.replace(/\n+/g,' | ').slice(0,900)}))),
fps:async()=>log('beelden/s',await p.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now();const f=()=>{n++;performance.now()-t<4000?requestAnimationFrame(f):r((n/4).toFixed(1))};f()})))};
http.createServer((q,r)=>{let d='';q.on('data',x=>d+=x);q.on('end',async()=>{uit=uit.slice();try{await new (Object.getPrototypeOf(async()=>{}).constructor)('p','c','s','log','raak',d)(p,c,s,log,raak)}catch(e){log('STOP',e.message.slice(0,400))}r.end(uit.join('\n')+'\n');uit=[]})}).listen(4777,'127.0.0.1');console.log('klaar',process.pid);
const uitzetten=async()=>{await b.close();process.exit(0)};process.on('SIGTERM',uitzetten);process.on('SIGINT',uitzetten)})()
