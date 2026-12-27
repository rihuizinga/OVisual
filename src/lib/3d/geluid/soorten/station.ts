import { fluitje, koffie, telefoon } from '../klank/ding';
import { bank } from '../klank/mensen';
import { blikval, kaartautomaat, kloktik, koppelen, liftstem, omroepzoem, tunnelwind } from '../klank/omgeving';
import { geweigerd, incheck, kaartpiep, liftbel, poortalarm, poortje, uitcheck } from '../klank/station';
import { draaideur } from '../klank/straat/deurEnBon';
import { deurpiep, schuifdeur } from '../klank/trein';
import { kort, LAAG, lus, type Soort } from './soort';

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
  kaartpiep: kort('Piepje van de kaartautomaat', 'de automaat drukt je kaartje', [2.5, 18, 0.34], kaartpiep, { vast: true }),
  incheck: kort('Twee tonen omhoog', 'iemand checkt in bij een poortje of paal', [2.5, 18, 0.36], incheck, { vast: true, belang: 1.3 }),
  uitcheck: kort('Drie tonen omlaag', 'iemand checkt uit bij een poortje of paal', [2.5, 18, 0.36], uitcheck, { vast: true, belang: 1.3 }),
  geweigerd: kort('Twee keer een lage zoemer', 'het poortje of de kaart werkt niet mee', [2.5, 18, 0.38], geweigerd,
    { vast: true, belang: 1.5 }),
  poortje: kort('Deurtjes van een poortje', 'een poortje gaat open of dicht', [2.5, 18, 0.45], poortje, { rate: LAAG, belang: 0.8 }),
  poortalarm: kort('Twee tonen om en om, drie tellen lang', 'iemand springt over een poortje of glipt mee', [3, 26, 0.55], poortalarm,
    { vast: true, rate: LAAG, belang: 2.3 }),
  telefoon: kort('Telefoon gaat over', 'iemand wordt gebeld', [2.5, 16, 0.3], telefoon, { vast: true }),
  koffie: kort('Koffieapparaat: malen, pompen en een straaltje', 'de koffieautomaat zet koffie', [2.5, 14, 0.42], koffie, { belang: 0.9 }),
  bank: kort('Iemand gaat zitten, het hout kraakt', 'iemand gaat op een bank zitten', [2.5, 10, 0.34], bank, { belang: 0.7 }),
  liftstem: kort('Zacht "aa-oo" van de lift, zonder woord', 'de lift zegt dat hij er is', [2, 12, 0.3], liftstem, { vast: true }),
  kloktik: lus('Tikkende stationsklok', 'je staat vlak bij een klok', [1.2, 8, 0.2], kloktik, { rate: LAAG, belang: 0.6 }),
  omroepzoem: lus('Zacht zoemende luidspreker', 'je staat onder een luidspreker', [2, 10, 0.14], omroepzoem, { belang: 0.5 }),
  kaartautomaat: kort('Printer ratelt, kaartje valt in het bakje', 'iemand koopt een kaartje', [2, 14, 0.34], kaartautomaat),
  blikval: kort('Blikje valt uit de automaat', 'iemand koopt drinken uit een automaat', [2, 18, 0.44], blikval),
  tunnelwind: lus('Wind uit de tunnel', 'er komt onder de grond een trein aan; dat gaat vanzelf',
    [9, 40, 0.4], tunnelwind, { rate: LAAG, belang: 1.2 }),
  draaideur: lus('Draaideur zoeft, met borstels over de vloer', 'een draaideur draait; hoe sneller, hoe harder', [1.8, 14, 0.4], draaideur,
    { rate: LAAG, toeren: 0.7, belang: 1.1 }),
  koppelen: kort('Zware klap, haak en lucht', 'twee treinstellen worden gekoppeld', [5, 90, 0.6], koppelen, { belang: 1.3 }),
} satisfies Record<string, Soort>;
