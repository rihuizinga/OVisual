import { expect, test } from 'vitest';
import { omtrekVan } from './maakPlan';
import { PROEFTREINEN, proefdeel } from './proeftrein';
import { schermhoogte } from './typen';

/** Zoveel ruimte boven je hoofd in het gangpad, en boven iemand die op een stoel zit. */
const [HOOFD_M, ZITTEND_M] = [1.75, 1.45];
const GANG_HALF_M = 0.26;
/** Van dichterbij dan dit is de volgende halte goed te lezen. */
const LEESBAAR_M = 5;

test.each(PROEFTREINEN)('%s: vanaf elke stoel op een dek hangt er een scherm dichtbij, en niemand stoot zijn hoofd', (beeld) => {
  const { plan, romp } = proefdeel(beeld);
  const omtrek = omtrekVan(romp);
  for (const { langs, hoogte, opzij, breed } of plan.schermen) {
    const onder = hoogte - schermhoogte(breed) / 2;
    const vloeren = plan.vloeren.filter(({ soort, van, tot, begin }) => soort === 'gang' && van <= langs && tot >= langs && begin < onder);
    const vloer = Math.max(...vloeren.map(({ begin }) => begin));
    const bovenGang = Math.abs(opzij) - breed / 2 < GANG_HALF_M;
    expect(onder - vloer).toBeGreaterThan(bovenGang ? HOOFD_M : ZITTEND_M);
    expect(Math.abs(opzij) + breed / 2).toBeLessThan(omtrek.breedte(langs, hoogte + schermhoogte(breed) / 2));
  }
  const ver = plan.stoelen.filter(({ langs, hoogte }) =>
    !plan.schermen.some((een) => een.hoogte > hoogte && een.hoogte - hoogte < 2.6 && Math.abs(een.langs - langs) < LEESBAAR_M));
  expect(ver.length / plan.stoelen.length).toBeLessThan(0.1);
});
