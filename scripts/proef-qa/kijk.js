/* eslint-disable */
s.kort=async(tag)=>{const k=await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | ').slice(0,420)+' ## '+[...document.querySelectorAll('button')].filter(e=>e.checkVisibility()).map(e=>(e.getAttribute('aria-label')||e.innerText).replace(/\s+/g,' ')+(e.disabled?'(uit)':'')).filter(x=>!/^(Menu|Terug|Uitleg)$/.test(x)).join(', '));log(tag,k);await s.f(tag)};
