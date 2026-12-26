import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Draagsel } from '@/lib/winkel/draagsel';
import { product } from '@/lib/winkel/producten';
import { Bouwer, kleur } from '../vorm/bouwer';
import { CEL, type Productvel } from './productvel';
import { maakHandvorm } from './vormen';

/** Lengte in de looprichting, breedte, en hoogte van de rand. */
const MANDJE = { lang: 0.42, breed: 0.27, hoog: 0.2 };
const TAS = { lang: 0.27, breed: 0.13, hoog: 0.31 };
/** Zo hoog zit het hengsel, waar de hand omheen gaat. */
const HENGSEL_M = { mandje: 0.38, tas: 0.44 };
const [KRAFT, KRAFT_DONKER, METAAL] = [kleur('#c39a68'), kleur('#8d6a42'), kleur('#3a3f45')];
const MEEST_ZICHTBAAR = 6;
const HOOGST_M = 0.3;

/** Eén product op ware grootte met zijn eigen etiket; wit gekleurd, zodat het etiket zijn eigen kleuren houdt. */
export function kleedProduct(id: string, { plek }: Productvel): THREE.BufferGeometry {
  const { vorm, maat } = product(id);
  const vormpje = maakHandvorm(vorm);
  const [u, v] = plek.get(id)!;
  const uv = vormpje.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * CEL + u, uv.getY(i) * CEL + v);
  vormpje.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3));
  return vormpje.scale(...maat);
}

type Maat = typeof MANDJE;

/** Vier wanden en een bodem, van binnen en van buiten te zien; naar onderen iets smaller. */
function bouwBak(bouw: Bouwer, { lang, breed, hoog }: Maat, smal: number, [buiten, binnen]: readonly [typeof KRAFT, typeof KRAFT]) {
  const hoeken = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([kx, kz]) => [(kx * lang) / 2, (kz * breed) / 2] as const);
  hoeken.forEach(([x0, z0], i) => {
    const [x1, z1] = hoeken[(i + 1) % 4]!;
    const [a, b, c, d] = [
      [x0 * smal, 0, z0 * smal], [x1 * smal, 0, z1 * smal], [x1, hoog, z1], [x0, hoog, z0],
    ] as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]];
    bouw.vlak([a, b, c, d], buiten);
    bouw.vlak([b, a, d, c], binnen);
  });
  const [x, z] = [(lang / 2) * smal, (breed / 2) * smal];
  bouw.vlak([[-x, 0.004, z], [x, 0.004, z], [x, 0.004, -z], [-x, 0.004, -z]], binnen);
  bouw.vlak([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], buiten);
}

/** Boog in de lengte, met het hoogste punt precies op `top`. */
function bouwHengsel(bouw: Bouwer, { lang, hoog }: Maat, top: number, z: number, dik: number, tint: typeof KRAFT) {
  const half = lang * 0.4;
  const boog = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-half, hoog - 0.02, z), new THREE.Vector3(-half * 0.8, top - 0.05, z * 0.4), new THREE.Vector3(-0.05, top - dik, 0),
    new THREE.Vector3(0.05, top - dik, 0), new THREE.Vector3(half * 0.8, top - 0.05, z * 0.4), new THREE.Vector3(half, hoog - 0.02, z),
  ]);
  bouw.neem(new THREE.TubeGeometry(boog, 14, dik, 5), tint);
}

/** Zet producten naast elkaar in een bak van `vakken` in de lengte. Wat lang is steekt er bovenuit, net als in het echt. */
function vul(producten: readonly string[], vel: Productvel, { lang, breed }: Maat, vakken: number, vloer: number) {
  return producten.slice(-MEEST_ZICHTBAAR).map((id, i) => {
    const { maat: [b, h, d] } = product(id);
    const vorm = kleedProduct(id, vel);
    // Wat plat en breed is, gaat er op zijn kant in.
    const opzijn = b > lang / vakken && b > h;
    if (opzijn) vorm.rotateZ(Math.PI / 2);
    // Een krant vouw je op: niets mag boven het hengsel uit, want daar zit de hand.
    else if (h > HOOGST_M) vorm.scale(1, HOOGST_M / h, 1);
    vorm.rotateY((i * 0.7) % 0.4).computeBoundingBox();
    const { min, max } = vorm.boundingBox!;
    const [kolom, rij] = [i % vakken, Math.floor(i / vakken)];
    // Wat breed is schuift naar het midden, zodat het niet door de wand steekt.
    const ruimte = Math.max(0, (lang * 0.88 - (max.x - min.x)) / 2);
    const x = THREE.MathUtils.clamp(((kolom + 0.5) / vakken - 0.5) * lang * 0.72, -ruimte, ruimte);
    const z = vakken * 2 >= producten.length && producten.length > vakken ? (rij - 0.5) * Math.min(breed * 0.4, d + 0.02) : 0;
    return vorm.translate(x - (min.x + max.x) / 2, vloer - min.y, z - (min.z + max.z) / 2);
  });
}

/** Naast elkaar in één hand, de laatste vooraan en op dezelfde hoogte vast. */
function inEenHand(producten: readonly string[], vel: Productvel): THREE.BufferGeometry[] {
  let voor = 0;
  const midden = Math.max(...producten.map((id) => product(id).maat[1])) / 2;
  return [...producten].reverse().map((id) => {
    const { maat: [, h, d] } = product(id);
    const vorm = kleedProduct(id, vel).translate(0, midden - h / 2, voor - d / 2);
    voor -= d;
    return vorm;
  });
}

/** Alles wat iemand draagt als één vorm, op ware grootte met de onderkant op nul: zo kost het één tekenopdracht. */
export function maakDraagvorm({ soort, producten }: Draagsel, vel: Productvel, tint: string): THREE.BufferGeometry {
  if (soort === 'los') return mergeGeometries(inEenHand(producten, vel))!;
  const bouw = new Bouwer(vel.vel);
  if (soort === 'mandje') {
    bouwBak(bouw, MANDJE, 0.84, [kleur(tint), kleur(tint, 0.5)]);
    bouwHengsel(bouw, MANDJE, HENGSEL_M.mandje, 0, 0.008, METAAL);
  } else {
    bouwBak(bouw, TAS, 0.96, [KRAFT, KRAFT_DONKER]);
    for (const kant of [-1, 1]) bouwHengsel(bouw, TAS, HENGSEL_M.tas, (kant * TAS.breed) / 2, 0.005, KRAFT_DONKER);
  }
  const inhoud = soort === 'mandje' ? vul(producten, vel, MANDJE, 3, 0.006) : vul(producten.slice(-2), vel, TAS, 2, 0.12);
  const samen = mergeGeometries([bouw.maak(), ...inhoud])!;
  for (const deel of inhoud) deel.dispose();
  return samen;
}
