import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { maakPersonages } from '@/lib/3d/personage/personages';
import { zetKijk } from '@/lib/3d/personage/zicht/kijk';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import type { Gebaar, Gezicht, Houding } from '@/lib/3d/wereld/typen';

const AANTAL = 150;
const [BREED, LANG] = [16, 90];
const STIL: Gebaar[] = ['staan', 'wachten', 'praten', 'luisteren', 'telefoon', 'koffie', 'kijken', 'zwaaien'];
const GEZICHTEN: Gezicht[] = ['neutraal', 'neutraal', 'blij', 'verbaasd', 'verdrietig', 'boos'];

interface Loper extends Houding {
  bocht: number;
}

/** Drie van de vijf lopen, sommigen rennen; de rest staat te wachten of te praten. */
function maakMensen(toeval: () => number): Loper[] {
  const kies = <T>(lijst: readonly T[]) => lijst[Math.floor(toeval() * lijst.length)]!;
  return Array.from({ length: AANTAL }, (_, i) => {
    const loopt = i % 5 < 3;
    return {
      x: (toeval() - 0.5) * BREED,
      y: 0,
      z: 8 - toeval() * LANG,
      hoek: (toeval() < 0.5 ? Math.PI : 0) + toeval() - 0.5,
      gebaar: loopt ? 'lopen' : kies(STIL),
      snelheid: loopt ? 0.8 + toeval() * (toeval() < 0.1 ? 2.8 : 0.9) : 0,
      gezicht: kies(GEZICHTEN),
      bocht: toeval() * 6,
    };
  });
}

function loop(h: Loper, sec: number) {
  if (h.snelheid === 0) return;
  h.bocht += sec;
  h.hoek += Math.sin(h.bocht * 0.6) * 0.12 * sec;
  h.x += Math.sin(h.hoek) * h.snelheid * sec;
  h.z -= Math.cos(h.hoek) * h.snelheid * sec;
  if (h.z > 9 || h.z < 9 - LANG || Math.abs(h.x) > BREED) h.hoek += Math.PI * sec * 2;
}

type Toneel = ReturnType<typeof maakToneel>;

function richtIn(toneel: Toneel, groep: THREE.Group) {
  const vloer = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#8f8b84', roughness: 0.95 }),
  );
  vloer.receiveShadow = true;
  toneel.scene.add(vloer, groep);
  const sfeer = filmischeSfeer({ hoogte: 24, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3(0, 0, -15));
  toneel.kijk(new THREE.Vector3(1.5, 1.9, 13), new THREE.Vector3(0, 1.1, 0));
}

/** Wat de grafische kaart voor één beeld doet, schaduwen meegeteld; één keer met en één keer zonder de mensen. */
function telTekenwerk({ renderer, scene, camera }: Toneel, groep: THREE.Group) {
  const { info } = renderer;
  const tel = (metMensen: boolean) => {
    groep.visible = metMensen;
    info.reset();
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    return { opdrachten: info.render.calls, driehoeken: info.render.triangles };
  };
  info.autoReset = false;
  const [zonder, met] = [tel(false), tel(true)];
  info.autoReset = true;
  return { opdrachten: met.opdrachten - zonder.opdrachten, driehoeken: met.driehoeken - zonder.driehoeken };
}

/** Honderdvijftig mensen door elkaar; `meet()` in de console geeft rekentijd en tekenwerk. */
export function toon(canvas: HTMLCanvasElement) {
  const vraag = new URLSearchParams(location.search);
  const toeval = maakToeval(Number(vraag.get('stel') ?? 11));
  const mensen = maakMensen(toeval);
  const figuren = maakPersonages(mensen.map(() => willekeurigUiterlijk(toeval, { koud: vraag.has('koud') })));
  const stap = (sec: number) => {
    const begin = performance.now();
    for (let i = 0; i < AANTAL; i++) {
      loop(mensen[i]!, sec);
      figuren.zet(i, mensen[i]!, sec);
    }
    zetKijk(toneel.camera);
    figuren.klaar(toneel.camera.position);
    return performance.now() - begin;
  };
  let vorige = performance.now();
  const toneel = maakToneel(canvas, {
    beweegt: () => !vraag.has('stil'),
    bijBeeld() {
      const nu = performance.now();
      stap(vraag.has('stil') ? 0 : Math.min(0.1, (nu - vorige) / 1000));
      vorige = nu;
    },
  });
  richtIn(toneel, figuren.groep);
  Object.assign(window, {
    kijk: (van: [number, number, number], naar: [number, number, number]) =>
      toneel.kijk(new THREE.Vector3(...van), new THREE.Vector3(...naar)),
    /** Per vorm: naam, hoe vaak getekend en hoeveel driehoeken. */
    aantal: () =>
      figuren.groep.children.map((kind) => {
        const vorm = (kind as THREE.Mesh<THREE.InstancedBufferGeometry>).geometry;
        return [kind.name, kind.visible ? vorm.instanceCount : 0, vorm.index!.count / 3];
      }),
    meet() {
      const tijden = Array.from({ length: 600 }, () => stap(1 / 60)).sort((a, b) => a - b);
      return { ms: tijden[300], msTraag: tijden[570], ...telTekenwerk(toneel, figuren.groep) };
    },
  });
}
