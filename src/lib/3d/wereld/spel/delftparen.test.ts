import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import kaart from '../../station/delft/testkaart.json';
import { STIL, type Stuur } from '../bediening';
import { maakPoortgang } from '../gebruik/poortgang';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Stand } from '../typen';
import { maakBestemmingen, opAfstand, type Bestemming } from './bestemmingen';

const plattegrond = kaart as unknown as Plattegrond;
const STAP_S = 0.1;
/** Hier liep iedereen vast die van spoor 4 naar de uitgang ging, naast het glas van de lift. */
const NAAST_LIFT: Bestemming = { id: 'lift', naam: 'naast de lift', plekken: [{ x: 11.6, y: -4.2, z: -57.8, hoek: 0 }] };

const { wereld, navigatie } = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const opties = { navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45 };

/** Een speler die net als in de app zijn kaart voor de poortjes houdt. */
function zetNeer(van: Stand) {
  const speler = maakSpeler(van);
  const { poorten, magStap, opruimen } = maakPoortgang({ station: wereld, speler, bijBericht: () => {} });
  return { speler, met: { ...opties, poorten, magStap }, opruimen };
}
const bestemmingen = maakBestemmingen(wereld).flatMap((groep) => groep.bestemmingen);

/** Loopt zoals in de app, en geeft terug hoeveel meter er aan het eind overblijft; null als er geen weg is. */
function loop(van: Stand, naar: Bestemming, zonderTrappen: boolean, stuur: Stuur): number | null {
  const { speler, met, opruimen } = zetNeer(van);
  for (const plek of opAfstand(naar.plekken, van)) {
    const route = navigatie.route(van, plek, { zonderTrappen, metKaart: true });
    if (!route) continue;
    speler.volg(route, { zonderTrappen, metKaart: true });
    for (let t = 0; t < 400 && speler.onderweg(); t += STAP_S) {
      speler.ververs(STAP_S, stuur, 0, 5, met);
      wereld.ververs(STAP_S, speler.stand());
    }
    opruimen();
    const { x, y, z } = speler.stand();
    return Math.hypot(x - plek.x, y - plek.y, z - plek.z);
  }
  return null;
}

function mislukt(zonderTrappen: boolean, beginplekken: readonly Bestemming[], stuur = STIL): string[] {
  return beginplekken.flatMap((van) => bestemmingen.filter((naar) => naar !== van).flatMap((naar) => {
    const over = loop(van.plekken[0]!, naar, zonderTrappen, stuur);
    return over !== null && over < 1.5 ? [] : [`${van.naam} > ${naar.naam}: ${over?.toFixed(1) ?? 'geen weg'}`];
  }));
}

test('de lijst is compleet genoeg om iets te bewijzen', () => {
  const verwacht = ['Spoor 1', 'Spoor 4', 'Hoofdingang Stationsplein', 'Vertrekbord'];
  expect(bestemmingen.map(({ naam }) => naam)).toEqual(expect.arrayContaining(verwacht));
  expect(wereld.liften.length).toBeGreaterThan(1);
});

test('in Delft kom je van elke bestemming bij elke andere', { timeout: 300_000 }, () => {
  expect(mislukt(false, [NAAST_LIFT, ...bestemmingen])).toEqual([]);
});

test('en ook zonder trappen, met de lift', { timeout: 300_000 }, () => {
  expect(mislukt(true, [NAAST_LIFT, ...bestemmingen])).toEqual([]);
});

const RENNEN = { ...STIL, rennen: true };

test('en rennend ook, met en zonder trappen', { timeout: 300_000 }, () => {
  expect(mislukt(false, [NAAST_LIFT, ...bestemmingen], RENNEN)).toEqual([]);
  expect(mislukt(true, [NAAST_LIFT, ...bestemmingen], RENNEN)).toEqual([]);
});

test('je kunt niet van het perron af rennen, welke kant je ook op stuurt', () => {
  for (const { naam, plekken } of bestemmingen.filter((plek) => plek.naam.startsWith('Spoor'))) {
    for (let hoek = 0; hoek < 2 * Math.PI; hoek += Math.PI / 6) {
      const speler = maakSpeler(plekken[0]!);
      for (let t = 0; t < 6; t += 0.05) speler.ververs(0.05, { opzij: 0, vooruit: 1, rennen: true }, hoek, 5, opties);
      const eind = speler.stand();
      expect(navigatie.vloerBij(eind), `${naam}, ${hoek.toFixed(1)}`).not.toBeNull();
      expect(eind.y, naam).toBeGreaterThan(-9.1);
    }
  }
});

test('stoppen kan altijd: meteen op de vloer, en in een rijdende lift zodra je eruit bent', () => {
  const zoek = (naam: string) => bestemmingen.find((een) => een.naam === naam)!.plekken;
  const van = zoek('Hoofdingang Stationsplein')[0]!;
  const vertrek = () => {
    const { speler, met } = zetNeer(van);
    const wensen = { zonderTrappen: true, metKaart: true };
    speler.volg(navigatie.route(van, opAfstand(zoek('Spoor 1'), van)[0]!, wensen)!, wensen);
    const loop = (tot: () => boolean) => {
      for (let t = 0; t < 200 && !tot(); t += STAP_S) {
        speler.ververs(STAP_S, STIL, 0, 5, met);
        wereld.ververs(STAP_S, speler.stand());
      }
    };
    return { speler, loop };
  };
  const vloer = vertrek();
  let sec = 0;
  vloer.loop(() => (sec += STAP_S) > 2);
  vloer.speler.stop();
  expect(vloer.speler.onderweg()).toBe(false);

  const lift = vertrek();
  lift.loop(() => lift.speler.stand().y < -2);
  lift.speler.stop();
  expect(lift.speler.onderweg()).toBe(true);
  lift.loop(() => !lift.speler.onderweg());
  expect(lift.speler.onderweg()).toBe(false);
  expect(['lift', 'deur']).not.toContain(navigatie.vloerBij(lift.speler.stand())?.soort);
});
