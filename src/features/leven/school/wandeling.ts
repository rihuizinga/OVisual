import * as T from 'three';
import { model } from './model';
import { vrij } from './bouw';
import { overzicht } from './overzicht';
import { startZ, buiten, waar, type Plek, type Stuur } from './route';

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
  if (!canvas.getContext('webgl2', { antialias: true, alpha: false })) throw new Error('WebGL2');
  const scene = new T.Scene();
  scene.background = new T.Color('#c6e4f6');
  scene.fog = new T.Fog('#d4e4e9', 34, 86);
  const camera = new T.PerspectiveCamera(70, 1, 0.045, 110);
  const groep = new T.Group();
  scene.add(groep, new T.HemisphereLight(0xfffaf3, 0xe9d8c9, 2.45));
  const zon = new T.DirectionalLight(0xffedd1, 1.65);
  zon.position.set(-8, 12, 8);
  scene.add(zon);
  const grenzen = model(groep, techniek);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio || 1));
  let nieuw = true;
  const maat = () => {
    const w = Math.max(canvas.clientWidth, 1);
    const h = Math.max(canvas.clientHeight, 1);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 84 : 66;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    nieuw = true;
  };
  const zicht = new ResizeObserver(maat);
  zicht.observe(canvas);
  maat();
  const loop = maakLoop(stuur, grenzen, camera, meld, techniek);
  let tijd = performance.now();
  let id = 0;
  function teken(nu: number) {
    id = requestAnimationFrame(teken);
    const sec = Math.min(0.06, (nu - tijd) / 1000);
    tijd = nu;
    if (loop(sec) || nieuw) renderer.render(scene, camera);
    nieuw = false;
  }
  teken(tijd);
  return () => {
    cancelAnimationFrame(id);
    zicht.disconnect();
    ruimOp(groep);
    renderer.dispose();
  };
}

function ruimOp(groep: T.Group) {
  groep.traverse((ding) => {
    if (!(ding instanceof T.Mesh)) return;
    ding.geometry.dispose();
    ding.material.map?.dispose();
    ding.material.dispose();
  });
}

function maakLoop(stuur: Stuur, grenzen: ReturnType<typeof model>, camera: T.PerspectiveCamera, meld: (plek: Plek) => void, techniek: boolean) {
  const p = camera.position.set(0, 1.64, startZ(techniek, !!stuur.terug));
  let hoek = 0;
  let kijk = techniek || stuur.terug ? 0 : 0.24;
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
        kijk = z > 0 ? 0 : -.14;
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
    if (stuur.terug && buiten(techniek, p.z)) {
      stuur.pauze = true;
      stuur.terug();
      return false;
    }
    p.y = 1.64 + (!techniek && p.x > 8 && p.z < -45.1 ? .13 : 0);
    if (vooruit && p.z > 3 && !verticaal && kijk > 0) kijk = Math.max(0, kijk - sec * 0.09);
    camera.rotation.set(kijk, hoek, 0, 'YXZ');
    const plek = waar(p, techniek);
    if (plek.naam + plek.actie !== laatst) {
      laatst = plek.naam + plek.actie;
      meld(plek);
    }
    return true;
  };
}
