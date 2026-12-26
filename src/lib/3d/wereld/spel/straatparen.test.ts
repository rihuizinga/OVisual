import { expect, test } from 'vitest';
import { STIL } from '../bediening';
import { maakPoortgang } from '../gebruik/poortgang';
import { leesDelft } from '../plaats/delftseStraat';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Stand } from '../typen';
import { maakBestemmingen, opAfstand, type Bestemming } from './bestemmingen';

const { plattegrond, ...kaart } = await leesDelft();
const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const { wereld, navigatie, straat } = station;
const bestemmingen = maakBestemmingen(wereld).flatMap((groep) => groep.bestemmingen);
const STAP_S = 0.1;

straat.leg(kaart);
const toeschouwer = maakSpeler(station.begin);
for (let i = 0; i < 1500; i++) {
  straat.ververs(toeschouwer);
  await Promise.resolve();
}

/** Loopt zoals in de app naar de dichtstbijzijnde plek; geeft terug wat er misging. */
function loop(van: Stand, { naam, plekken }: Bestemming, zonderTrappen: boolean): string[] {
  const speler = maakSpeler(van);
  const wensen = { zonderTrappen, metKaart: true };
  const { poorten, magStap } = maakPoortgang({ station: wereld, speler, bijBericht: () => {} });
  const plek = opAfstand(plekken, van).find((deze) => {
    const route = navigatie.route(van, deze, wensen);
    if (route) speler.volg(route, wensen);
    return route !== null;
  });
  if (!plek) return [`${naam}: geen weg`];
  for (let t = 0; t < 600 && speler.onderweg(); t += STAP_S) {
    speler.ververs(STAP_S, STIL, 0, 5, {
      navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45, poorten, magStap,
    });
    wereld.ververs(STAP_S, speler.stand());
  }
  const { x, y, z } = speler.stand();
  const over = Math.hypot(x - plek.x, y - plek.y, z - plek.z);
  return over < 1.5 ? [] : [`${naam}: nog ${over.toFixed(1)} m`];
}

/** Op de stoep aan de overkant van de straat, buiten het plein. */
const stoep = straat.landing({ x: -60, y: 0, z: -60 })!;
const OVERKANT: Bestemming = { id: 'overkant', naam: 'overkant', plekken: [{ ...stoep, hoek: 0 }] };

test('Delft heeft een straat, een stalling en sporen om heen te lopen', () => {
  const verwacht = ['Spoor 1', 'Spoor 4', 'Hoofdingang Stationsplein', 'Fietsenstalling'];
  expect(bestemmingen.map(({ naam }) => naam)).toEqual(expect.arrayContaining(verwacht));
  expect(navigatie.vloerBij(OVERKANT.plekken[0]!)?.id).toMatch(/^stoep:/);
});

test.each([false, true])('van de overkant naar elke bestemming en terug, zonder trappen: %s', { timeout: 120_000 }, (zonder) => {
  const van = OVERKANT.plekken[0]!;
  const mislukt = bestemmingen.flatMap((naar) => [
    ...loop(van, naar, zonder).map((fout) => `heen ${fout}`),
    ...loop(naar.plekken[0]!, OVERKANT, zonder).map((fout) => `terug van ${naar.naam}: ${fout}`),
  ]);
  expect(mislukt).toEqual([]);
});
