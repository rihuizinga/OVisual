import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { kortsteDraai } from '@/lib/rekenen/getal';
import kaart from '../../station/delft/testkaart.json';
import { maakPoortgang } from '../gebruik/poortgang';
import { maakZitten } from '../gebruik/zitten';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Navigatie, Plaats, Stand, Vloer } from '../typen';
import { isVersperd, magRijden, ROL_MS, stuurStoel, TE_SMAL } from './rijden';

const { wereld, navigatie } = bouwStationsplaats({
  code: 'DT', naam: 'Delft', plattegrond: kaart as unknown as Plattegrond, voorzieningen: [],
});
const opties = { navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45 };
const VOORUIT = { opzij: 0, vooruit: 1, rennen: false };
const SEC = 1 / 30;

function inStoel(plek: Stand) {
  const speler = maakSpeler(plek);
  speler.zetRolstoel(true);
  return speler;
}

/** Is er een kant op waar je vanaf hier wegkomt? */
const komtWeg = (van: Stand) => [0, 1, 2, 3, 4, 5, 6, 7].some((kant) => {
  const speler = inStoel(van);
  for (let t = 0; t < 2.5; t += SEC) speler.ververs(SEC, VOORUIT, van.hoek + Math.PI + (kant * Math.PI) / 4, 5, opties);
  const { x, z } = speler.stand();
  return Math.hypot(x - van.x, z - van.z) > 0.7;
});

test('de stoel draait vloeiend en rijdt nooit opzij', () => {
  let nu = { hoek: 0, tempo: 0 };
  const eerste = stuurStoel(nu.hoek, { hoek: Math.PI / 2, tempo: 1 }, SEC);
  expect(eerste.hoek).toBeLessThan(0.15);
  expect(eerste.tempo).toBeLessThan(0.01);
  for (let t = 0; t < 1; t += SEC) nu = stuurStoel(nu.hoek, { hoek: Math.PI / 2, tempo: 1 }, SEC);
  expect(nu.hoek).toBeCloseTo(Math.PI / 2, 5);
  expect(nu.tempo).toBeCloseTo(1, 5);
});

test('met de hand rijd je nergens een trap, roltrap, draaideur of smal poortje in, en kom je ook weer weg', { timeout: 150_000 }, () => {
  const mis: string[] = [];
  let meters = 0;
  const voorop = ({ x, y, z, hoek }: Stand) => navigatie.vloerBij({ x: x + Math.sin(hoek) * 0.5, y, z: z - Math.cos(hoek) * 0.5 });
  const vrij = wereld.plekken.filter((plek) => {
    const vloer = navigatie.vloerBij(plek);
    return vloer && !isVersperd(vloer);
  });
  expect(vrij.length).toBeGreaterThan(20);
  for (const plek of vrij) for (let hoek = 0; hoek < 6.2; hoek += Math.PI / 4) {
    const speler = inStoel(plek);
    let vorige = speler.stand();
    for (let t = 0; t < 5; t += SEC) {
      const { snelheid } = speler.ververs(SEC, VOORUIT, hoek, 5, opties);
      const nu = speler.stand();
      const [vloer, waar] = [navigatie.vloerBij(nu), `${plek.id} ${hoek.toFixed(1)}`];
      if (!vloer || isVersperd(vloer)) mis.push(`${waar}: ${vloer?.id ?? 'geen vloer'}`);
      if (snelheid > 0.1 && voorop(nu) && isVersperd(voorop(nu)!)) mis.push(`${waar}: voeten boven ${voorop(nu)!.id}`);
      if (snelheid > ROL_MS + 0.01) mis.push(`${waar}: te hard`);
      if (Math.abs(kortsteDraai(nu.hoek - vorige.hoek)) > 0.12) mis.push(`${waar}: draait te vlug`);
      meters += Math.hypot(nu.x - vorige.x, nu.z - vorige.z);
      vorige = nu;
    }
    if (!komtWeg(speler.stand())) mis.push(`${plek.id} ${hoek.toFixed(1)}: zit vast`);
  }
  expect(mis).toEqual([]);
  expect(meters).toBeGreaterThan(800);
});

test('wie op een trap in de stoel gaat zitten, mag er altijd af', () => {
  const trap = wereld.vloeren.find(({ soort }) => soort === 'trap')!;
  const [x, z] = [0, 1].map((as) => trap.vlak.reduce((som, punt) => som + punt[as]!, 0) / trap.vlak.length) as [number, number];
  const van = { x, y: trap.hoogte(x, z), z };
  expect(isVersperd(navigatie.vloerBij(van)!)).toBe(true);
  expect(magRijden(navigatie, van, { ...van, x: x + 0.05 })).toBe(true);
});

test('in een rolstoel kies je geen bank, geen sprong en geen smal poortje', () => {
  const speler = inStoel(wereld.plekken[0]!);
  const [bank] = wereld.zitplekken;
  speler.verplaats({ ...bank!, x: bank!.x + Math.sin(bank!.hoek) * 0.7, z: bank!.z - Math.cos(bank!.hoek) * 0.7 });
  const zitten = maakZitten({ stoelen: () => wereld.zitplekken, mensen: () => [], speler, navigatie });
  expect(zitten.dingen()).toEqual([]);
  const { bedienbaar } = maakPoortgang({ station: wereld, speler, bijBericht: () => {} });
  const poortjes = bedienbaar.filter(({ id }) => /poortje.*-in$/.test(id));
  const smal = poortjes.filter((ding) => ding.reden?.() === TE_SMAL);
  expect(smal.length).toBeGreaterThan(0);
  expect(smal.length).toBeLessThan(poortjes.length);
  expect(smal.flatMap((ding) => ding.handelingen())).toEqual([]);
  expect(bedienbaar.flatMap((ding) => ding.handelingen()).some(({ naam }) => /spring/i.test(naam))).toBe(false);
  speler.zetRolstoel(false);
  expect(zitten.dingen().length).toBeGreaterThan(0);
  expect(smal[0]!.reden?.() ?? null).not.toBe(TE_SMAL);
});

test('de opstap van een hoge trein kom je niet op, maar er wel af', () => {
  const vloer = (soort: 'deur' | 'perron') => ({ soort, id: soort }) as Vloer;
  const plat = {
    vloerBij: ({ x }: Plaats) => vloer(x > 0 ? 'deur' : 'perron'),
    stap: ({ y }: Plaats, dx: number, dz: number) => ({ x: 9 + dx, y, z: dz }),
  } as unknown as Navigatie;
  const mag = (hoger: number, dx: number) => magRijden(plat, { x: 1, y: 0, z: 0 }, { x: 1 + dx, y: hoger, z: 0 });
  expect([mag(0.06, 0.1), mag(0.015, 0.1), mag(-0.06, 0.1)]).toEqual([false, true, true]);
});
