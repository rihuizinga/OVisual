import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, maakNavigatie, volgRoute } from '../../../../navigatie';
import type { Navigatie, Plaats } from '../../../../wereld/typen';
import { bouwStationswereld } from '../../../bouwStationswereld';
import type { UitgewerktStation } from '../../../typen';
import { meetSporen } from '../../plan';
import kaart from '../../testkaart.json';
import { DEUREN } from '../deuren';
import { AS_M, DRAAIDEUR, maakTrommelmaat, TROMMEL_R, VLEUGELS } from './maten';
import { maakDraaistand, ruimteVan, VRIJ_M, type Loper } from './stand';

const SEC = 1 / 30;
const draaideuren = DEUREN.filter(({ soort }) => soort === 'draai');
let station: UitgewerktStation;
let navigatie: Navigatie;
let zonderDraaideur: Navigatie;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT')!;
  const { vloeren, hindernissen } = station;
  navigatie = maakNavigatie({ vloeren, hindernissen });
  zonderDraaideur = maakNavigatie({ vloeren: vloeren.filter(({ id }) => !id.startsWith(DRAAIDEUR)), hindernissen });
});
afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

const verschil = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** Kleinste afstand van iemand tot een vleugel. */
const totVleugel = (stand: number, { hoek, straal }: Loper) =>
  Math.min(...Array.from({ length: VLEUGELS }, (_, k) => {
    const v = verschil(hoek, stand + (k * Math.PI * 2) / VLEUGELS);
    return v < Math.PI / 2 ? Math.sin(v) * straal : straal;
  }));

test('drie draaideuren op een rij in de oostgevel, met een gewone deur ertussen', () => {
  expect(draaideuren).toHaveLength(3);
  expect(DEUREN.filter(({ soort }) => soort === 'gewoon')).toHaveLength(1);
});

test('een vleugel wacht op wie stilstaat, en draait verder als die weg is', () => {
  const draai = maakDraaistand();
  const loper = { hoek: 1, straal: 1.1 };
  for (let i = 0; i < 300; i++) draai.stap(SEC, [loper]);
  expect(totVleugel(draai.stand(), loper)).toBeGreaterThan(VRIJ_M - 0.01);
  const voor = draai.stand();
  for (let i = 0; i < 30; i++) draai.stap(SEC, []);
  expect(verschil(draai.stand(), voor)).toBeGreaterThan(0.1);
});

test('wie zich omdraait duwt de vleugel terug', () => {
  const draai = maakDraaistand();
  for (let i = 0; i < 60; i++) draai.stap(SEC, [{ hoek: 1, straal: 1.1 }]);
  for (let hoek = 1; hoek > 0; hoek -= 1.2 * SEC) {
    const loper = { hoek, straal: 1.1 };
    draai.stap(SEC, [loper]);
    expect(totVleugel(draai.stand(), loper)).toBeGreaterThan(VRIJ_M - 0.05);
  }
});

test('twee mensen tegenover elkaar passen er samen in', () => {
  const draai = maakDraaistand();
  const twee = (hoek: number) => [{ hoek, straal: 1.1 }, { hoek: hoek + Math.PI, straal: 1.1 }];
  for (let i = 0; i < 60; i++) draai.stap(SEC, twee(0.5));
  for (let hoek = 0.5; hoek < 3; hoek += 1.2 * SEC) {
    draai.stap(SEC, twee(hoek));
    for (const loper of twee(hoek)) expect(totVleugel(draai.stand(), loper)).toBeGreaterThan(0.15);
  }
  expect(ruimteVan(AS_M + 0.3)).toBeLessThan(Math.PI / 3);
});

/** Loopt de hele route met de echte navigatie, terwijl de vleugels meedraaien. */
function loopDoor(route: readonly Plaats[], tempo: number, maat: ReturnType<typeof maakTrommelmaat>) {
  const { naarLokaal } = meetSporen(kaart as unknown as Plattegrond)!.stelsel;
  const draai = maakDraaistand(0.4);
  const loper = beginRoute(route[0]!, route, tempo);
  let [krapst, binnen, sec] = [Infinity, 0, 0];
  for (; sec < 60; sec += SEC) {
    if (volgRoute(navigatie, loper, SEC) === 'klaar') break;
    const plek = maat.van(...naarLokaal([loper.plek.x, loper.plek.z]));
    const erin = plek.straal < TROMMEL_R + 0.1;
    draai.stap(SEC, plek.straal < TROMMEL_R + 1.4 ? [{ ...plek, nadert: !erin }] : []);
    if (plek.straal > TROMMEL_R) continue;
    binnen += SEC;
    krapst = Math.min(krapst, totVleugel(draai.stand(), plek));
  }
  return { krapst, binnen, sec };
}

test.each([1.3, 5])('je loopt erdoor met %s meter per seconde, naar binnen en naar buiten', (tempo) => {
  const midden = station.plekken.find(({ id }) => id === 'vertrekbord-oost')!;
  for (const deur of draaideuren) {
    const ingang = station.plekken.find(({ id }) => id === `ingang-${deur.id}`)!;
    for (const [van, naar] of [[ingang, midden], [midden, ingang]] as const) {
      const route = navigatie.route(van, naar);
      expect(route, deur.id).not.toBeNull();
      const { krapst, binnen, sec } = loopDoor(route!, tempo, maakTrommelmaat(deur));
      expect(sec, `${deur.id} komt aan`).toBeLessThan(50);
      expect(binnen, `${deur.id} gaat door de trommel`).toBeGreaterThan(0.3);
      expect(krapst, `${deur.id} raakt geen vleugel`).toBeGreaterThan(0.15);
    }
  }
}, 60_000);

test('wie niet door een draaideur kan, neemt de gewone deur ernaast', () => {
  const midden = station.plekken.find(({ id }) => id === 'vertrekbord-oost')!;
  const gewoon = station.plekken.find(({ id }) => id === 'ingang-oost-gewoon')!;
  expect(zonderDraaideur.route(gewoon, midden, { zonderTrappen: true })).not.toBeNull();
  expect(zonderDraaideur.route(midden, gewoon, { zonderTrappen: true })).not.toBeNull();
});

test('de vleugels zijn samen twee tekenopdrachten', () => {
  const reeksen: THREE.InstancedMesh[] = [];
  station.groep.traverse((deel) => {
    if (deel instanceof THREE.InstancedMesh && deel.count === draaideuren.length * VLEUGELS) reeksen.push(deel);
  });
  expect(reeksen.length).toBeGreaterThanOrEqual(2);
});

test('hoe harder iemand doorloopt, hoe sneller de deur draait; dat hoor je ook', () => {
  const deur = maakDraaistand();
  deur.stap(0.1, []);
  const rust = deur.snelheid();
  deur.stap(0.1, [], true);
  expect(rust).toBeGreaterThan(0);
  expect(deur.snelheid()).toBeGreaterThan(rust * 2);
});
