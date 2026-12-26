import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, maakDrukte, maakNavigatie, maakPoorten, volgRoute, type Loper } from '../../navigatie';
import { delftseStoep } from '../../navigatie/test/delftseStoep';
import { opzij, poortmaat, voorbij } from '../../navigatie/vloeren/poort';
import type { Plaats, Stand } from '../../wereld/typen';
import { laadKaart } from '../algemeen/proef/laad';
import { bouwStationswereld } from '../bouwStationswereld';
import kaart from '../delft/testkaart.json';
import { check } from './bediening';
import { kiesKanten } from './rij';
import { maakPoortstand, type Ganger } from './stand';

beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterAll(() => vi.restoreAllMocks());

const WEG: Plaats = { x: 0, y: 500, z: 0 };
const HZ = 20;

function maakProef(code: 'DT' | 'UT' | 'GV') {
  const bron = code === 'DT' ? { plattegrond: kaart as unknown as Plattegrond, voorzieningen: [] } : laadKaart(code);
  const station = bouwStationswereld(bron.plattegrond, code, { voorzieningen: bron.voorzieningen, algemeen: true, poortjesDicht: true })!;
  const navigatie = maakNavigatie(station);
  const plek = (soort: string, i = 0) => station.plekken.filter((een) => een.soort === soort)[i]!;
  const ding = (id: string) => station.bedienbaar.find((een) => een.id === id)!;
  const namen = (id: string) => ding(id).handelingen().map(({ naam }) => naam);
  const vloer = (id: string) => station.vloeren.find((een) => een.id === id)!;
  const wacht = (sec: number, ik: Plaats = WEG) => {
    for (let t = 0; t < sec * HZ; t++) station.ververs(1 / HZ, ik);
  };
  const doe = (id: string, naam: string) => ding(id).handelingen().find((een) => een.naam === naam)!.doe();
  return { station, navigatie, plek, ding, namen, vloer, wacht, doe };
}

/** Laat mensen echt lopen, met de poortjes van het station. Telt wie er aankwam en wie er zonder eigen beurt door een poortje ging. */
function laatLopen({ station, navigatie }: ReturnType<typeof maakProef>, paren: readonly (readonly [Stand, Stand])[], sec: number) {
  const poorten = maakPoorten(station.vloeren, station.poorten.gaDoor, station.poorten.isDoor);
  const lopers = paren.map(([van, naar]): Loper => {
    const route = navigatie.route(van, naar, { metKaart: true });
    expect(route, JSON.stringify([van, naar])).not.toBeNull();
    return beginRoute(van, route!, 1.4, van.hoek, { metKaart: true });
  });
  const klaar = new Set<Loper>();
  const drukte = maakDrukte();
  let [gangen, zonderBeurt] = [0, 0];
  const deuren = station.vloeren.filter(({ poort }) => poort)
    .map((vloer) => ({ vloer, maat: poortmaat(vloer), y: vloer.hoogte(...vloer.vlak[0]!) }));
  for (let t = 0; t < sec * HZ && klaar.size < lopers.length; t++) {
    station.ververs(1 / HZ, WEG);
    drukte.zet(lopers.filter((loper) => !klaar.has(loper)));
    for (const loper of lopers) {
      if (klaar.has(loper)) continue;
      const [van, gang] = [loper.plek, loper.poort];
      if (volgRoute(navigatie, loper, 1 / HZ, drukte, station.liften, poorten) !== 'onderweg') klaar.add(loper);
      // Wie de lijn van de deurtjes over gaat, moet daar op dat moment zelf aan de beurt zijn.
      const door = deuren.find(({ maat }) => voorbij(maat, van) * voorbij(maat, loper.plek) < 0 && Math.abs(opzij(maat, van)) < 0.5);
      if (!door || Math.abs(van.y - door.y) > 1) continue;
      gangen++;
      if (gang?.poort.vloer !== door.vloer || gang.fase !== 'door') zonderBeurt++;
    }
  }
  const aan = lopers.filter(({ plek }, i) => Math.hypot(plek.x - paren[i]![1].x, plek.z - paren[i]![1].z) < 1);
  return { aan: aan.length, gangen, zonderBeurt };
}

describe('welke kant een poortje op werkt', () => {
  const rij = (aantal: number, breed: boolean) =>
    Array.from({ length: aantal }, (_, i) => [i, i + 1 + (breed && i === aantal - 1 ? 0.3 : 0)] as const);

  test('elke rij heeft een weg naar binnen en een weg naar buiten', () => {
    for (let n = 1; n <= 15; n++) {
      for (const breed of [true, false]) {
        const kanten = kiesKanten(rij(n, breed)).flat();
        expect(kanten, `${n}`).toContain('in');
        expect(kanten, `${n}`).toContain('uit');
      }
    }
  });

  test('het brede poortje werkt twee kanten op, en je houdt rechts', () => {
    expect(kiesKanten(rij(5, true)).map((een) => een.join('+'))).toEqual(['in', 'in', 'uit', 'uit', 'in+uit']);
    expect(kiesKanten(rij(2, true)).every((een) => een.length === 2)).toBe(true);
  });
});

describe('één poortje', () => {
  const op = (z: number): Ganger => ({ plek: { x: 0, y: 0, z } });
  const maak = () => maakPoortstand({ mag: ['in', 'uit'], half: [1.1, 0.5], ligging: ({ x, z }) => ({ diep: z, opzij: x }) });

  test('laat één mens tegelijk door en gaat nooit dicht op iemand', () => {
    const poort = maak();
    const [a, b, ik] = [op(-1.5), op(-2.2), op(-9)];
    poort.vraag(a, 'in');
    poort.vraag(b, 'in');
    poort.ververs(0.5, ik);
    expect([poort.open(), poort.beurt()?.wie === a]).toEqual([true, true]);
    a.plek.z = 0;
    poort.ververs(60, ik);
    expect(poort.beurt()?.wie).toBe(a);
    a.plek.z = 1.4;
    poort.ververs(0.1, ik);
    expect(poort.open()).toBe(false);
    for (let i = 0; i < 12; i++) poort.ververs(0.1, ik);
    expect(poort.beurt()?.wie).toBe(b);
  });

  test('liep er iemand met de speler mee naar binnen, dan gaat het niet om die persoon heen dicht', () => {
    const poort = maak();
    const [ik, ander] = [op(0.5), op(-1.5)];
    poort.ververs(0.1, ik);
    poort.vraag(ander, 'in');
    ander.plek.z = -0.4;
    poort.ververs(0.1, ik);
    ik.plek.z = 9;
    poort.ververs(0.1, ik);
    expect(poort.open()).toBe(true);
    ander.plek.z = 1.4;
    poort.klaar(ander);
    poort.ververs(0.1, ik);
    expect(poort.open()).toBe(false);
  });

  test('wie er toch in staat kan er altijd uit, en wie niet komt houdt niemand op', () => {
    const poort = maak();
    expect(poort.open()).toBe(false);
    poort.ververs(0.1, op(0.3));
    expect(poort.open()).toBe(true);
    poort.ververs(0.1, op(9));
    poort.vraag(op(-1.5), 'in');
    for (let i = 0; i < 80; i++) poort.ververs(0.1, op(9));
    expect(poort.beurt()).toBeNull();
  });
});

test('de lezer weet of je was ingecheckt, en laat je altijd uit', () => {
  const reis = { ingecheckt: false };
  expect(check(reis, 'uit')).toBe('nietIn');
  expect([check(reis, 'in'), reis.ingecheckt]).toEqual(['in', true]);
  expect([check(reis, 'uit'), reis.ingecheckt]).toEqual(['uit', false]);
  expect(check(reis, 'uit')).toBe('uit');
});

describe('Delft', () => {
  let proef: ReturnType<typeof maakProef>;
  beforeAll(() => void (proef = maakProef('DT')));
  afterAll(() => proef.station.opruimen());

  test('zonder inchecken kom je vanaf geen enkele ingang op een perron, ook niet met de lift', () => {
    const { station, navigatie, plek } = proef;
    navigatie.voegToe(delftseStoep(station));
    const ingangen = station.plekken.filter(({ soort }) => soort === 'ingang');
    for (const { id } of station.perrons) {
      const perron = station.plekken.find(({ soort, vloer }) => soort === 'wachtplek' && vloer === id)!;
      for (const ingang of ingangen) {
        expect(navigatie.route(ingang, perron), ingang.id).toBeNull();
        expect(navigatie.route(perron, ingang), ingang.id).toBeNull();
        for (const zonderTrappen of [false, true]) {
          expect(navigatie.route(ingang, perron, { metKaart: true, zonderTrappen }), ingang.id).not.toBeNull();
          expect(navigatie.route(perron, ingang, { metKaart: true, zonderTrappen }), ingang.id).not.toBeNull();
        }
      }
    }
    expect(plek('poortje')).toBeDefined();
  }, 60_000);

  test('de speler checkt in, loopt door, en het poortje gaat achter hem dicht', () => {
    const { station, vloer, ding, namen, wacht, doe } = proef;
    const [poort, sta] = [vloer('poortje-1'), ding('poortje-1-in').sta!()];
    const klanken: string[] = [];
    const stil = station.bijGebeurtenis((wat) => void klanken.push(wat));
    wacht(1, sta);
    expect(poort.open!()).toBe(false);
    expect(namen('poortje-1-in')).toEqual(['Inchecken']);
    expect(namen('poortje-1-uit')).toEqual([]);
    expect(ding('poortje-1-uit').reden!()).toBe('Dit poortje is voor de andere kant');
    doe('poortje-1-in', 'Inchecken');
    wacht(1, sta);
    expect([poort.open!(), station.poorten.ingecheckt()]).toEqual([true, true]);
    expect(klanken).toEqual(['incheck', 'poortje']);
    const [x, z] = poort.poort!.richting;
    wacht(1, { x: sta.x + x * 1.45, y: sta.y, z: sta.z + z * 1.45 });
    wacht(1, { x: sta.x + x * 3.2, y: sta.y, z: sta.z + z * 3.2 });
    expect(poort.open!()).toBe(false);
    stil();
  });

  test('je checkt uit bij een ander poortje, en bij omkeren zonder door te lopen ook', () => {
    const { station, namen, wacht, doe, ding } = proef;
    expect(namen('poortje-13-uit')).toEqual(['Uitchecken']);
    const klanken: string[] = [];
    const stil = station.bijGebeurtenis((wat) => void klanken.push(wat));
    doe('poortje-13-uit', 'Uitchecken');
    expect(station.poorten.ingecheckt()).toBe(false);
    wacht(9);
    expect(namen('poortje-13-uit')).toEqual(['Poortje openen']);
    expect(klanken[0]).toBe('uitcheck');
    doe('poortje-2-in', 'Inchecken');
    expect([namen('poortje-2-in'), ding('poortje-2-in').reden!()]).toEqual([[], 'Loop maar door']);
    wacht(9);
    expect(namen('poortje-2-in')).toEqual(['Doorlopen', 'Uitchecken']);
    doe('poortje-2-in', 'Uitchecken');
    expect([station.poorten.ingecheckt(), ding('poortje-2-in').reden!()]).toEqual([false, null]);
    wacht(2);
    expect(namen('poortje-2-in')).toEqual(['Inchecken']);
    // Zonder reis mag je er wel uit, maar je hoort dat er iets niet klopt.
    klanken.length = 0;
    doe('poortje-13-uit', 'Poortje openen');
    wacht(9);
    expect(klanken[0]).toBe('geweigerd');
    stil();
  });

  test('tegen een rood kruis in gaat niemand, en bij het brede poortje wacht je op elkaar', () => {
    const { station, vloer, ding, namen, wacht } = proef;
    const gehoord: string[] = [];
    const stil = station.poorten.luister((wat, poort, ik) => void gehoord.push(`${wat} ${poort} ${ik}`));
    const reiziger = { plek: ding('poortje-1-uit').sta!() as Plaats };
    station.poorten.gaDoor(vloer('poortje-1'), reiziger);
    wacht(1);
    expect(vloer('poortje-1').open!()).toBe(false);
    const breed = station.vloeren.find(({ id, poort }) => id.startsWith('poortje-') && poort?.beide)!;
    const komt = { plek: ding(`${breed.id}-uit`).sta!() as Plaats };
    station.poorten.gaDoor(breed, komt);
    wacht(1);
    expect([breed.open!(), namen(`${breed.id}-in`), ding(`${breed.id}-in`).reden!()]).toEqual([true, [], 'Er komt net iemand door']);
    station.poorten.isDoor(breed, komt);
    wacht(1);
    expect([breed.open!(), namen(`${breed.id}-in`)]).toEqual([false, ['Inchecken']]);
    expect(gehoord).toEqual(['geweigerd poortje-1 false', `uit ${breed.id} false`]);
    expect(station.poorten.ingecheckt()).toBe(false);
    stil();
  });

  test('wie wegvliegt is stil uitgecheckt en houdt geen poortje bezet', () => {
    const { station, vloer, namen, wacht, doe } = proef;
    const gehoord: string[] = [];
    const stil = [station.poorten.luister((wat) => void gehoord.push(wat)), station.bijGebeurtenis((wat) => void gehoord.push(wat))];
    doe('poortje-2-in', 'Inchecken');
    station.poorten.gaDoor(vloer('poortje-1'), { plek: WEG }, true);
    gehoord.length = 0;
    station.poorten.vergeetReis();
    expect([station.poorten.ingecheckt(), gehoord]).toEqual([false, []]);
    wacht(2);
    expect([vloer('poortje-1').open!(), vloer('poortje-2').open!()]).toEqual([false, false]);
    expect(namen('poortje-2-in')).toEqual(['Inchecken']);
    // Ook "net uitgecheckt" is vergeten: aan de binnenkant heet het weer gewoon openen.
    expect(namen('poortje-13-uit')).toEqual(['Poortje openen']);
    stil.forEach((stop) => stop());
  });

  test('wie met de trein aankomt, neemt stil mee dat hij al was ingecheckt', () => {
    const { station, namen, doe, wacht } = proef;
    const gehoord: string[] = [];
    const stil = [station.poorten.luister((wat) => void gehoord.push(wat)), station.bijGebeurtenis((wat) => void gehoord.push(wat))];
    station.poorten.neemReisOver(true);
    expect([station.poorten.ingecheckt(), gehoord, namen('poortje-13-uit')]).toEqual([true, [], ['Uitchecken']]);
    doe('poortje-13-uit', 'Uitchecken');
    expect(station.poorten.ingecheckt()).toBe(false);
    station.poorten.vergeetReis();
    wacht(2);
    stil.forEach((stop) => stop());
  });

  test('twintig mensen lopen in en uit, allemaal op hun eigen beurt door een poortje', () => {
    const { station } = proef;
    const ingangen = station.plekken.filter(({ soort }) => soort === 'ingang');
    const wachtplekken = station.plekken.filter(({ soort }) => soort === 'wachtplek');
    const paren = Array.from({ length: 20 }, (_, i) => {
      const [straat, perron] = [ingangen[i % ingangen.length]!, wachtplekken[(i * 7) % wachtplekken.length]!];
      return i % 2 ? ([straat, perron] as const) : ([perron, straat] as const);
    });
    expect(laatLopen(proef, paren, 500)).toEqual({ aan: 20, gangen: 20, zonderBeurt: 0 });
  }, 120_000);
});

test.each([['Utrecht', 'UT'], ['Den Haag HS', 'GV']] as const)('%s: ook daar kom je alleen met inchecken binnen', (_, code) => {
  const proef = maakProef(code);
  const { station, navigatie } = proef;
  const perron = station.plekken.find(({ soort }) => soort === 'wachtplek')!;
  const ingangen = station.plekken.filter(({ soort }) => soort === 'ingang');
  for (const ingang of ingangen) {
    expect(navigatie.route(ingang, perron), ingang.id).toBeNull();
    expect(navigatie.route(ingang, perron, { metKaart: true }), ingang.id).not.toBeNull();
    expect(navigatie.route(perron, ingang, { metKaart: true }), ingang.id).not.toBeNull();
  }
  expect(laatLopen(proef, [[ingangen[0]!, perron], [perron, ingangen[1]!]], 400)).toEqual({ aan: 2, gangen: 2, zonderBeurt: 0 });
  station.opruimen();
}, 120_000);
