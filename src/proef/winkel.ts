import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { bouwWinkel } from '@/lib/3d/winkel/bouwWinkel';
import type { Winkelsoort } from '@/lib/3d/winkel/indeling/typen';
import { maakTas } from '@/lib/winkel/tas';

/**
 * /proef.html?stuk=winkel&soort=supermarkt&maat=14.1,6.6,3.1. Verder `van=x,y,z&naar=x,y,z` en `zon=-10`.
 * `window.proef` geeft de winkel, `kijk` en `tik` om de tijd met de hand vooruit te zetten.
 */
const vraag = new URLSearchParams(location.search);
const getallen = (naam: string, anders: number[]) => vraag.get(naam)?.split(',').map(Number) ?? anders;
const NAMEN: Record<Winkelsoort, string> = {
  supermarkt: 'AH to go', kiosk: 'Kiosk', koffie: 'Starbucks', snacks: 'Smullers', bakker: 'Broodzaak', winkel: 'Winkel',
};
const MATEN: Record<Winkelsoort, number[]> = {
  supermarkt: [14.1, 6.6, 3.1], kiosk: [7.7, 6.6, 3.1], koffie: [14, 6, 3.1], snacks: [4.4, 1.5, 3], bakker: [6, 5, 3], winkel: [8, 7, 3],
};

/** Stukje stationshal ervoor, met een kale rand waar de pui komt. */
function hal(breed: number, hoog: number) {
  const groep = new THREE.Group();
  const grijs = new THREE.MeshStandardMaterial({ color: '#9a958c', roughness: 0.9 });
  const vloer = new THREE.Mesh(new THREE.PlaneGeometry(40, 16).rotateX(-Math.PI / 2).translate(0, 0, 8), grijs);
  vloer.receiveShadow = true;
  const rand = new THREE.MeshStandardMaterial({ color: '#4a4f55', roughness: 0.7 });
  const boven = new THREE.Mesh(new THREE.BoxGeometry(breed + 0.4, 0.8, 0.12).translate(0, hoog + 0.35, 0.05), rand);
  const paal = (kant: number) => new THREE.BoxGeometry(0.2, hoog + 0.75, 0.12).translate(kant * (breed / 2 + 0.1), hoog / 2, 0.05);
  const kanten = [-1, 1].map((kant) => new THREE.Mesh(paal(kant), rand));
  return groep.add(vloer, boven, ...kanten);
}

export async function toon(canvas: HTMLCanvasElement) {
  await document.fonts.ready;
  const soort = (vraag.get('soort') ?? 'supermarkt') as Winkelsoort;
  const [breed, diep, hoog] = getallen('maat', MATEN[soort]) as [number, number, number];
  const tas = maakTas();
  const berichten: string[] = [];
  const winkel = bouwWinkel({
    breed, diep, hoog, soort, naam: NAMEN[soort], toeval: maakToeval(Number(vraag.get('zaad') ?? 3)),
    bijGekocht: (_, producten) => tas.stop(...producten),
    bijMelding: (tekst) => berichten.push(tekst),
  });
  const hand = vraag.get('hand') === '1';
  const ik = { x: 0, y: 0, z: 1 };
  const toneel = maakToneel(canvas, { beweegt: () => !hand, bijBeeld: () => undefined });
  let vorige = performance.now();
  const handen = new THREE.Group();
  let vast = '';
  /** Laat in beeld zien wat je vasthoudt; in de wereld doet je personage dat. */
  const toonHanden = () => {
    const nu = winkel.staat.dingen('ik').map(({ product }) => product);
    if (vast === (vast = nu.join())) return;
    handen.clear();
    nu.forEach((id, i) => handen.add(winkel.losProduct(id).translateX((i - (nu.length - 1) / 2) * 0.22)));
  };
  const tik = (sec: number) => {
    winkel.ververs(sec, ik);
    toonHanden();
  };
  /** Doet een handeling, zoals de speler dat met de knop in beeld doet. */
  const doe = (ding: string, handeling: string) => {
    const gevonden = winkel.bedienbaar.find(({ id }) => id === ding)?.handelingen().find(({ id }) => id === handeling);
    gevonden?.doe();
    return gevonden?.naam ?? null;
  };
  toneel.renderer.setAnimationLoop(null);
  const loop = () => {
    const nu = performance.now();
    if (!hand) tik(Math.min(0.1, (nu - vorige) / 1000));
    vorige = nu;
    requestAnimationFrame(loop);
  };
  tik(0);
  handen.position.set(0.16, -0.27, -0.55);
  toneel.camera.add(handen);
  toneel.scene.add(toneel.camera, winkel.groep, hal(breed, hoog));
  const sfeer = filmischeSfeer({ hoogte: Number(vraag.get('zon') ?? 24), azimut: 160 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3());
  toneel.zetOndergronds(true);
  toneel.bediening.minDistance = 0.1;
  toneel.camera.near = 0.05;
  toneel.camera.fov = 62;
  toneel.camera.updateProjectionMatrix();
  const kijk = (van: number[], naar: number[]) => {
    Object.assign(ik, { x: van[0], z: van[2] });
    toneel.kijk(new THREE.Vector3(...van), new THREE.Vector3(...naar));
  };
  kijk(getallen('van', [0, 1.7, 3.6]), getallen('naar', [0, 1.3, -3]));
  loop();
  Object.assign(window, { proef: { winkel, toneel, tas, berichten, kijk, tik, doe } });
}
