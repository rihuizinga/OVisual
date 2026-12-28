import * as THREE from 'three';
import { laatTekeningLos } from '@/lib/3d/licht/zuinig';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { nsLogo } from '../../../merken/ns';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { Oppervlak } from '../../basis/oppervlak';
import { tekenvel, type Stift } from '../../basis/tekenvel';
import { hangGevelklokken } from './gevelklok';
import { BOOG, PUI_V } from '../gemeentepui/plan';
import { GEVEL_Y } from '../plan';
import { PATIO_Y } from './dakplan';

const [BREED, HOOG, REGEL] = [1024, 256, 128];
type Tekst = 'gemeente' | 'station';
/** Breedte van de tekst op het vel. */
const LANG: Record<Tekst, number> = { gemeente: 900, station: 560 };

function tekenLetters(stift: Stift) {
  stift.fillStyle = '#ffffff';
  stift.textBaseline = 'middle';
  stift.font = `600 100px ${BORDLETTER}`;
  // Wit met een paarsblauwe gloed.
  [stift.shadowColor, stift.shadowBlur] = ['#6f63ff', 14];
  stift.fillText('Gemeente Delft', 12, 68, LANG.gemeente - 24);
  stift.shadowBlur = 0;
  stift.save();
  stift.translate(12, REGEL + 28);
  nsLogo('#ffffff')(stift, 186, 72);
  stift.restore();
  stift.fillText('Delft', 236, REGEL + 68, LANG.station - 250);
}

interface Plek {
  tekst: Tekst;
  v: number;
  u: number;
  y: number;
  /** Kant naar buiten, in graden: 0 is het noorden van het station, 90 het Stationsplein. */
  uit: number;
  hoog: number;
}

/** Midden van de donkere strook boven de overstek; de letters zijn bijna net zo hoog als die strook. */
const [STROOK_Y, HOOG_M, VOOR_M] = [(GEVEL_Y + PATIO_Y) / 2, 1.2, 0.12];
const inStrook = { y: STROOK_Y, hoog: HOOG_M };

/** In de donkere strook onder de ramen, een paar meter van de hoek. Dat komt van foto's van de eigenaar, de maten zijn geschat. */
export const PLEKKEN: readonly Plek[] = [
  { tekst: 'gemeente', v: -34, u: 22.85, uit: 157.7, ...inStrook },
  { tekst: 'station', v: 29.2, u: 5.6, uit: 77, ...inStrook },
  { tekst: 'station', v: 13, u: 15.4, uit: 180, ...inStrook },
  { tekst: 'gemeente', v: 1.9, u: -90.5, uit: 67.8, ...inStrook },
  { tekst: 'gemeente', v: -47.2, u: -41.6, uit: -76.1, ...inStrook },
  { tekst: 'station', v: -12, u: -95.7, uit: -22.3, ...inStrook },
];

/** In de hal, tegen de glazen pui boven in de boog van de gemeente. De plek volgt foto's van de eigenaar, de maat is geschat. */
const BINNEN: Plek = { tekst: 'gemeente', v: PUI_V + 0.88, u: BOOG.u, y: 3.03, uit: 90, hoog: 0.34 };

/** Rechts naast "Delft" aan de waterkant en aan de kant van het oude station. */
export const KLOKKEN = [PLEKKEN[1]!, PLEKKEN[2]!].map(({ v, u, y, uit, hoog }) => {
  const [hoek, opzij] = [THREE.MathUtils.degToRad(uit), (LANG.station / REGEL) * hoog * 0.5 + 2];
  const [nv, nu] = [Math.sin(hoek), -Math.cos(hoek)];
  return { v: v + nv * VOOR_M + nu * opzij, u: u + nu * VOOR_M - nv * opzij, y, uit, hoog: hoog * 0.7 };
});

/** Losse witte letters zonder bord erachter, die 's avonds oplichten. Samen één tekenopdracht. */
export function hangLetters(plaats: Bouwplaats) {
  hangGevelklokken(plaats, KLOKKEN);
  const vlak = new Oppervlak();
  for (const { tekst, v, u, y, uit, hoog } of [...PLEKKEN, BINNEN]) {
    const hoek = THREE.MathUtils.degToRad(uit);
    const [nv, nu] = [Math.sin(hoek), -Math.cos(hoek)];
    // Wie ervoor staat, leest van links naar rechts.
    const [lv, lu] = [nu, -nv];
    const half = ((LANG[tekst] / REGEL) * hoog) / 2;
    const [boven, rechts] = [tekst === 'gemeente' ? 1 : 0.5, LANG[tekst] / BREED];
    const hoekpunt = (kant: number, op: number) =>
      [v + nv * VOOR_M + lv * half * kant, y + (hoog / 2) * op, u + nu * VOOR_M + lu * half * kant] as const;
    vlak.vierhoek(
      [hoekpunt(-1, -1), hoekpunt(1, -1), hoekpunt(1, 1), hoekpunt(-1, 1)],
      [[0, boven - 0.5], [rechts, boven - 0.5], [rechts, boven], [0, boven]],
    );
  }
  const beeld = new THREE.CanvasTexture(tekenvel(BREED, HOOG, tekenLetters));
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 8;
  laatTekeningLos(beeld);
  plaats.los(new THREE.Mesh(vlak.bouw(), new THREE.MeshStandardMaterial({
    map: beeld, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.5, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  })));
}
