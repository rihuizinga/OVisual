import * as T from 'three';
import { maakSchooltoneel } from './schooltoneel';
import { vrij, type Grens } from './bouw';
import { overzicht } from './overzicht';
import { buiten, start, waar, type Plek, type Stuur } from './route';

export function wandeling(canvas: HTMLCanvasElement, stuur: Stuur, meld: (plek: Plek) => void, techniek: boolean) {
  if (stuur.plat) {
    const kaart = overzicht(canvas, techniek);
    const camera = new T.PerspectiveCamera();
    const loop = maakLoop(stuur, kaart.grenzen, camera, meld, techniek);
    const teken = () => kaart.teken(camera.position);
    const zicht = new ResizeObserver(teken);
    zicht.observe(canvas);
    let id = 0;
    let tijd = performance.now();
    function stap(nu: number) {
      if (loop(Math.max(0, Math.min(.06, (nu - tijd) / 1000)))) teken();
      tijd = nu;
      id = requestAnimationFrame(stap);
    }
    teken();
    stap(tijd);
    return () => { cancelAnimationFrame(id); zicht.disconnect(); };
  }
  const toneel = maakSchooltoneel(canvas, techniek);
  const loop = maakLoop(stuur, toneel.grenzen, toneel.camera, meld, techniek);
  let tijd = performance.now();
  let id = 0;
  function stap(nu: number) {
    id = requestAnimationFrame(stap);
    const sec = Math.min(0.06, (nu - tijd) / 1000);
    tijd = nu;
    if (loop(sec)) toneel.vraagBeeld();
  }
  toneel.vraagBeeld();
  stap(tijd);
  return () => {
    cancelAnimationFrame(id);
    toneel.opruimen();
  };
}

function maakLoop(stuur: Stuur, grenzen: Grens[], camera: T.PerspectiveCamera, meld: (plek: Plek) => void,
  techniek: boolean) {
  const begin = start(techniek, !!stuur.terug);
  const p = camera.position.set(begin.x, 1.64, begin.z);
  let hoek = stuur.plat ? 0 : begin.hoek;
  let kijk = techniek || stuur.terug ? 0 : 0.2;
  let laatst = '';
  camera.rotation.set(kijk, hoek, 0, 'YXZ');
  return (sec: number) => {
    const { draai, vooruit, opzij, kijk: verticaal } = stuur;
    if (stuur.pauze || !(draai || stuur.kijk || vooruit || opzij || stuur.doel)) return false;
    if (stuur.doel) {
      const { x, z, hoek: richting } = stuur.doel;
      if (vrij(grenzen, x, z)) {
        p.set(x, 1.64, z);
        hoek = stuur.plat ? 0 : richting;
        kijk = -.06;
      }
      delete stuur.doel;
    }
    hoek -= draai;
    kijk = Math.max(-1.16, Math.min(1.18, kijk - stuur.kijk));
    stuur.draai = stuur.kijk = 0;
    const stap = 4.1 * sec / Math.max(1, Math.hypot(vooruit, opzij));
    const x = p.x + (opzij * Math.cos(hoek) - vooruit * Math.sin(hoek)) * stap;
    const z = p.z - (vooruit * Math.cos(hoek) + opzij * Math.sin(hoek)) * stap;
    if (vrij(grenzen, x, p.z)) p.x = x;
    if (vrij(grenzen, p.x, z)) p.z = z;
    if (stuur.terug && buiten(techniek, p)) {
      stuur.pauze = true;
      stuur.terug();
      return false;
    }
    if (vooruit && !verticaal && kijk > 0) kijk = Math.max(0, kijk - sec * 0.09);
    camera.rotation.set(kijk, hoek, 0, 'YXZ');
    const plek = waar(p, techniek);
    if (plek.naam + plek.actie !== laatst) {
      laatst = plek.naam + plek.actie;
      meld(plek);
    }
    return true;
  };
}
