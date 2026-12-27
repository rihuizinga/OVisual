import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Coordinaat } from '@/services/ov/types';
import { omtrekVan } from './markt/gevels/top';
import { maakNagebouwd, type Bouwsel } from './nagebouwd';

/** Het middelpunt van station Delft; de plekken hieronder zijn in meters daaromheen. */
const HOEK: Coordinaat = { lat: 52.0066680908203, lng: 4.35638904571533 };

/**
 * De trapgevel op het gele herenhuis aan het water, BAG 0503100000026605. Het Kadaster maakt er een dakkapel van.
 * Gemeten: plek en breedte van het uitspringende middenstuk (BAG) en de hoogte, 14,9 meter boven de straat (AHN).
 * Dat het treden zijn en er witte banden zijn komt van een beschrijving van foto's; hun aantal, de goot en het raam zijn geschat.
 */
export const TRAPGEVEL = {
  van: [117.1, -55.6], tot: [119.7, -51.5], voet: 11.1, goot: 11.6, top: 15.2, dik: 0.4, uit: 0.16,
} as const;
const [GEEL, WIT, GLAS, HOUT] = ['#ddd3b0', '#ece8dc', '#39444c', '#f1efe8'];

const verf = (vorm: THREE.BufferGeometry, kleur: string) => {
  const los = vorm.index ? vorm.toNonIndexed() : vorm;
  if (los !== vorm) vorm.dispose();
  const [{ count }, { r, g, b }] = [los.getAttribute('position'), new THREE.Color(kleur)];
  los.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
  return los.deleteAttribute('uv');
};
/** Een blok met zijn achterkant op de gevel. */
const blok = (x: number, y: number, [breed, hoog, diep]: readonly [number, number, number], kleur: string, achter = 0) =>
  verf(new THREE.BoxGeometry(breed, hoog, diep).translate(x, y, achter + diep / 2), kleur);

/** De gevel recht van voren: x naar rechts, y omhoog, z naar het water toe. */
export function bouwTrapgevel(): THREE.BufferGeometry {
  const { van, tot, voet, goot, top, dik } = TRAPGEVEL;
  const half = Math.hypot(tot[0] - van[0], tot[1] - van[1]) / 2;
  const rechts = omtrekVan('trap', half, goot, top);
  const rand = [[half, voet], ...rechts, ...rechts.toReversed().map(([x, y]) => [-x, y]), [-half, voet]] as const;
  const vlak = new THREE.Shape(rand.map(([x, y]) => new THREE.Vector2(x, y)));
  const muur = new THREE.ExtrudeGeometry(vlak, { depth: dik, bevelEnabled: false });
  const delen = [verf(muur.translate(0, 0, -dik), GEEL!)];
  // Een witte deksteen op elke trede, en een witte band onder elke tweede.
  const treden = rechts.filter((_, i) => i % 2 === 1);
  treden.forEach(([x, y], i) => {
    const binnen = treden[i + 1]?.[0] ?? 0;
    const breed = x - binnen + 0.12;
    const steen = (midden: number, lang: number) => blok(midden, y + 0.06, [lang, 0.12, dik + 0.16], WIT!, -dik - 0.08);
    if (binnen) delen.push(...[-1, 1].map((kant) => steen(kant * (binnen + breed / 2 - 0.06), breed)));
    else delen.push(steen(0, 2 * x + 0.16));
    if (i % 2 === 0) delen.push(blok(0, y - 0.35, [2 * x, 0.14, 0.04], WIT!));
  });
  const raam = goot + 0.15;
  delen.push(
    blok(0, goot - 0.3, [2 * half, 0.22, 0.1], WIT!),
    blok(0, raam + 0.75, [1.2, 1.5, 0.05], HOUT!), blok(0, raam + 0.75, [1, 1.3, 0.06], GLAS!),
    blok(0, raam + 0.95, [1, 0.06, 0.08], HOUT!), blok(0, raam + 0.75, [0.06, 1.3, 0.08], HOUT!),
    blok(0, raam - 0.05, [1.4, 0.1, 0.14], WIT!), blok(0, raam + 1.58, [1.4, 0.16, 0.08], WIT!),
  );
  const vorm = mergeGeometries(delen);
  delen.forEach((deel) => deel.dispose());
  return vorm;
}

function bouw(): Bouwsel {
  const { van, tot, uit } = TRAPGEVEL;
  const [dx, dz] = [tot[0] - van[0], tot[1] - van[1]];
  const lang = Math.hypot(dx, dz);
  // Naar het water toe is het westen.
  const [nx, nz] = [-dz / lang, dx / lang];
  const stof = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const gevel = new THREE.Mesh(bouwTrapgevel(), stof);
  gevel.castShadow = gevel.receiveShadow = true;
  gevel.position.set((van[0] + tot[0]) / 2 + nx * uit, 0, (van[1] + tot[1]) / 2 + nz * uit);
  gevel.rotation.y = Math.atan2(nx, nz);
  return { vorm: new THREE.Group().add(gevel), opruimen: () => stof.dispose() };
}

export const maakTrapgevel = () => maakNagebouwd(HOEK, bouw);
