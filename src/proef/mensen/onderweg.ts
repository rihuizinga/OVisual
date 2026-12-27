import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import { paalgreep, paalplek } from '@/lib/3d/personage/beweging/onderweg/paal';
import { maakRitgevoel } from '@/lib/3d/personage/beweging/onderweg/ritgevoel';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { toonRij, type Rol } from '../hulp/rij';

const AFSTAND = 1.25;
const ZITTEND: Partial<Personagehouding>[] = [
  { doet: { wat: 'lezen' } }, { doet: { wat: 'raam', raam: 1 } }, { doet: { wat: 'dommelen', raam: -1 } },
  { gebaar: 'telefoon' }, { gebaar: 'koffie' }, { gebaar: 'praten', blik: 0.7 },
];
const STAAND: { links: boolean; gebaar: Personagehouding['gebaar'] }[] = [
  { links: false, gebaar: 'staan' }, { links: true, gebaar: 'telefoon' }, { links: true, gebaar: 'kijken' },
];

/** Een stoel zoals in de trein, met leuningen, en een paal: alleen om te zien of iemand ergens doorheen gaat. */
function meubels(stoelen: readonly number[], palen: readonly { x: number; z: number }[]) {
  const groep = new THREE.Group();
  const stuk = (vorm: THREE.BufferGeometry, [x, y, z]: [number, number, number], kleur: string) => {
    const mesh = new THREE.Mesh(vorm, new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.8 }));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    groep.add(mesh);
  };
  for (const x of stoelen) {
    stuk(new THREE.BoxGeometry(0.43, 0.1, 0.46), [x, 0.4, 0], '#2d4a86');
    stuk(new THREE.BoxGeometry(0.43, 0.8, 0.09), [x, 0.83, -0.26], '#2d4a86');
    for (const kant of [-1, 1]) stuk(new THREE.BoxGeometry(0.04, 0.04, 0.34), [x + kant * 0.235, 0.63, 0], '#8b8f98');
  }
  for (const { x, z } of palen) stuk(new THREE.CylinderGeometry(0.019, 0.019, 2.1, 12), [x, 1.05, z], '#ffc917');
  return groep;
}

/** Wat mensen in de trein doen. In de console: `proef(wie, van, naar, sec)`, en `rijd(wat)` met `remt`, `bocht` of `rustig`. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const mens = (): Uiterlijk => {
    const u = willekeurigUiterlijk(toeval, { feest: null, leeftijd: 'volwassen' });
    Object.assign(u.accessoires, { koffer: null, stok: false, inHand: 'niets', tas: { ...u.accessoires.tas, soort: 'geen' } });
    return u;
  };
  const ritgevoel = maakRitgevoel();
  let [vaart, hoek] = [30, Math.PI];
  const rit = ritgevoel.volg(0.02, vaart, hoek);
  const aantal = ZITTEND.length + STAAND.length;
  const plek = (i: number) => (i - Math.floor((aantal - 1) / 2) + 1.5) * AFSTAND;
  const rol = ZITTEND.map((h): Rol => [mens(), { gebaar: 'zitten', zit: true, rit, ...h }]);
  const palen = STAAND.map(({ links, gebaar }, k) => {
    const paal = { x: plek(ZITTEND.length + k), y: 0, z: 0.3 };
    rol.push([mens(), { gebaar, rit, ...paalplek(paal, Math.PI, links), paal: paalgreep(paal) }]);
    return paal;
  });
  const figuren = toonRij(canvas, rol);
  figuren.groep.parent!.add(meubels(ZITTEND.map((_, i) => plek(i)), palen));
  const { proef } = window as unknown as { proef: (...alles: unknown[]) => unknown };
  let nu = 'rustig';
  Object.assign(window, {
    rijd: (wat: string) => (nu = wat),
    proef(wie: number, van: number[], naar: number, sec = 0) {
      for (let t = 0; t < sec; t += 0.02) {
        if (nu === 'remt') vaart = Math.max(0, vaart - 1.1 * 0.02);
        if (nu === 'bocht') hoek += (1 / vaart) * 0.02;
        ritgevoel.volg(0.02, vaart, hoek);
        proef(wie, van, naar, 0.019);
      }
      proef(wie, van, naar, 0);
    },
  });
}
