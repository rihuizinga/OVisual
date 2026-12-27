import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, maakNavigatie, maakPoorten, volgRoute, type RustigeNavigatie } from '../../navigatie';
import type { maakMaterialen } from '../../spoor/materialen';
import type { Plaats } from '../../wereld/typen';
import { bouwStationswereld } from '../bouwStationswereld';
import type { Stationswereld } from '../typen';
import kaart from './testkaart.json';

const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
const WENSEN = { rolstoel: true, metKaart: true } as const;
const SEC = 0.1;
let station: Stationswereld;
let navigatie: RustigeNavigatie;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
  navigatie = maakNavigatie({ vloeren: station.vloeren, hindernissen: station.hindernissen });
});
afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

const opPerron = (id: string): Plaats => station.plekken.find(({ vloer, soort }) => vloer === id && soort === 'wachtplek')!;

/** Loopt de route echt, en geeft elke vloer waar iemand op stond. */
function rijd(van: Plaats, naar: Plaats): Set<string> {
  const route = navigatie.route(van, naar, WENSEN);
  expect(route).not.toBeNull();
  const loper = beginRoute(van, route!, 1.2, 0, WENSEN);
  const poorten = maakPoorten(station.vloeren, station.poorten!.gaDoor, station.poorten!.isDoor);
  const gezien = new Set<string>();
  let stand = 'onderweg';
  for (let t = 0; t < 400 && stand === 'onderweg'; t += SEC) {
    station.ververs(SEC, loper.plek);
    stand = volgRoute(navigatie, loper, SEC, undefined, station.liften, poorten);
    // Tussen twee verdiepingen is er alleen de cabine.
    gezien.add(navigatie.vloerBij(loper.plek)?.id ?? (loper.lift ? 'cabine' : 'geen vloer'));
  }
  expect(stand).toBe('klaar');
  return gezien;
}

test.each(['perron-1-2', 'perron-3-4'])('met een rolstoel naar en van %s: door de gewone deur, het brede poortje en de lift', (perron) => {
  // Precies voor de draaideur: wie loopt, gaat daar rechtdoor.
  const buiten = station.plekken.find(({ id }) => id === 'ingang-oost-midden')!;
  for (const [van, naar] of [[buiten, opPerron(perron)], [opPerron(perron), buiten]] as const) {
    const gezien = [...rijd(van, naar)];
    expect(gezien).toContain('deur-oost-gewoon');
    expect(gezien.some((id) => id.startsWith(`lift:${perron}:`))).toBe(true);
    expect(gezien.filter((id) => /^(poortje|liftpoortje)/.test(id)).every((id) => /^(poortje-14|liftpoortje)/.test(id))).toBe(true);
    expect(gezien.filter((id) => id === 'geen vloer' || /^(draaideur|trap|roltrap)/.test(id))).toEqual([]);
  }
});

test.each(['1', '2', '3', '4'])('naar en van spoor %s neem je de trap, tenzij je om de lift vraagt', (spoor) => {
  const plekken = station.plekken.filter(({ soort, sporen }) => soort === 'wachtplek' && sporen?.includes(spoor));
  const ingangen = station.plekken.filter(({ id }) => /^ingang-(oost-midden|zuid-west|noord)$/.test(id));
  expect([plekken.length > 5, ingangen.length]).toEqual([true, 3]);
  const metLift = (van: Plaats, naar: Plaats, wensen: object) =>
    navigatie.route(van, naar, { metKaart: true, ...wensen })!.some((plek) => navigatie.vloerBij(plek)?.soort === 'lift');
  for (const buiten of ingangen) {
    for (const plek of plekken) {
      expect(metLift(buiten, plek, {})).toBe(false);
      expect(metLift(plek, buiten, {})).toBe(false);
    }
    expect(metLift(buiten, plekken[0]!, { zonderTrappen: true })).toBe(true);
  }
});
