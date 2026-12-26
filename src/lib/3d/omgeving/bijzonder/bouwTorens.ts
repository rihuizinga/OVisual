import * as THREE from 'three';
import { afstandKm } from '@/lib/afstand';
import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../spoor/wereld';
import { doos, maakBouwer, type Bouwer, type Plek3, type Verf } from '../pand/bouwer';
import { maakVormVan } from '../pand/leesTegel';
import { pakIn } from '../pand/pakIn';
import { MATERIAAL, RAAM } from '../pand/typen';
import type { Toren, Torendeel } from './typen';

const ZICHTBAAR_KM = 3;

function bouwDeel(bouwer: Bouwer, [x, z]: readonly [number, number], hoek: number, deel: Torendeel) {
  const { zijden, onder, boven, van, tot, kleur, materiaal, raam = 'geen' } = deel;
  const verf: Verf = { gebouw: 1, kleur, materiaal: MATERIAAL[materiaal], detail: [RAAM[raam], 0, 200, van * 4] };
  // De breedte is van vlak tot vlak; de hoeken liggen iets verder.
  const straal = (breed: number) => breed / 2 / Math.cos(Math.PI / zijden);
  const punt = (i: number, breed: number, y: number): Plek3 => {
    const h = hoek + ((i + 0.5) * 2 * Math.PI) / zijden;
    return [x + Math.sin(h) * straal(breed), y, z - Math.cos(h) * straal(breed)];
  };
  const helling = Math.atan2((onder - boven) / 2, tot - van);
  for (let i = 0; i < zijden; i++) {
    const h = hoek + ((i + 1) * 2 * Math.PI) / zijden;
    const normaal: Plek3 = [Math.sin(h) * Math.cos(helling), Math.sin(helling), -Math.cos(h) * Math.cos(helling)];
    const [a, b, c, d] = [punt(i + 1, onder, van), punt(i, onder, van), punt(i, boven, tot), punt(i + 1, boven, tot)];
    bouwer.vierhoek([a, b, c, d], normaal, verf, [Math.hypot(a[0] - b[0], a[2] - b[2]), tot - van], van);
  }
  const dek: Verf = { ...verf, materiaal: MATERIAAL.lei, kleur: [120, 116, 108], detail: [0, 0, 200, 0] };
  const midden: Plek3 = [x, tot, z];
  for (let i = 0; i < zijden; i++) {
    for (const plek of [midden, punt(i + 1, boven, tot), punt(i, boven, tot)]) {
      bouwer.hoek(plek, [0, 1, 0], [plek[0] - x, plek[2] - z, 1, 40], [0.02, 0.02, 0.02], dek);
    }
  }
}

/** Het midden van de toren, of zijn vier hoeken. */
function plaatsen([x, z]: readonly [number, number], hoek: number, { hoekpunten }: Torendeel): readonly (readonly [number, number])[] {
  if (!hoekpunten) return [[x, z]];
  const straal = hoekpunten / Math.SQRT2;
  return [1, 3, 5, 7].map((achtste) => {
    const h = hoek + (achtste * Math.PI) / 4;
    return [x + Math.sin(h) * straal, z - Math.cos(h) * straal];
  });
}

/** Vier wieken met een roede en hekwerk; ze staan stil in een kruis. */
function bouwWieken(bouwer: Bouwer, [x, z]: readonly [number, number], hoek: number, { hoogte, vlucht }: NonNullable<Toren['wieken']>) {
  const [vx, vz] = [Math.sin(hoek), -Math.cos(hoek)];
  const verf: Verf = { gebouw: 1, kleur: [172, 164, 146], materiaal: MATERIAAL.stuc, detail: [0, 0, 0, 80] };
  const [mx, mz] = [x + vx * 4, z + vz * 4];
  for (let w = 0; w < 4; w++) {
    const draai = Math.PI / 4 + (w * Math.PI) / 2;
    const [opzij, omhoog] = [Math.sin(draai), Math.cos(draai)];
    for (let i = 1; i <= 14; i++) {
      const ver = (vlucht / 2) * (i / 14);
      const plek: Plek3 = [mx - vz * opzij * ver, hoogte + omhoog * ver, mz + vx * opzij * ver];
      doos(bouwer, [plek[0], plek[1] - 0.45, plek[2]], [0.34, 0.9, 0.24], -hoek, verf);
      if (i < 3) continue;
      const dwars: Plek3 = [plek[0] - vz * -omhoog * 0.9, plek[1] + opzij * 0.9, plek[2] + vx * -omhoog * 0.9];
      doos(bouwer, [dwars[0], dwars[1] - 0.4, dwars[2]], [0.9, 0.8, 0.06], -hoek, verf);
    }
  }
}

/** Torens en molens in de buurt, in één vorm. Null als er hier geen zijn. */
export function bouwTorens(torens: readonly Toren[], midden: Coordinaat, materiaal: THREE.Material): THREE.Mesh | null {
  const dichtbij = torens.filter((toren) => afstandKm(toren, midden) < ZICHTBAAR_KM);
  if (dichtbij.length === 0) return null;
  const bouwer = maakBouwer(400);
  const naar = maakProjectie(midden);
  for (const { lat, lng, hoek, delen, wieken } of dichtbij) {
    const plek = naar([lat, lng]);
    const draai = THREE.MathUtils.degToRad(hoek);
    for (const deel of delen) for (const plaats of plaatsen(plek, draai, deel)) bouwDeel(bouwer, plaats, draai, deel);
    if (wieken) bouwWieken(bouwer, plek, draai, wieken);
  }
  const vorm = new THREE.Mesh(maakVormVan(pakIn(bouwer.klaar())), materiaal);
  vorm.castShadow = vorm.receiveShadow = true;
  return vorm;
}
