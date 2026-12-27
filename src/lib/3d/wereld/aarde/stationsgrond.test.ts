import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakBuitengrond } from '../../omgeving/straat';
import type { Gronddeel } from '../../omgeving/straat/typen';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import { laadKaart, type Proefcode } from '../../station/algemeen/proef/laad';
import { bouwStationswereld } from '../../station/bouwStationswereld';
import type { Vloer } from '../typen';
import { leesDelft } from '../plaats/delftseStraat';

/** Zo hoog hangt de camera achter je boven de vloer. */
const CAMERA_M = 2.35;
const OMLAAG = new THREE.Vector3(0, -1, 0);
const vak = (x: number): Punt[] => [[x, 380], [x + 10, 380], [x + 10, 390], [x, 390]];
/** Gewoon water en een diepe gracht, ver van het station: het zwaarste geval. */
const WATER: Gronddeel[] = [
  { soort: 'water', peil: 'water', ringen: [vak(300)] },
  { soort: 'water', peil: 'water', ringen: [vak(320)], diepte: 2.25 },
];

/** Punten om de twee meter op een vlakke vloer onder de straat. Een helling komt vanzelf door de grond heen, die telt niet mee. */
function plekken({ vlak, hoogte }: Vloer): THREE.Vector3[] {
  const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
  const hoogtes = vlak.map(([x, z]) => hoogte(x, z));
  if (Math.max(...hoogtes) > -2 || Math.max(...hoogtes) - Math.min(...hoogtes) > 0.1) return [];
  const uit: THREE.Vector3[] = [];
  for (let x = Math.min(...xs) + 0.3; x < Math.max(...xs); x += 2) {
    for (let z = Math.min(...zs) + 0.3; z < Math.max(...zs); z += 2) {
      if (ligtIn([x, z], vlak)) uit.push(new THREE.Vector3(x, hoogte(x, z), z));
    }
  }
  return uit;
}

async function bouw(code: Proefcode | 'DT') {
  if (code === 'DT') return bouwStationswereld((await leesDelft()).plattegrond, code)!;
  const { plattegrond, voorzieningen } = laadKaart(code);
  return bouwStationswereld(plattegrond, code, { algemeen: true, voorzieningen })!;
}

test.each(['DT', 'UT'] as const)('in %s ligt de grond nergens tussen de vloer onder de straat en je camera', async (code) => {
  const station = await bouw(code);
  const grond = { foto: new THREE.Texture(), cirkel: { value: new THREE.Vector3() }, zetCirkel: () => {} };
  const straat = maakBuitengrond({
    grond, midden: { lat: 52, lng: 4.36 }, kaart: { delen: WATER },
    openingen: [...station.gaten, ...station.vervangt], vraagBeeld: () => {},
  });
  const foto = straat.groep.children[0]!;
  foto.updateMatrixWorld();
  const punten = station.vloeren.map((vloer) => ({ id: vloer.id, plekken: plekken(vloer) })).filter((vloer) => vloer.plekken.length);
  expect(punten.length).toBeGreaterThan(0);
  const geraakt = punten.filter((vloer) => vloer.plekken.some((plek) => {
    const camera = plek.clone().setY(plek.y + CAMERA_M);
    return new THREE.Raycaster(camera, OMLAAG, 0, CAMERA_M).intersectObject(foto).length > 0;
  }));
  expect(geraakt.map(({ id }) => id)).toEqual([]);
  straat.opruimen();
  station.opruimen();
});

/**
 * De app legt alleen straten waar een station een gebouw van de kaart vervangt. Komt er zo een bij, zet hem dan in de test hierboven.
 * Amersfoort vervangt ook iets, maar heeft geen vloer onder de straat.
 */
test.each(['RTD', 'GVC', 'GV', 'DTCP', 'SDM', 'ASD', 'SHL', 'HT', 'HTN', 'CL'] as const)('in %s ligt deze grond er niet', async (code) => {
  const station = await bouw(code);
  expect(station.vervangt).toEqual([]);
  station.opruimen();
});
