/* eslint-disable */
(()=>{const g=proef.trein.groep;const n=g.children.filter(m=>m.visible).length,s=g.children.filter(m=>m.visible&&m.castShadow).length;let d=0;g.children.forEach(m=>{if(m.visible)d+=(Math.min(m.geometry.index.count,m.geometry.drawRange.count)/3)*(m.isInstancedMesh?m.count:1)});return n+' delen, '+s+' met schaduw, '+Math.round(d)+' driehoeken'})()
