import { describe, expect, test } from 'vitest';
import type { Etappe, Stopmoment } from '@/services/ov/types';
import { nieuweTijden, type RitStop } from './dienstregeling';
import { maakRitverloop, type Ritmelding } from './ritverloop';

const MINUUT = 60_000;
/**
 * Delft naar Den Haag HS: vertrek op nul. De echte lijn begint 60 meter voor de stopplek;
 * `aanloop` maakt die langer of korter.
 */
const maakStops = (aanloop: number): RitStop[] => [
  { naam: 'Delft', langs: aanloop, tijd: 0 },
  { naam: 'Den Haag HS', langs: aanloop + 8320, tijd: 7 * MINUUT },
];
const stops = maakStops(600);

type Melder = (nu: number) => { langs: number; snelheid: number } | null;

/** Speelt de rit af zoals de app: elke tien seconden een melding, tien beelden per seconde. */
function speel(van: number, tot: number, meld: Melder, haltes = stops) {
  const verloop = maakRitverloop(haltes, van);
  const beelden: (Ritmelding & { nu: number; langs: number })[] = [];
  for (let nu = van; nu <= tot; nu += 100) {
    const gemeld = (nu - van) % 10_000 === 0 ? meld(nu) : null;
    if (gemeld) verloop.zetMeting({ ...gemeld, moment: nu });
    verloop.stap(nu);
    beelden.push({ nu, langs: verloop.langs(), ...verloop.melding(nu) });
  }
  return beelden;
}

function gaatNooitTerug(beelden: { langs: number }[]) {
  for (let i = 1; i < beelden.length; i++) expect(beelden[i]!.langs).toBeGreaterThanOrEqual(beelden[i - 1]!.langs);
}

// Eerst zonder aanloop, dan zoals in het echt, dan met een lang stuk spoor voor het perron.
describe.each([0, 60, 600])('drie minuten voor vertrek in Delft, %i meter aanloop', (aanloop) => {
  // De meting hangt in de tunnel: 1200 meter voor Delft, al die tijd met honderd kilometer per uur.
  const hangt = speel(-3 * MINUUT, 6 * MINUUT, () => ({ langs: aanloop - 1200, snelheid: 100 / 3.6 }), maakStops(aanloop));

  test('de trein vertrekt niet voor zijn tijd', () => {
    for (const { langs } of hangt.filter(({ nu }) => nu < 0)) expect(langs).toBeLessThanOrEqual(aanloop);
  });

  test('een meting die hangt, heet nooit live', () => {
    expect(hangt.some(({ live }) => live)).toBe(false);
  });

  test('eerst moet de trein nog komen, daarna staat hij in Delft en telt af', () => {
    expect(hangt[0]).toMatchObject({ station: null, vertrek: { minuten: 3, komtNog: true } });
    const { langs, station, vertrek } = hangt.find(({ nu }) => nu === -MINUUT)!;
    expect(Math.abs(langs - aanloop)).toBeLessThan(2);
    expect({ station, vertrek }).toMatchObject({ station: 'Delft', vertrek: { minuten: 1, komtNog: false } });
  });

  test('daarna rijdt hij volgens de dienstregeling, en de afstand loopt alleen af', () => {
    gaatNooitTerug(hangt);
    const eind = hangt.at(-1)!;
    expect(eind.vertrek).toBeNull();
    expect(eind.langs).toBeGreaterThan(aanloop + 6500);
  });
});

test('zonder meting staat de trein klaar met de wachttijd', () => {
  expect(speel(-3 * MINUUT, -3 * MINUUT, () => null)[0]).toMatchObject({
    langs: 600, kmPerUur: 0, station: 'Delft', live: false, vertrek: { minuten: 3, komtNog: false },
  });
});

test('een trein die nog moet komen, rijdt eerst live het station binnen en wacht daar', () => {
  // Nadert met 20 meter per seconde en staat een minuut voor vertrek stil in Delft.
  const beelden = speel(-3 * MINUUT, -100, (nu) => {
    const langs = -1800 + ((nu + 3 * MINUUT) / 1000) * 20;
    return langs < 600 ? { langs, snelheid: 20 } : { langs: 600, snelheid: 0 };
  });
  expect(beelden[0]!.vertrek).toMatchObject({ minuten: 3, komtNog: true });
  gaatNooitTerug(beelden);
  expect(beelden.some(({ live, langs }) => live && langs < 600)).toBe(true);
  expect(beelden.at(-1)).toMatchObject({ station: 'Delft', live: false, vertrek: { minuten: 1, komtNog: false } });
  for (const { langs } of beelden) expect(langs).toBeLessThanOrEqual(600);
});

test('een echte trein onderweg is live, en rijdt bij uitval door met zijn vertraging', () => {
  // Twee minuten te laat vertrokken; na vier minuten komt er geen melding meer.
  const plek = (nu: number) => 600 + Math.max(0, (nu - 2 * MINUUT) / 1000) * 20;
  const beelden = speel(2.5 * MINUUT, 7 * MINUUT, (nu) => (nu < 4 * MINUUT ? { langs: plek(nu), snelheid: 20 } : null));
  expect(beelden.find(({ nu }) => nu === 3 * MINUUT)!.live).toBe(true);
  gaatNooitTerug(beelden);
  const eind = beelden.at(-1)!;
  expect(eind.live).toBe(false);
  expect(eind.langs).toBeLessThan(8000);
  expect(eind.langs).toBeGreaterThan(5000);
});

test('ook na een pauze springt de trein niet terug', () => {
  const verloop = maakRitverloop(stops, 5 * MINUUT);
  verloop.stap(5 * MINUUT);
  const eerst = verloop.langs();
  verloop.zetMeting({ langs: 1000, snelheid: 10, moment: 5.5 * MINUUT });
  verloop.stap(5.5 * MINUUT);
  expect(verloop.langs()).toBe(eerst);
  expect(verloop.melding(5.5 * MINUUT).live).toBe(false);
});

describe('nieuwe tijden van NS', () => {
  test('wordt het vertrek later, dan blijft de trein staan en telt opnieuw af', () => {
    const verloop = maakRitverloop(stops, -MINUUT);
    verloop.stap(-MINUUT);
    verloop.zetTijden([2 * MINUUT, 9 * MINUUT]);
    for (let nu = -MINUUT; nu < 2 * MINUUT; nu += 100) verloop.stap(nu);
    expect(verloop.langs()).toBe(600);
    expect(verloop.melding(0).vertrek).toMatchObject({ minuten: 2 });
  });

  test('is de trein al weg, dan remt hij rustig en gaat niet terug', () => {
    const verloop = maakRitverloop(stops, 0);
    for (let nu = 0; nu < MINUUT; nu += 100) verloop.stap(nu);
    verloop.zetTijden([3 * MINUUT, 10 * MINUUT]);
    let [langs, snelheid] = [verloop.langs(), verloop.melding(MINUUT).kmPerUur];
    for (let nu = MINUUT; nu < 4 * MINUUT; nu += 100) {
      verloop.stap(nu);
      const { kmPerUur, vertrek } = verloop.melding(nu);
      expect(verloop.langs()).toBeGreaterThanOrEqual(langs);
      expect(snelheid - kmPerUur).toBeLessThanOrEqual(1);
      expect(vertrek).toBeNull();
      [langs, snelheid] = [verloop.langs(), kmPerUur];
    }
  });

  test('alleen als de stops dezelfde zijn', () => {
    const stop = (halteId: string, verwacht: string) => ({ halteId, verwacht }) as Stopmoment;
    const [vertrek, aankomst] = [stop('DT', '2026-12-26T12:03:00Z'), stop('GV', '2026-12-26T12:10:00Z')];
    const etappe = { vertrek, tussenstops: [] as Stopmoment[], aankomst } as Etappe;
    expect(nieuweTijden([stop('DT', ''), stop('GV', '')], etappe)).toEqual([Date.UTC(2026, 11, 26, 12, 3), Date.UTC(2026, 11, 26, 12, 10)]);
    expect(nieuweTijden([stop('DT', ''), stop('RSW', ''), stop('GV', '')], etappe)).toBeNull();
  });
});

test('de trein rijdt pas weg als de deuren dicht zijn, en kruipt niet weg terwijl ze open zijn', () => {
  const verloop = maakRitverloop(stops, -MINUUT);
  let gevraagd: number | null = null;
  for (let nu = -MINUUT; nu < MINUUT; nu += 100) {
    // De deuren hebben vijf seconden nodig.
    verloop.stap(nu, () => nu - (gevraagd ??= nu) >= 5000);
    if (gevraagd === null || nu - gevraagd < 5000) expect(verloop.langs()).toBe(600);
    expect(verloop.aanPerron()).toBe(verloop.langs() === 600 ? 0 : -1);
  }
  expect(gevraagd).toBeGreaterThanOrEqual(0);
  expect(gevraagd).toBeLessThan(6000);
  expect(verloop.langs()).toBeGreaterThan(700);
});
