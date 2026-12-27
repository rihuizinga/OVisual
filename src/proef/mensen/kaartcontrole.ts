import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { controleplek, maakKaartcontrole } from '@/lib/3d/personage/beweging/controle/kaartcontrole';
import { conducteurUiterlijk } from '@/lib/3d/personage/conducteur';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import type { Stand } from '@/lib/3d/wereld/typen';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { toonRij, type Rol } from '../hulp/rij';

/** Maten uit de trein: het gangpad is 0,72 m breed, stoelen staan op 0,65 en 1,1 m van het midden. */
const [GANG, GANGSTOEL, RAAMSTOEL] = [0.36, 0.65, 1.1];
const STAAT_STIL = { snelheid: 0, gebaar: 'staan' } as const;

/** Stoelen en de rand van het gangpad, alleen om te zien of iemand ergens doorheen gaat. */
function stoelen(plekken: readonly (readonly [x: number, z: number])[]): THREE.Group {
  const groep = new THREE.Group();
  const stuk = (maat: [number, number, number], plek: [number, number, number], kleur: string) => {
    const vorm = new THREE.Mesh(new THREE.BoxGeometry(...maat), new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.8 }));
    vorm.position.set(...plek);
    vorm.castShadow = vorm.receiveShadow = true;
    groep.add(vorm);
  };
  for (const [x, z] of plekken) {
    stuk([0.43, 0.1, 0.46], [x, 0.4, z], '#2d4a86');
    stuk([0.43, 0.8, 0.09], [x, 0.83, z + 0.26], '#2d4a86');
  }
  stuk([GANG * 2, 0.004, 8], [0, 0.002, 0], '#6f6a62');
  return groep;
}

const RIJEN: readonly { x: number; wat: 'telefoon' | 'pas' }[] = [
  { x: GANGSTOEL, wat: 'telefoon' },
  { x: RAAMSTOEL, wat: 'pas' },
  { x: -GANGSTOEL, wat: 'pas' },
  { x: -RAAMSTOEL, wat: 'telefoon' },
];

/** Iemand die op het balkon staat, met de conducteur schuin tegenover zich. */
const BALKON = { x: 0.3, y: 0, z: 2.4, hoek: -0.6 };
const waar = (plek: Stand): Stand =>
  (plek === BALKON ? { x: -0.35, y: 0, z: 1.75, hoek: 2.4 } : controleplek(plek, -plek.x));

/** Een conducteur loopt door het gangpad en controleert kaartjes. In de console: `ga(seconden)` en `begin(wie, staand)`. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const mens = (): Uiterlijk => willekeurigUiterlijk(toeval, { feest: null, leeftijd: 'volwassen' });
  const reizigers = RIJEN.map((): Rol => [mens(), { gebaar: 'zitten' }]);
  const figuren = toonRij(canvas, [[conducteurUiterlijk(toeval), {}], ...reizigers]);
  // Ze kijken allemaal naar -z, de conducteur loopt die kant op.
  figuren.groep.parent!.add(stoelen(RIJEN.flatMap(({ x }) => [0, -0.95].map((z) => [x, z] as const))));
  let staat = false;
  const zitters = () => RIJEN.map(({ x }, i) => (staat && i === wie ? BALKON : { x, y: 0, z: 0, hoek: 0 }));
  let [wie, controle] = [0, null as ReturnType<typeof maakKaartcontrole> | null];
  let loopt = 0;
  function stap(sec: number) {
    const plek = zitters()[wie]!;
    const stand = waar(plek);
    const beeld = controle?.volg(sec);
    loopt = Math.max(0, loopt - sec);
    const lopend = { x: 0, y: 0, z: stand.z + loopt * 1.1, hoek: 0, snelheid: 1.1, gebaar: 'lopen', scanner: {} } as const;
    figuren.zet(0, (loopt > 0 ? lopend : { ...stand, ...STAAT_STIL, scanner: {}, ...beeld?.conducteur }) as Personagehouding, sec);
    zitters().forEach((z, i) => {
      const doet = { ...z, snelheid: 0, gebaar: staat && i === wie ? 'staan' : 'zitten' } as Personagehouding;
      figuren.zet(i + 1, i === wie ? { ...doet, ...beeld?.reiziger } : doet, sec);
    });
  }
  Object.assign(window, {
    ga(sec: number) {
      for (let t = 0; t < sec - 0.001; t += 1 / 60) stap(1 / 60);
    },
    begin(nr: number, staand = false, aanloop = 0) {
      [wie, staat, loopt] = [nr, staand, aanloop];
      controle = null;
      for (let t = 0; t < Math.max(2, aanloop); t += 1 / 60) stap(aanloop ? 0 : 1 / 60);
      const plek = zitters()[nr]!;
      controle = maakKaartcontrole(plek, waar(plek), { zit: !staand, wat: RIJEN[nr]!.wat });
    },
  });
}
