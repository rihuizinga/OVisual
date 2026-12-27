import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { nsLogo, NS_BLAUW, NS_GEEL } from '../../../merken/ns';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { buis, doos, stang, verf, voegSamen, zacht, type Vorm } from '../../basis/vormen';
import { DONKERSTAAL, licht, STAAL, WIT, ZWART } from '../../onderdelen/verven';
import type { Reisbalie } from '../../typen';
import { maakBand } from './opschrift';
import { BALIE, BAND_Y, LOKET_HALF, omtrek, opBalie, PLEKKEN, WERKBLAD_Y } from './plan';

const PLINT_M = 0.15;
/** Glanzend zilvergrijs metaal. */
const PANEEL = { kleur: '#8f959a', ruw: 0.2, metaal: 0.4 };
const NAAD = { kleur: '#5c6266', ruw: 0.6 };

/** Dichte of holle ring met de vorm van de balie. */
function ring(buiten: number, binnen: number | null, onder: number, boven: number): THREE.BufferGeometry {
  const naar = (extra: number) => omtrek(extra).map(([x, z]) => new THREE.Vector2(x, -z));
  const vorm = new THREE.Shape(naar(buiten));
  if (binnen !== null) vorm.holes.push(new THREE.Path(naar(binnen)));
  return new THREE.ExtrudeGeometry(vorm, { depth: boven - onder, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, onder, 0);
}

/** Alleen de achterste lange kant is dicht genoeg voor een deur; die heeft een rond slotje. */
function deur(): Vorm[] {
  const z = -(BALIE.diep / 2 + 0.004);
  return [
    ...[-0.38, 0.38].map((x) => doos([0.012, 0.86, 0.01], [x, PLINT_M + 0.04, z], ZWART)),
    doos([0.77, 0.012, 0.01], [0, WERKBLAD_Y - 0.06, z], ZWART),
    doos([0.05, 0.05, 0.02], [0.3, 0.68, z], STAAL),
  ];
}

/** Stoel, werkblad, scherm op een arm en het witte achterpaneel. */
const binnenwerk = (): Vorm[] => [
  zacht([1.12, 0.05, 0.56], [0, WERKBLAD_Y - 0.03, 0.68], WIT, 0.02),
  zacht([1.0, 0.04, 0.36], [0, 0.72, 0.5], WIT, 0.02),
  buis(0.03, 0.42, [0, 0, -0.02], STAAL, 8),
  buis(0.24, 0.03, [0, 0, -0.02], DONKERSTAAL, 14),
  zacht([0.44, 0.08, 0.42], [0, 0.4, -0.02], ZWART, 0.03),
  zacht([0.42, 0.5, 0.06], [0, 0.52, -0.25], ZWART, 0.03),
  stang([0.62, 1.1, 0.3], [0.62, 1.42, 0.3], 0.015, STAAL),
  stang([0.62, 1.42, 0.3], [0.44, 1.46, 0.34], 0.015, STAAL),
  zacht([0.46, 0.29, 0.03], [0.36, 1.32, 0.38], ZWART, 0.01),
  doos([1.1, BAND_Y - WERKBLAD_Y, 0.03], [0, WERKBLAD_Y, -0.66], WIT),
];

/** Dunne stijlen tussen de ruiten en smalle naden in de panelen eronder. */
function stijlen(): Vorm[] {
  const punten = omtrek().filter((_, i) => i > 0 && (i - 1) % 9 % 4 === 0);
  return punten.flatMap(([x, z]) => [
    buis(0.017, BAND_Y - WERKBLAD_Y, [x, WERKBLAD_Y, z], STAAL, 6),
    buis(0.007, WERKBLAD_Y - PLINT_M, [x, PLINT_M, z], NAAD, 4),
  ]);
}

function glas(plaats: Bouwplaats) {
  const r = BALIE.diep / 2;
  // Van de rechterkant van het loket rondom naar de linkerkant; het loket zelf is open.
  const lijn: Punt[] = [[LOKET_HALF, r], ...omtrek().slice(1), [-LOKET_HALF, r]];
  plaats.vlak('glas').wand(lijn.map(opBalie), WERKBLAD_Y, BAND_Y, { onder: 1 });
}

/** Zet de balie neer en geeft terug waar de medewerkers en de reiziger staan. */
export function zetBalie(plaats: Bouwplaats, open: () => boolean): Reisbalie {
  plaats.laag = 'boven';
  const heel = voegSamen([
    verf(ring(-0.06, -0.12, 0, PLINT_M), NAAD),
    verf(ring(0, -0.05, PLINT_M, WERKBLAD_Y), PANEEL),
    verf(ring(0.02, -0.04, BAND_Y - 0.03, BALIE.hoog), STAAL),
    verf(ring(0.03, null, BALIE.hoog, BALIE.hoog + 0.02), PANEEL),
    verf(ring(-0.04, null, BAND_Y + 0.02, BAND_Y + 0.05), licht('#fff1d8', 0.22)),
    ...stijlen(), ...deur(), ...binnenwerk(),
  ]);
  const hoek = THREE.MathUtils.degToRad(BALIE.graden);
  plaats.lak(heel.rotateY(Math.PI - hoek).translate(BALIE.v, 0, BALIE.u));
  glas(plaats);
  plaats.los(maakBand());
  const logo = plaats.borden.beeld('balielogo', 192, 64, (stift) => {
    stift.fillStyle = NS_GEEL;
    stift.fillRect(0, 0, 192, 64);
    stift.translate(42, 11);
    nsLogo(NS_BLAUW)(stift, 108, 42);
  });
  const [lv, lu] = opBalie([0, -0.64]);
  plaats.borden.hang('boven', logo, [1.08, 0.36], { x: lv, y: BAND_Y - 0.2, z: lu, graden: BALIE.graden });
  plaats.hindernis(omtrek(0.05).map(opBalie), 0, BALIE.hoog);
  const rand = 0.25;
  const [b, d] = [BALIE.lang / 2 + rand, BALIE.diep / 2 + rand];
  const hoeken = [[-b, -d], [b, -d], [b, d], [-b, d]].map(([x, z]) => opBalie([x!, z!])) as [Punt, Punt, Punt, Punt];
  plaats.contact(hoeken, 0);
  return zetPlekken(plaats, open);
}

function zetPlekken({ stelsel, ...plaats }: Bouwplaats, open: () => boolean): Reisbalie {
  const stand = ({ x, z, kijkt }: { x: number; z: number; kijkt: number }) => {
    const [wx, wz] = stelsel.naarWereld(...opBalie([x, z]));
    return { x: wx, y: 0, z: wz, hoek: stelsel.hoek(THREE.MathUtils.degToRad(BALIE.graden + kijkt)) };
  };
  const { zit, sta, loket } = PLEKKEN;
  plaats.plekken.push({ ...stand(loket), id: 'reisinformatie', soort: 'informatie', sporen: [], naam: 'Reisinformatie', vloer: 'hal' });
  return { zit: stand(zit), sta: stand(sta), loket: stand(loket), open, tijdGeschat: true };
}
