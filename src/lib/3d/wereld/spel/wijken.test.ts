import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { pakUit, type IngepakteGrond } from '@/lib/wegen/inpakken';
import type { Centrumbestand } from '@/services/omgeving/centrum';
import { stadsdelen } from '@/services/omgeving/stadsdelen';
import type { Stadsstuk } from '@/services/omgeving/vasteKaart';
import type { Plattegrond } from '@/services/ov/types';
import station from '@/services/omgeving/kaarten/DT.json';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import verder from '@/services/omgeving/centrum/DT.json';
import { STIL } from '../bediening';
import { maakAanbouwer } from '../bouw/aanbouw';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Plaats } from '../typen';
import { maakWandeling } from './wandeling';
import { maakHindernissen } from '../../omgeving/spullen/hindernissen';
import { zetNeer } from '../../omgeving/spullen/plaats';
import { leesKaart } from '../../omgeving/straat/kaart/leesKaart';
import { maakZoeker } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn, maakProjectie } from '../../spoor/wereld';

const plattegrond = station.plattegrond as unknown as Plattegrond;
const midden = plattegrond.station;
const naar = maakProjectie(midden);
const lees = (naam: string) => JSON.parse(readFileSync(`src/services/omgeving/kaarten/DT-${naam}.json`, 'utf8')) as
  { grond: IngepakteGrond; spullen: Stadsstuk['spullen']; paden?: Grond['paden'] };
const [dichtbij, ver] = [station, centrum].map(({ grond }) => pakUit(grond as unknown as IngepakteGrond)) as [Grond, Grond];

function opzet() {
  const { navigatie, straat, wereld, begin } = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
  straat.leg({
    wegdelen: [...dichtbij.wegdelen, ...ver.wegdelen], terrein: [...dichtbij.terrein, ...ver.terrein],
    paden: (verder as unknown as Centrumbestand).paden,
  });
  const gehaald: string[] = [];
  const alles: Grond['wegdelen'][number][] = [...dichtbij.wegdelen, ...ver.wegdelen];
  const { ververs: bouwAan } = maakAanbouwer({
    code: 'DT', station: { straat }, thuis: () => true,
    async haal(_, naam) {
      gehaald.push(naam);
      const { grond, spullen, paden } = lees(naam);
      return { grond: { ...pakUit(grond), paden }, spullen };
    },
    aarde: {
      // In de app doet het beeld dit: het meldt waar je omheen moet lopen.
      breidUit(erbij) {
        if (!erbij) return true;
        const zoek = maakZoeker(leesKaart(erbij.stukken, midden));
        setTimeout(() => erbij.bijHindernissen(maakHindernissen(zetNeer(erbij.spullen, midden, zoek, () => true), zoek)), 0);
        return true;
      },
    },
  });
  return { navigatie, straat, wereld, begin, bouwAan, gehaald, alles };
}

/** Zo ver blijven we van bomen, bankjes en fietsenrekken: midden in een rek kan niemand staan. */
const RUIM_M = 3;

/** Een lege plek midden op een stoep, zo dicht mogelijk bij waar we heen willen. */
function stoepBij(delen: Grond['wegdelen'], dingen: readonly Punt[], [x, z]: Punt): Plaats {
  let [beste, meters]: [Punt | null, number] = [null, Infinity];
  for (const { functie, hoogte, randen } of delen) {
    if (functie !== 'voetpad' || hoogte !== 0) continue;
    const ring = randen[0]!.map(([lat, lng]) => naar([lat, lng]));
    const plek = ring.reduce(([a, b], [c, d]) => [a + c / ring.length, b + d / ring.length] as const, [0, 0] as Punt);
    const ver = Math.hypot(plek[0] - x, plek[1] - z);
    const leeg = () => dingen.every(([a, b]) => Math.hypot(plek[0] - a, plek[1] - b) > RUIM_M);
    if (ver < meters && ligtIn(plek, ring) && leeg()) [beste, meters] = [plek, ver];
  }
  return { x: beste![0], y: 0, z: beste![1] };
}

/** Van buurt naar buurt, steeds een paar straten verder: het hele centrum en Hof van Delft rond. */
const RONDE: Record<string, Punt[]> = {
  'door Hof van Delft': [[-300, -200], [-480, -260], [-650, -300], [-820, -380], [-950, -500], [-900, -700], [-850, -880], [-700, -960]],
  'door het zuiden, over de Schie en terug': [[200, 250], [280, 200], [350, 30], [440, -60], [451, 133], [600, 200]],
  'door het oosten en noorden': [[300, -250], [440, -200], [520, -350], [500, -500], [480, -640], [420, -800], [250, -950], [0, -1000]],
};
/** Zo ver van het station dat de straten ertussen er niet liggen. Hier land je op het eerste punt. */
const VERWEG: Record<string, Punt[]> = {
  'in Tanthof': [[-700, 2700], [-850, 2850], [-1000, 3000], [-900, 3250]],
  'over de campus': [[900, 900], [1000, 1100], [1150, 1300], [1250, 1600]],
  'in Voorhof en Buitenhof': [[-300, 1000], [-500, 1200], [-700, 1450], [-900, 1700]],
};
const STAP_S = 0.1;

const RONDES = [RONDE, VERWEG].flatMap((rondes) =>
  Object.entries(rondes).map(([naam, punten]) => [naam, punten, rondes === VERWEG] as const));
test.each(RONDES)('%s: overal ligt straat, en je komt overal lopend', { timeout: 120_000 }, async (_, punten, verweg) => {
  const { navigatie, straat, wereld, begin, bouwAan, gehaald } = opzet();
  const speler = maakSpeler({ ...begin, hoek: 0 });
  const wandeling = maakWandeling(speler, () => {}, () => {});
  const hier = verweg ? stadsdelen('DT').map(({ naam }) => naam)
    : ['oost', 'zuidoost', 'zuidwest', 'west', 'noordwest', 'hof', 'noordoost', 'noord'];
  const nieuw = hier.map(lees);
  const wegdelen = [dichtbij, ver, ...nieuw.map((een) => pakUit(een.grond))].flatMap((een) => een.wegdelen);
  const spullen = [station, verder, ...nieuw].map((een) => een.spullen as unknown as Stadsstuk['spullen']);
  const dingen = spullen.flatMap((een) => Object.values(een).flat()).map(([lat, lng]) => naar([lat, lng]));
  const beeld = async () => {
    straat.ververs(speler);
    bouwAan(STAP_S, speler.stand(), false);
    await new Promise((klaar) => setTimeout(klaar, 0));
  };
  for (let i = 0; i < 5000 && !straat.ligt(); i++) await beeld();
  const fout: string[] = [];
  if (verweg) speler.verplaats({ ...stoepBij(wegdelen, dingen, punten[0]!), hoek: 0 });
  for (const punt of punten.slice(verweg ? 1 : 0)) {
    const doel = stoepBij(wegdelen, dingen, punt);
    for (let i = 0; i < 400; i++) await beeld();
    let tocht: Awaited<ReturnType<typeof straat.zoekTocht>> | undefined;
    void straat.zoekTocht(speler.stand(), doel, { metKaart: true }).then((uit) => (tocht = uit));
    for (let i = 0; i < 6000 && tocht === undefined; i++) await beeld();
    if (!tocht) {
      fout.push(`geen weg naar ${punt.join()}`);
      break;
    }
    wandeling.begin(tocht, { plek: { ...doel, hoek: 0 }, doel: { naam: 'doel' }, zonderTrappen: false });
    let los = 0;
    for (let sec = 0; sec < 500 && wandeling.doel() !== null; sec += STAP_S) {
      await beeld();
      speler.ververs(STAP_S, STIL, 0, 5, { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften });
      wandeling.ververs(STIL);
      if (!navigatie.vloerBij(speler.stand())) los++;
    }
    const over = Math.hypot(speler.stand().x - doel.x, speler.stand().z - doel.z);
    if (over > 1.5 || los) fout.push(`${punt.join()}: nog ${over.toFixed()} m, ${los} keer los`);
  }
  expect(fout).toEqual([]);
  expect(gehaald.length).toBeGreaterThan(1);
});
