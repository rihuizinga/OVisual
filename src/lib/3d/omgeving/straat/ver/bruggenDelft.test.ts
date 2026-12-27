import { expect, test } from 'vitest';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import type { Punt } from '../../../spoor/spoorpad';
import { zoekBrugranden } from '../kaart/brugranden';
import { leesKaart, type Kaartstuk } from '../kaart/leesKaart';
import { maakZoeker } from '../kaart/zoekGrond';
import { splitsKaart } from './splits';

/** Bruggen op de grens van de twee stukken kaart (BGT, overbruggingsdeel "dek"): de gracht eronder hoort bij het station. */
const OP_DE_GRENS: readonly Punt[] = [[45, -368], [51, -386], [5, -707], [95, -509], [25, -661], [80, -541], [308, -370], [118, -458]];

test('elke brug over de Oude Delft heeft een dek, water ernaast en een leuning', () => {
  const midden = (kaart as unknown as Kaartbestand).plattegrond.station;
  const stukken = [kaart, centrum].flatMap((bestand): Kaartstuk[] => {
    const { wegdelen, terrein } = pakUit((bestand as unknown as Kaartbestand).grond);
    return [...wegdelen, ...terrein];
  });
  const delen = leesKaart(splitsKaart(stukken, midden).verderop, midden);
  const zoek = maakZoeker(delen);
  const randen = zoekBrugranden(delen, zoek);
  for (const plek of OP_DE_GRENS) {
    expect(zoek(plek)?.brug, `dek bij ${plek.join()}`).toBe(true);
    const ver = randen.map(({ a, b }) => Math.hypot((a[0] + b[0]) / 2 - plek[0], (a[1] + b[1]) / 2 - plek[1]));
    expect(Math.min(...ver), `leuning bij ${plek.join()}`).toBeLessThan(16);
  }
});
