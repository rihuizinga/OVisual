import { describe, expect, it, test } from 'vitest';
import { product } from '@/lib/winkel/producten';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { maakNavigatie } from '../../navigatie';
import type { Stand } from '../../wereld/typen';
import { maakIndeling } from './index';
import type { Winkelsoort } from './typen';
import { ZAKEN } from './zaken';

const MATEN: [Winkelsoort, number, number][] = [
  ['supermarkt', 14.1, 6.6], ['supermarkt', 6, 9], ['supermarkt', 4, 4.5], ['supermarkt', 8.4, 6.6], ['supermarkt', 3, 3],
  ['supermarkt', 6, 6], ['supermarkt', 20, 15], ['kiosk', 6, 11], ['koffie', 3, 4], ['koffie', 20, 15],
  ['kiosk', 7.7, 6.6], ['kiosk', 6.04, 6], ['kiosk', 14, 8],
  ['kiosk', 4, 4], ['koffie', 14, 6], ['koffie', 5, 5], ['bakker', 6, 5], ['grill', 6.84, 4.2], ['grill', 6.84, 4.04],
  ['grill', 4, 4], ['grill', 10, 7], ['winkel', 8, 7], ['snacks', 4.4, 1.5], ['perronkiosk', 2.8, 3.6], ['drogist', 8, 7],
  ['drogist', 4, 4], ['drogist', 12, 6], ['burger', 8.8, 6.6], ['burger', 4, 4], ['burger', 6, 5],
  ['sushi', 8.8, 6.6], ['sushi', 4, 4], ['sushi', 6, 5], ['pasta', 8.8, 6.6], ['pasta', 4, 4],
  ['warenhuis', 8.8, 6.6], ['warenhuis', 4, 4], ['warenhuis', 12, 7],
];

const ver = (a: Stand, b: Stand) => Math.hypot(a.x - b.x, a.z - b.z);

describe.each(MATEN)('%s van %f bij %f', (soort, breed, diep) => {
  const winkel = maakIndeling({ soort, breed, diep, hoog: 3.1 }, vastToeval());
  const { plekken, vakken, deuren, zitplekken } = winkel;

  it('is gevuld', () => {
    expect(vakken.length).toBeGreaterThan(8);
    expect(new Set(vakken.map(({ id }) => id)).size).toBe(vakken.length);
    if (soort === 'supermarkt') expect(deuren.length).toBeGreaterThan(2);
    expect(vakken.every(({ deur }) => deur === null || deuren.some(({ id }) => id === deur))).toBe(true);
  });

  it('laat je overal bij, vanaf de straat en weer terug', () => {
    const navigatie = maakNavigatie();
    navigatie.voegToe({
      vloeren: [...winkel.vloeren, { id: 'hal', soort: 'hal', vlak: [[-20, 0.4], [20, 0.4], [20, 5], [-20, 5]], hoogte: () => 0 }],
      hindernissen: winkel.hindernissen,
    });
    const uniek = new Map<string, Stand>();
    const zet = (naam: string, stand: Stand | null) => stand && uniek.set(`${stand.x.toFixed(1)} ${stand.z.toFixed(1)} ${naam}`, stand);
    vakken.filter(({ achterBalie }) => !achterBalie).forEach(({ sta, id }) => zet(id.split('-')[0]!, sta));
    deuren.forEach(({ sta }) => zet('deur', sta));
    plekken.kassa.forEach((stand) => zet('kassa', stand));
    plekken.rij.forEach((stand) => zet('rij', stand));
    plekken.wacht.forEach((stand) => zet('wacht', stand));
    [plekken.binnen, plekken.poort, plekken.ophalen].forEach((stand) => zet('vast', stand));
    if (winkel.zelfscan) plekken.personeel.forEach((stand) => zet('personeel', stand));
    const mis = [...uniek].filter(([, stand]) => !navigatie.route(plekken.buiten, stand)).map(([naam]) => naam);
    expect(mis).toEqual([]);
    expect(navigatie.route(plekken.kassa.at(-1) ?? plekken.binnen, plekken.buiten)).not.toBeNull();
  });

  it('heeft vaste plekken die elkaar niet raken', () => {
    if (soort === 'snacks') return;
    const vast = [...plekken.kassa, ...plekken.rij, ...(plekken.poort ? [plekken.poort] : [])];
    vast.forEach((a, i) => vast.slice(i + 1).forEach((b) => expect(ver(a, b)).toBeGreaterThan(0.6)));
    expect(plekken.kassa.length).toBeGreaterThan(0);
    expect(plekken.rij.length).toBeGreaterThan(breed > 4.5 ? 1 : 0);
    expect(plekken.personeel.length).toBeGreaterThan(0);
    if (soort === 'koffie' && breed > 10) expect(zitplekken.length).toBeGreaterThan(8);
  });
});

it.each([4.04, 4.2])('in een grill van %f diep kun je tussen de tafels door naar de bank', (diep) => {
  const { meubels, zitplekken } = maakIndeling({ soort: 'grill', breed: 6.84, diep, hoog: 2.85 }, vastToeval());
  const tafels = meubels.filter(({ soort }) => soort === 'tafel');
  const bank = meubels.find(({ soort }) => soort === 'bank')!;
  expect(zitplekken).toHaveLength(tafels.length * 2);
  expect(tafels.length).toBe(3);
  tafels.slice(1).forEach(({ z, diep: tafeldiep }, i) => expect(tafels[i]!.z - z - tafeldiep).toBeGreaterThan(0.5));
  // Aan de kant van de wand zit je op de bank zelf.
  const links = zitplekken.filter(({ id }) => id.endsWith('links'));
  expect(links.every(({ x }) => x > bank.x && x < bank.x + bank.diep)).toBe(true);
});

test.each(['burger', 'sushi', 'pasta'] as const)('bij het ophalen in een %s-zaak staat er iemand tegenover je', (soort) => {
  const { plekken: { personeel, ophalen } } = maakIndeling({ soort, breed: 8.8, diep: 6.6, hoog: 3 }, vastToeval(3));
  expect(ZAKEN[soort].personeel).toBe(2);
  const kok = personeel[1]!;
  expect(Math.hypot(kok.x - ophalen!.x, kok.z - ophalen!.z)).toBeLessThan(1.7);
  expect(Math.cos(kok.hoek - ophalen!.hoek)).toBeCloseTo(-1);
});

test.each(['winkel', 'drogist', 'warenhuis', 'supermarkt'] as const)('in een %s steekt niets door het dak van een schap', (soort) => {
  const { meubels, vakken } = maakIndeling({ soort, breed: 8.8, diep: 6.6, hoog: 3 }, vastToeval(3));
  for (const { id, hoog } of meubels.filter((meubel) => meubel.soort === 'schap')) {
    for (const vak of vakken.filter((een) => een.id.startsWith(`${id}-`))) {
      expect(Math.max(...vak.voor.map(([, y]) => y)) + product(vak.product).maat[1]).toBeLessThanOrEqual(hoog - 0.029);
    }
  }
});
