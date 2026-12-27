import { expect, test } from 'vitest';
import station from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import { STIL } from '../../../wereld/bediening';
import { maakSpeler } from '../../../wereld/speler';
import { maakWandeling } from '../../../wereld/spel/wandeling';
import { bouwStationsplaats } from '../../../wereld/plaats/stationsplaats';
import { ligtIn } from '../../../spoor/wereld';
import type { Plaats } from '../../../wereld/typen';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { maakZoeker } from '../../straat/kaart/zoekGrond';
import { maakHindernissen } from '../hindernissen';
import { zetNeer } from '../plaats';
import { maakZitplekken } from '../zitplekken';
import { kiesBuurt } from './plekken';

const bestand = station as unknown as Kaartbestand;
const grond = pakUit(bestand.grond);
const midden = bestand.plattegrond.station;
const delft = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond: bestand.plattegrond, voorzieningen: [] });
const { navigatie, straat, wereld, begin } = delft;
straat.leg({ ...grond, paden: [] });
const zoek = maakZoeker(leesKaart([...grond.wegdelen, ...grond.terrein], midden));
const buurt = kiesBuurt(midden);
const dingen = [
  ...zetNeer(bestand.spullen, midden, zoek, (plek, soort) => !buurt.vervangt(plek, soort)).map(buurt.kies), ...buurt.dingen,
];
const hindernissen = maakHindernissen(dingen, zoek);
straat.zetSpullen(hindernissen);

/** Loopt beeld voor beeld, zoals in de app; geeft terug hoe ver het doel nog weg is en hoe vaak iemand in een ding stond. */
async function loop(van: Plaats, doel: Plaats) {
  const speler = maakSpeler({ ...van, hoek: 0 });
  const wandeling = maakWandeling(speler, () => {}, () => {});
  const wacht = async (klaar: () => boolean) => {
    for (let i = 0; i < 5000 && !klaar(); i++) {
      straat.ververs(speler);
      await Promise.resolve();
    }
  };
  let tocht: Awaited<ReturnType<typeof straat.zoekTocht>> | undefined;
  await wacht(() => straat.ligt());
  void straat.zoekTocht(van, doel, { metKaart: true }).then((uit) => (tocht = uit));
  await wacht(() => tocht !== undefined);
  if (!tocht) return { over: Infinity, erin: 0 };
  wandeling.begin(tocht, { plek: { ...doel, hoek: 0 }, doel: { naam: 'doel' }, zonderTrappen: false });
  let erin = 0;
  for (let i = 0; i < 3000 && wandeling.doel() !== null; i++) {
    straat.ververs(speler);
    speler.ververs(0.1, STIL, 0, 5, { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften });
    wandeling.ververs(STIL);
    await Promise.resolve();
    const { x, y, z } = speler.stand();
    if (hindernissen.some(({ vlak, van: onder, tot }) => y >= onder - 0.2 && y < tot && ligtIn([x, z], vlak))) erin++;
  }
  return { over: Math.hypot(speler.stand().x - doel.x, speler.stand().z - doel.z), erin };
}

/** Vanaf de straat, bij de vlaggen, tussen de perkjes, op de groenblauwe tegels en op de stoep bij de busbaan. */
const PLEKKEN: Plaats[] = [[-41, -30], [-20, -19], [-30, -36], [27, -47], [30, -36]]
  .map(([x, z]) => ({ x: x!, y: delft.grond(x!, z!), z: z! }));

test('je loopt over het plein en langs de gevel van elke plek naar elke plek, om alles heen', { timeout: 60_000 }, async () => {
  for (const van of PLEKKEN) {
    for (const doel of PLEKKEN) {
      if (van === doel) continue;
      const { over, erin } = await loop(van, doel);
      expect([over < 1.5, erin], `${van.x},${van.z} naar ${doel.x},${doel.z}: nog ${over} m`).toEqual([true, 0]);
    }
  }
});

test('vanuit het station kom je op het plein', { timeout: 60_000 }, async () => {
  expect((await loop(begin, PLEKKEN[2]!)).over).toBeLessThan(1.5);
});

test('voor elke betonnen bank is ruimte om te gaan zitten', () => {
  for (const { x, z, hoek, id } of maakZitplekken(buurt.dingen)) {
    const [vx, vz] = [x + Math.sin(hoek) * 0.6, z - Math.cos(hoek) * 0.6];
    expect(navigatie.vloerBij({ x: vx, y: delft.grond(vx, vz), z: vz }), id).not.toBeNull();
  }
});
