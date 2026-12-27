import { accordeon, chips, gitaar, krant, paraplu, rits } from '../klank/spullen';
import { baby, blaf, HANDEN, hoest, kind, klap, lach, nagels, nies, telefoonstem } from '../klank/volk';
import { kort, LAAG, soms, type Soort } from './soort';

export const MENSEN = {
  lach: kort('Iemand lacht', 'twee mensen hebben plezier', [2, 22, 0.34], lach, { varianten: 6, belang: 0.9 }),
  hoest: kort('Iemand hoest', 'iemand is verkouden', [2, 20, 0.32], hoest, { varianten: 6, belang: 0.8 }),
  nies: kort('Iemand niest', 'iemand moet niezen', [2, 24, 0.4], nies, { varianten: 4, belang: 0.9 }),
  kind: kort('Een kind roept blij, zonder woorden', 'een kind speelt', [2.5, 30, 0.36], kind, { varianten: 6, belang: 0.9 }),
  baby: soms('Een baby huilt met halen', 'er staat een kinderwagen', [2.5, 30, 0.34], baby, { stilte: [1, 7] }),
  hond: kort('Een hond blaft', 'een hond ziet een andere hond', [3, 45, 0.44], blaf, { varianten: 6 }),
  nagels: soms('Nagels van een hond tikken op de tegels', 'er loopt een hond over een harde vloer', [1.5, 12, 0.26], nagels,
    { varianten: 1, stilte: [0, 0.6], belang: 0.7 }),
  gitaar: soms('Straatmuzikant met gitaar, eigen wijsjes', 'er zit een gitarist', [4, 40, 0.46], gitaar,
    { rate: LAAG, stilte: [1.5, 5], belang: 1.2 }),
  accordeon: soms('Straatmuzikant met accordeon, eigen wijsjes', 'er staat een accordeonist', [4, 45, 0.4], accordeon,
    { rate: LAAG, stilte: [1.5, 5], belang: 1.2 }),
  klap: kort('Iemand klapt één keer in zijn handen', 'een liedje is uit', [2.5, 34, 0.34], klap, { varianten: HANDEN * 3, belang: 0.6 }),
  telefoonstem: kort('Dun stemmetje uit een telefoon, niet te verstaan', 'iemand belt met de luidspreker aan', [1.2, 8, 0.24], telefoonstem,
    { rate: LAAG, belang: 0.7 }),
  chips: kort('Iemand eet chips', 'iemand op een bankje eet iets', [1.2, 8, 0.26], chips, { belang: 0.7 }),
  rits: kort('Rits van een jas of tas', 'iemand maakt zijn jas dicht', [1.2, 8, 0.26], rits, { belang: 0.7 }),
  paraplu: kort('Paraplu springt open', 'iemand gaat de regen in', [1.5, 14, 0.36], paraplu, { belang: 0.8 }),
  krant: kort('Bladzijde van een krant slaat om', 'iemand leest een krant', [1.2, 9, 0.28], krant, { belang: 0.7 }),
} satisfies Record<string, Soort>;
