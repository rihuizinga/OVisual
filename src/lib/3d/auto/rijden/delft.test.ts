import { expect, it } from 'vitest';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import dichtbij from '@/services/omgeving/kaarten/DT.json';
import type { Grond, Wegdeel } from '../../../wegen/grond';
import { pakUit, type IngepakteGrond } from '../../../wegen/inpakken';
import { maakGemengdToeval } from '../../../rekenen/toeval';
import { busbanenBij, voertuigroutesBij } from '../../bus/busbanen';
import { ligtOp } from '../../omgeving/straat/kaart/zoekGrond';
import { voltooi } from '../../navigatie/werk';
import { maakProjectie } from '../../spoor/wereld';
import { station } from '../../bus/vloot/speelproef';
import { werkGeparkeerd } from '../plek/parkeer';
import { zoekStaplek } from './instap';
import { maakAutogrond, werkGrondkaart } from './ondergrond';
import { maakRijder } from './rijden';
import { maakVoorzichtig } from './voorzichtig';

const SEC = 1 / 20;
const naar = maakProjectie(station.midden);
const kaarten = [dichtbij, centrum].map((een) => pakUit(een.grond as unknown as IngepakteGrond));
const kaart: Pick<Grond, 'wegdelen' | 'terrein'> =
  { wegdelen: kaarten.flatMap(({ wegdelen }) => wegdelen), terrein: kaarten.flatMap(({ terrein }) => terrein) };
const dicht = [...station.wereld.vervangt, ...station.wereld.gaten, ...busbanenBij('DT', station.midden)];
const autos = voltooi(werkGeparkeerd({ kaart, naar, bezet: dicht, routes: voertuigroutesBij('DT', station.midden), grond: station.grond }));
const zoekers = voltooi(werkGrondkaart(kaart, naar));
const grond = maakAutogrond({ station, dicht: [...station.wereld.vervangt, ...station.wereld.gaten], kaart: () => zoekers });
const ringen = ({ randen }: Pick<Wegdeel, 'randen'>) => randen.map((rand) => rand.map((punt) => naar(punt)));
const water = kaart.terrein.filter(({ laag, hoogte }) => laag === 'water' && hoogte === 0).map(ringen);
const bruggen = kaart.wegdelen.filter(({ hoogte }) => hoogte > 0).map(ringen);

it('je kunt vanuit elk vak wegrijden, overal rondrijden en weer uitstappen', { timeout: 120_000 }, () => {
  const uitslag = { weg: 0, meters: 0, uit: 0, inWater: 0 };
  const proef = autos.filter((_, i) => i % 31 === 0);
  for (const [nr, auto] of proef.entries()) {
    const loot = maakGemengdToeval(nr + 1);
    const rijder = maakRijder(auto, auto.soort);
    const vrij = maakVoorzichtig(() => [], auto.soort, grond);
    let [stuur, ver] = [{ vooruit: 1, opzij: 0, rennen: false }, 0];
    for (let t = 0; t < 30; t += SEC) {
      if (Math.floor(t / 1.5) !== Math.floor((t - SEC) / 1.5)) {
        stuur = { vooruit: loot() < 0.3 ? -1 : 1, opzij: loot() * 2 - 1, rennen: loot() < 0.2 };
      }
      const { x, z } = rijder.ververs(SEC, stuur, grond, vrij);
      ver = Math.max(ver, Math.hypot(x - auto.x, z - auto.z));
      const nat = water.some((vlak) => ligtOp([x, z], vlak)) && !bruggen.some((vlak) => ligtOp([x, z], vlak));
      if (nat) uitslag.inWater++;
    }
    uitslag.meters += ver;
    if (ver > 4) uitslag.weg++;
    const { x, z } = rijder.stand();
    if (Math.max(Math.abs(x), Math.abs(z)) > 150 || zoekStaplek({ ...rijder.stand(), soort: auto.soort }, station)) uitslag.uit++;
  }
  expect(uitslag.inWater).toBe(0);
  expect(uitslag.weg / proef.length).toBeGreaterThan(0.94);
  expect(uitslag.meters / proef.length).toBeGreaterThan(30);
  expect(uitslag.uit / proef.length).toBeGreaterThan(0.94);
});
