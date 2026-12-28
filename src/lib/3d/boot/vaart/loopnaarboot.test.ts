import { expect, test } from 'vitest';
import { pakUit, type IngepakteGrond } from '@/lib/wegen/inpakken';
import type { Centrumbestand } from '@/services/omgeving/centrum';
import verder from '@/services/omgeving/centrum/DT.json';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import stationkaart from '@/services/omgeving/kaarten/DT.json';
import type { Plattegrond } from '@/services/ov/types';
import { STIL } from '../../wereld/bediening';
import { bouwStationsplaats } from '../../wereld/plaats/stationsplaats';
import { maakSpeler } from '../../wereld/speler';
import { maakWandeling } from '../../wereld/spel/wandeling';
import type { Plaats } from '../../wereld/typen';
import { maakRoute } from './route';
import { instapplek } from './steiger';

const plattegrond = stationkaart.plattegrond as unknown as Plattegrond;
const [dichtbij, ver] = [stationkaart, centrum].map(({ grond }) => pakUit(grond as unknown as IngepakteGrond));
const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const { navigatie, straat, wereld, begin } = station;
straat.leg({
  wegdelen: [...dichtbij!.wegdelen, ...ver!.wegdelen], terrein: [...dichtbij!.terrein, ...ver!.terrein],
  paden: (verder as unknown as Centrumbestand).paden,
});
const plat = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
const sta = instapplek(maakRoute(plattegrond.station).plek(0));

const TRAPPEN = [['met', false], ['zonder', true]] as const;
test.each(TRAPPEN)('je loopt vanaf het station zelf naar de steiger, %s trappen', { timeout: 60_000 }, async (_, zonderTrappen) => {
  const speler = maakSpeler(begin);
  const wandeling = maakWandeling(speler, () => {}, () => {});
  let gevraagd = false;
  const aangekomen = () => plat(speler.stand(), sta) < 1;
  for (let t = 0; t < 4000 && !aangekomen(); t += 0.1) {
    straat.ververs(speler);
    if (!gevraagd && straat.weg(sta) === 'klaar') {
      gevraagd = true;
      void straat.zoekTocht(speler.stand(), sta, { metKaart: true, zonderTrappen }).then((tocht) =>
        tocht && wandeling.begin(tocht, { plek: sta, doel: { naam: 'Rondvaart' }, zonderTrappen }));
    }
    speler.ververs(0.1, STIL, 0, 5, { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften });
    wandeling.ververs(STIL);
    for (let keer = 0; keer < 3; keer++) await Promise.resolve();
  }
  expect(aangekomen()).toBe(true);
});
