import * as THREE from 'three';
import { maakFiguren } from '@/lib/3d/mensen/mensvorm';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import { PERRON_Y } from '@/lib/3d/spoor/wereld';
import { bouwGangen } from '@/lib/3d/station/bouwGangen';
import type { Wandeling } from './bouwLooproute';

const TEMPO = 2.2;
const PAUZE_S = 1.8;
const STAP_PER_M = 4.4;
/** De route is iets boven de vloer getekend. */
const BOVEN_VLOER = 0.4;
const CAMERA_M = 4.2;
const JIJ = { jas: '#ffcc33', broek: '#1d2b5c', huid: '#d9a57c', haar: '#3a2618', lengte: 1 };

type Lijn = THREE.CurvePath<THREE.Vector3>;

function maakLijn(stappen: THREE.Vector3[][]): Lijn {
  const punten = stappen.flat().filter((punt, i, alle) => i === 0 || punt.distanceTo(alle[i - 1]!) > 0.05);
  const lijn = new THREE.CurvePath<THREE.Vector3>();
  punten.slice(1).forEach((punt, i) => lijn.add(new THREE.LineCurve3(punten[i]!, punt)));
  return lijn;
}

/** Je ziet jezelf, met gele jas, de overstap lopen. De camera loopt achter je aan. */
export function maakMeeloper({ stappen }: Wandeling, { camera, bediening, zetOndergronds }: Toneel) {
  const lijn = maakLijn(stappen);
  const lengte = lijn.getLength();
  const jij = maakFiguren([JIJ]);
  const vloeren = stappen.map((punten) => punten.map((punt) => punt.clone().setY(punt.y - BOVEN_VLOER)));
  const groep = new THREE.Group().add(jij.groep, bouwGangen(vloeren));
  groep.visible = false;
  const [kijkrichting, doel] = [new THREE.Vector3(), new THREE.Vector3()];
  const diepste = Math.min(...vloeren.flat().map(({ y }) => y));
  let meters = 0;
  /** Waar je de gang in kwam; null boven de grond. */
  let gangbegin: number | null = null;
  let pauze = 0;

  const vloerOp = (m: number) => lijn.getPointAt(Math.min(1, m / lengte)).y - BOVEN_VLOER;
  /** Het onderste stuk trap past niet in de getekende schacht: daar zit de las. */
  const opOnderstukTrap = (m: number) => m < lengte && vloerOp(m) >= diepste + 0.3 && vloerOp(m) < PERRON_Y - 1.3;

  function zetNeer(sec: number) {
    if (pauze > 0) pauze -= sec;
    else meters += sec * TEMPO;
    if (meters >= lengte) [meters, pauze] = pauze > 0 ? [lengte, pauze] : [lengte, PAUZE_S];
    while (diepste < PERRON_Y - 2.5 && opOnderstukTrap(meters)) meters += 0.2;
    const deel = Math.min(1, meters / lengte);
    const plek = lijn.getPointAt(deel);
    const achter = lijn.getPointAt(Math.max(0, deel - 0.6 / lengte));
    const vooruit = lijn.getPointAt(Math.min(1, deel + 1.6 / lengte)).sub(achter).setY(0).normalize();
    const y = plek.y - BOVEN_VLOER;
    const inGang = diepste < PERRON_Y - 2.5 && y < diepste + 0.3;
    // Bij het in- en uitlopen van een gang verspringt het beeld, zoals een las in een film.
    const las = sec === 0 || inGang !== (gangbegin !== null);
    if (las) gangbegin = inGang ? meters : null;
    kijkrichting.lerp(vooruit, las ? 1 : Math.min(1, sec * 3)).normalize();
    const tempo = pauze > 0 ? 0 : 1;
    jij.zet(0, { x: plek.x, y, z: plek.z, hoek: Math.atan2(vooruit.x, -vooruit.z), pas: meters * STAP_PER_M, tempo });
    jij.klaar();
    doel.set(plek.x - kijkrichting.x * CAMERA_M, y + 2.55, plek.z - kijkrichting.z * CAMERA_M);
    // In een gang volgt de camera je eigen pad, zodat hij in een bocht niet door de muur gaat.
    if (gangbegin !== null && meters - CAMERA_M > gangbegin) doel.copy(lijn.getPointAt((meters - CAMERA_M) / lengte)).setY(y + 2.55);
    camera.position.lerp(doel, las ? 1 : Math.min(1, sec * 5));
    camera.lookAt(plek.x + kijkrichting.x * 2.5, y + 1.25, plek.z + kijkrichting.z * 2.5);
    return inGang;
  }

  return {
    groep,
    /** Begin vooraan de route, of stop met meelopen. */
    zet(aan: boolean) {
      groep.visible = aan;
      bediening.enabled = !aan;
      zetOndergronds(aan);
      [meters, pauze] = [0, 0];
      if (aan) zetNeer(0);
    },
    /** Geeft terug of je nu onder de grond loopt. */
    ververs(sec: number): boolean {
      if (meters >= lengte && pauze <= 0) meters = 0;
      return zetNeer(sec);
    },
  };
}
