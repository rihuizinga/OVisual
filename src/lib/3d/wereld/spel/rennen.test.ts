import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import kaart from '../../station/delft/testkaart.json';
import { ligtIn } from '../../spoor/wereld';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';

const { wereld, navigatie } = bouwStationsplaats({
  code: 'DT', naam: 'Delft', plattegrond: kaart as unknown as Plattegrond, voorzieningen: [],
});
const opties = { navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45 };
const VOORUIT = { opzij: 0, vooruit: 1, rennen: false };
/** Zoveel mag je hoogstens stijgen of dalen per meter: een steile trap. */
const STEIL = 1.1;

/** Rent vanaf elke plek alle kanten op, en meldt waar je door iets heen gaat of van de vloer raakt. */
function ren(stap: number) {
  const mis: string[] = [];
  let meters = 0;
  for (const plek of wereld.plekken) for (let hoek = 0; hoek < 6.2; hoek += Math.PI / 6) {
    const speler = maakSpeler(plek);
    let vorige = speler.stand();
    for (let t = 0; t < 4; t += stap) {
      speler.ververs(stap, VOORUIT, hoek, 5, opties);
      const nu = speler.stand();
      const ver = Math.hypot(nu.x - vorige.x, nu.z - vorige.z);
      meters += ver;
      const waar = `${plek.id} ${hoek.toFixed(1)} bij ${nu.x.toFixed(1)},${nu.y.toFixed(1)},${nu.z.toFixed(1)}`;
      if (!navigatie.vloerBij(nu)) mis.push(`${waar}: geen vloer`);
      else if (Math.abs(nu.y - vorige.y) > ver * STEIL + 0.35) mis.push(`${waar}: ${(nu.y - vorige.y).toFixed(2)} m omhoog of omlaag`);
      // Halverwege de stap mag je ook niet in een muur, bank of poortje zitten.
      for (const deel of [0.25, 0.5, 0.75]) {
        const punt: [number, number] = [vorige.x + (nu.x - vorige.x) * deel, vorige.z + (nu.z - vorige.z) * deel];
        const door = wereld.hindernissen.find(({ vlak, van, tot }) => van < nu.y + 1 && tot > nu.y + 0.5 && ligtIn(punt, vlak));
        if (door) mis.push(`${waar}: door iets heen`);
      }
      vorige = nu;
    }
  }
  return { mis, meters };
}

test.each([0.05, 0.1])('rennend ga je nergens doorheen en val je nergens vanaf, met stappen van %s s', { timeout: 150_000 }, (stap) => {
  expect(wereld.plekken.length).toBeGreaterThan(20);
  const { mis, meters } = ren(stap);
  expect(mis).toEqual([]);
  expect(meters).toBeGreaterThan(5000);
});
