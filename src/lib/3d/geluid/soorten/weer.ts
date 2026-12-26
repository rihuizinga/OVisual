import { dakregen, straatregen } from '../klank/straat/water';
import { donder, hagel, luchtalarm, vuurpijl } from '../klank/weer';
import { kort, LAAG, lus, soms, type Soort } from './soort';

/** `maakMomenten` speelt deze op het goede moment; hagel volgt uit `zetWeer`. */
export const WEER = {
  dakregen: lus('Regen tikt op het dak', 'het regent en je staat binnen onder het dak', [5, 40, 0.34], dakregen,
    { rate: LAAG, belang: 0.8 }),
  straatregen: lus('Spetters op de stenen en water in de put', 'het regent en je staat op straat', [5, 40, 0.3], straatregen,
    { belang: 0.7 }),
  donder: kort('Donder vlakbij: een krakende klap en gerommel', 'het bliksemt dichtbij', [400, 3000, 0.7],
    (rate, zaad) => donder(rate, zaad, false), { rate: LAAG, zone: 'lucht', belang: 1.4 }),
  donderVer: kort('Gerommel in de verte', 'het bliksemt ver weg', [1500, 14_000, 0.5],
    (rate, zaad) => donder(rate, zaad, true), { rate: LAAG, zone: 'lucht' }),
  hagel: lus('Hagel die stuitert', 'het hagelt', [5, 40, 0.5], hagel, { zone: 'lucht', belang: 1 }),
  vuurpijl: kort('Vuurpijl met een knal', 'iemand steekt een vuurpijl af', [40, 900, 0.6], vuurpijl, { zone: 'lucht', varianten: 6 }),
  vuurwerk: soms('Vuurwerk in de verte', 'het is oudejaarsavond', [120, 2500, 0.5], vuurpijl,
    { rate: LAAG, zone: 'lucht', varianten: 6, stilte: [0.2, 3] }),
  luchtalarm: lus('Aanhoudende toon van het luchtalarm', 'het is de eerste maandag van de maand, twaalf uur', [150, 4000, 0.45], luchtalarm,
    { zone: 'lucht', belang: 1.6, rate: LAAG }),
} satisfies Record<string, Soort>;
