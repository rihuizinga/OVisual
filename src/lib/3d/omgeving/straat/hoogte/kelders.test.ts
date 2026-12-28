import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { pakUit } from '@/lib/wegen/inpakken';
import vast from '@/services/omgeving/kaarten/DT.json';
import type { Plattegrond } from '@/services/ov/types';
import type { maakMaterialen } from '../../../spoor/materialen';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import { bouwStationswereld } from '../../../station/bouwStationswereld';
import kaart from '../../../station/delft/testkaart.json';
import { ondergrondvlakken } from '../buitengrond';
import { leesKaart } from '../kaart/leesKaart';
import { maakOndergrond } from '../ondergrond';
import { maakGolf } from './golf';

const midden = { lat: 52.0066680908203, lng: 4.35638904571533 };
const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
/** Zo hoog moet het boven elke vloer vrij zijn. */
const VRIJ_M = 2.4;
/**
 * Boven de westkant van stalling 2 zakt de echte straat zo ver weg dat het plafond er schuin is. Wie de gemeten hoogte aanzet, past
 * daar ook het vlakke deel van het plafond op aan; zie `docs/stalling-delft.md`.
 */
const VRIJ_ONDER_TUIN_M = 1.35;

/** Punten om de twee meter binnen een vloer. */
function plekkenIn(vlak: readonly Punt[]): Punt[] {
  const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
  const uit: Punt[] = [];
  for (let x = Math.min(...xs) + 1; x < Math.max(...xs); x += 2) {
    for (let z = Math.min(...zs) + 1; z < Math.max(...zs); z += 2) if (ligtIn([x, z], vlak as Punt[])) uit.push([x, z]);
  }
  return uit;
}

test.each([0, 1])('de foto onder de straat hangt nergens in een hal, op een perron of in de stalling (hoogte %i)', (deel) => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
  const grond = pakUit(vast.grond as never);
  const delen = leesKaart([...grond.terrein, ...grond.wegdelen], midden);
  const foto = maakOndergrond(new THREE.Texture(), ondergrondvlakken(delen, station.gaten), 420, maakGolf({ midden, deel }));
  foto.updateMatrixWorld();
  const [straal, omlaag] = [new THREE.Raycaster(), new THREE.Vector3(0, -1, 0)];
  expect(delen.filter(({ peil }) => peil === 'water').length).toBeGreaterThan(10);
  const [fout, soorten] = [new Set<string>(), new Set<string>()];
  for (const { id, vlak, hoogte } of station.vloeren) {
    const vrij = deel && id === 'stallingtuin' ? VRIJ_ONDER_TUIN_M : VRIJ_M;
    for (const [x, z] of plekkenIn(vlak)) {
      const vloer = hoogte(x, z);
      if (vloer > -0.5) continue;
      soorten.add(id);
      straal.set(new THREE.Vector3(x, 5, z), omlaag);
      const y = straal.intersectObject(foto)[0]?.point.y;
      if (y !== undefined && y > vloer && y < vloer + vrij) fout.add(`${id}: ${(y - vloer).toFixed(1)} m boven de vloer`);
    }
  }
  expect([...soorten]).toEqual(expect.arrayContaining(['fietsenstalling', 'perron-1-2', 'perron-3-4']));
  expect([...fout]).toEqual([]);
  station.opruimen();
  vi.restoreAllMocks();
});
