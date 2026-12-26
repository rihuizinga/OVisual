import { fluitje, koffie, telefoon } from '../klank/ding';
import { bank } from '../klank/mensen';
import { kaartpiep, liftbel, poortje } from '../klank/station';
import { deurpiep, schuifdeur } from '../klank/trein';
import { kort, LAAG, type Soort } from './soort';

export const STATION = {
  // Het fluitje draagt ver: ook aan het eind van het perron moet je weten dat de deuren dichtgaan.
  fluitje: kort('Fluitje van de conducteur: lang en kort', 'de conducteur geeft het vertreksein', [7, 90, 0.85], fluitje,
    { vast: true, belang: 2.5 }),
  deurpiep: kort('Piep: de deuren gaan sluiten', 'het licht boven de treindeur knippert', [2.5, 35, 0.5], deurpiep,
    { vast: true, belang: 2.4 }),
  deurOpen: kort('Treindeur schuift open', 'een treindeur gaat open', [2.5, 25, 0.42], (rate, zaad) => schuifdeur(rate, false, zaad),
    { belang: 2.2 }),
  deurDicht: kort('Treindeur schuift dicht en valt in het slot', 'een treindeur gaat dicht', [2.5, 25, 0.46],
    (rate, zaad) => schuifdeur(rate, true, zaad), { belang: 2.2 }),
  liftbel: kort('Belletje van de lift', 'de lift is er', [2.5, 25, 0.4], liftbel, { vast: true }),
  kaartpiep: kort('Piepje van de incheckpaal', 'iemand checkt in of uit', [2.5, 18, 0.34], kaartpiep, { vast: true }),
  poortje: kort('Deurtjes van een poortje', 'een poortje gaat open of dicht', [2.5, 18, 0.45], poortje, { rate: LAAG, belang: 0.8 }),
  telefoon: kort('Telefoon gaat over', 'iemand wordt gebeld', [2.5, 16, 0.3], telefoon, { vast: true }),
  koffie: kort('Koffieapparaat: malen, pompen en een straaltje', 'de koffieautomaat zet koffie', [2.5, 14, 0.42], koffie, { belang: 0.9 }),
  bank: kort('Iemand gaat zitten, het hout kraakt', 'iemand gaat op een bank zitten', [2.5, 10, 0.34], bank, { belang: 0.7 }),
} satisfies Record<string, Soort>;
