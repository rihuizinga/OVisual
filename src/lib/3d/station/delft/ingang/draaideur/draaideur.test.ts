import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, maakDrukte, maakNavigatie, volgRoute } from '../../../../navigatie';
import type { Navigatie, Plaats } from '../../../../wereld/typen';
import { bouwStationswereld } from '../../../bouwStationswereld';
import type { UitgewerktStation } from '../../../typen';
import { meetSporen } from '../../plan';
import kaart from '../../testkaart.json';
import { DEUREN, GEWOON_HALF, type Deur } from '../deuren';
import { AS_M, DRAAIDEUR, maakTrommelmaat, PUNT, VLEUGELS, type Trommelmaat } from './maten';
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

test('elke ingang heeft een draaideur, met in dezelfde gevel een gewone deur die er los naast staat', () => {
  expect(draaideuren).toHaveLength(8);
  const gewoon = DEUREN.filter(({ soort }) => soort === 'gewoon');
  for (const { id, v, u, uit, straal } of draaideuren) {
    const ver = gewoon.filter((deur) => deur.uit === uit).map((deur) => Math.hypot(deur.v - v, deur.u - u));
    expect(Math.min(...ver), id).toBeGreaterThan(straal * 0.88 + GEWOON_HALF + 0.2);
    expect(Math.min(...ver), id).toBeLessThan(12);
  }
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

/** De plek voor de deur, en een plek recht erachter in de hal. */
function rondDeur(deur: Deur) {
  const maat = maakTrommelmaat(deur);
  const [x, z] = meetSporen(kaart as unknown as Plattegrond)!.stelsel.naarWereld(...maat.bij(Math.PI, maat.r + 1.2));
  const ingang = station.plekken.find(({ id }) => id === `ingang-${deur.id}`)!;
  return { maat, ingang, erachter: { x, y: ingang.y, z } };
}

/** Loopt de hele route met de echte navigatie, terwijl de vleugels meedraaien. */
function loopDoor(route: readonly Plaats[], tempo: number, maat: Trommelmaat) {
  const { naarLokaal } = meetSporen(kaart as unknown as Plattegrond)!.stelsel;
  const draai = maakDraaistand(0.4);
  const loper = beginRoute(route[0]!, route, tempo);
  let [krapst, binnen, sec] = [Infinity, 0, 0];
  for (; sec < 120; sec += SEC) {
    if (volgRoute(navigatie, loper, SEC) === 'klaar') break;
    const plek = maat.van(...naarLokaal([loper.plek.x, loper.plek.z]));
    const erin = plek.straal < maat.r + 0.1;
    draai.stap(SEC, plek.straal < maat.r + 1.4 ? [{ ...plek, nadert: !erin }] : []);
    if (plek.straal > maat.r) continue;
    binnen += SEC;
    krapst = Math.min(krapst, totVleugel(draai.stand(), plek));
  }
  return { krapst, binnen, sec };
}

test.each([1.3, 5])('je loopt erdoor met %s meter per seconde, naar binnen en naar buiten', (tempo) => {
  for (const deur of draaideuren) {
    const { ingang, erachter } = rondDeur(deur);
    for (const [van, naar] of [[ingang, erachter], [erachter, ingang]] as const) {
      const route = navigatie.route(van, naar);
      expect(route, deur.id).not.toBeNull();
      const { krapst, binnen, sec } = loopDoor(route!, tempo, maakTrommelmaat(deur));
      expect(sec, `${deur.id} komt aan`).toBeLessThan(110);
      expect(binnen, `${deur.id} gaat door de trommel`).toBeGreaterThan(0.3);
      expect(krapst, `${deur.id} raakt geen vleugel`).toBeGreaterThan(0.15);
    }
  }
}, 60_000);

/** Loopt vanaf één plek in de trommel naar `doel`, of staat stil als er geen doel is. Geeft terug na hoeveel seconden je eruit bent. */
function totEruit(begin: Plaats, doel: Plaats | null, tempo: number, maat: Trommelmaat) {
  const { naarLokaal } = meetSporen(kaart as unknown as Plattegrond)!.stelsel;
  const loper = beginRoute(begin, (doel && navigatie.route(begin, doel)) ?? [begin], tempo);
  for (let sec = 0; sec < 30; sec += SEC) {
    if (maat.van(...naarLokaal([loper.plek.x, loper.plek.z])).straal > maat.r + 0.05) return sec;
    if (doel) {
      volgRoute(navigatie, loper, SEC);
      continue;
    }
    const [mx, mz] = navigatie.vloerBij(loper.plek)?.stroom ?? [0, 0];
    loper.plek = navigatie.stap(loper.plek, mx * SEC, mz * SEC);
  }
  return Infinity;
}

test('waar je ook in de draaideur begint, je komt er altijd uit: naar binnen, naar buiten en als je stilstaat', () => {
  const { naarWereld } = meetSporen(kaart as unknown as Plattegrond)!.stelsel;
  const midden = station.plekken.find(({ id }) => id === 'vertrekbord-oost')!;
  const vast: string[] = [];
  let plekken = 0;
  for (const deur of [draaideuren[0]!, draaideuren.find(({ id }) => id === 'noord')!, draaideuren.find(({ id }) => id === 'zij-1')!]) {
    const [maat, ingang] = [maakTrommelmaat(deur), station.plekken.find(({ id }) => id === `ingang-${deur.id}`)!];
    for (let hoek = 0; hoek < Math.PI * 2; hoek += Math.PI / 10) {
      for (const straal of [0.7, 1, maat.r - 0.35]) {
        const [x, z] = naarWereld(...maat.bij(hoek, straal));
        const begin = { x, y: ingang.y, z };
        // Op de punt van de as kan niemand staan.
        if (straal * Math.abs(Math.sin(hoek)) < 0.3 && straal < maat.r * PUNT + 0.3) continue;
        plekken++;
        for (const [naam, doel, tempo] of [['in', midden, 1.3], ['uit', ingang, 1.3], ['ren', midden, 5], ['stil', null, 0]] as const) {
          // Wie stilstaat, precies voor de punt van de as, blijft daar staan; de vleugels wachten.
          if (!doel && straal * Math.abs(Math.sin(hoek)) < 0.3) continue;
          const sec = totEruit(begin, doel, tempo, maat);
          if (sec > (doel ? 10 : 16)) vast.push(`${deur.id} ${naam} ${hoek.toFixed(1)} ${straal.toFixed(2)}: ${sec}`);
        }
      }
    }
  }
  expect(vast).toEqual([]);
  expect(plekken).toBeGreaterThan(100);
}, 60_000);

test('twaalf mensen van twee kanten tegelijk, met iemand stil in de deur, komen er bij elke ingang door', () => {
  const vast: string[] = [];
  for (const deur of draaideuren) {
    const { maat, ingang, erachter } = rondDeur(deur);
    const { naarWereld } = meetSporen(kaart as unknown as Plattegrond)!.stelsel;
    const [x, z] = naarWereld(...maat.bij(Math.PI / 2, maat.r - 0.5));
    const speler = beginRoute({ x, y: ingang.y, z }, [], 0);
    const lopers = Array.from({ length: 12 }, (_, i) => {
      const [van, naar] = i % 2 ? [ingang, erachter] : [erachter, ingang];
      return { begin: i * 0.6, naar, loper: beginRoute(van, navigatie.route(van, naar)!, 1.2 + (i % 4) * 0.1), klaar: false };
    });
    const drukte = maakDrukte();
    for (let sec = 0; sec < 90 && lopers.some(({ klaar }) => !klaar); sec += SEC) {
      const bezig = lopers.filter(({ klaar, begin }) => !klaar && sec >= begin);
      drukte.zet([speler, ...bezig.map(({ loper }) => loper)]);
      for (const wie of bezig) wie.klaar = volgRoute(navigatie, wie.loper, SEC, drukte) === 'klaar';
    }
    lopers.forEach(({ klaar }, i) => klaar || vast.push(`${deur.id}: ${i}`));
  }
  expect(vast).toEqual([]);
}, 120_000);

test('wie niet door een draaideur kan, loopt bij elke ingang buiten langs naar de gewone deur ernaast', () => {
  const midden = station.plekken.find(({ id }) => id === 'vertrekbord-oost')!;
  const ingangen = station.plekken.filter(({ soort }) => soort === 'ingang');
  expect(ingangen).toHaveLength(9);
  for (const ingang of ingangen) {
    for (const [van, naar] of [[ingang, midden], [midden, ingang]] as const) {
      const route = zonderDraaideur.route(van, naar, { zonderTrappen: true });
      expect(route, ingang.id).not.toBeNull();
      const loper = beginRoute(van, route!, 1.2);
      let stand = 'onderweg';
      for (let sec = 0; sec < 150 && stand === 'onderweg'; sec += SEC) stand = volgRoute(zonderDraaideur, loper, SEC);
      expect(stand, ingang.id).toBe('klaar');
    }
  }
}, 60_000);

test('de vleugels zijn samen twee tekenopdrachten, met die van de gemeente erbij', () => {
  const reeksen: THREE.InstancedMesh[] = [];
  station.groep.traverse((deel) => {
    if (deel instanceof THREE.InstancedMesh && deel.count === (draaideuren.length + 1) * VLEUGELS) reeksen.push(deel);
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
