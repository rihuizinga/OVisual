import {
  autodeur, automotor, banden, boogpiep, busdeur, busknielt, diesel, fietsbel, fietsenrek, metrowielen, trambel, tramwielen, vrijwiel, zoem,
} from '../klank/verkeer';
import { autoklap, bons, claxon, knipperlicht, plons } from '../klank/straat/auto';
import { haltegong, stopknop } from '../klank/straat/bus';
import { fietsslot, remmen, standaard, trappen } from '../klank/straat/fiets';
import { kaartFout, kaartGoed } from '../klank/straat/kaartscan';
import { metrodeur, metrowind, tramdeur, wissel } from '../klank/straat/rails';
import { stationair } from '../klank/trein';
import { kort, LAAG, lus, rijdend, type Soort } from './soort';

export const VERVOER = {
  busDiesel: rijdend('Dieselbus: ronkt bij de halte en trekt brommend op', 'een dieselbus is in de buurt', [5, 110, 0.75], [diesel, banden],
    { rate: LAAG, top: 14, toeren: 1.1 }),
  busElektrisch: rijdend('Elektrische bus: bijna stil bij de halte, banden als hij rijdt', 'een elektrische bus is in de buurt',
    [5, 80, 0.6],
    [zoem, banden], { rate: LAAG, top: 14, toeren: 1.4 }),
  tram: rijdend('Tram: staal op staal met een zingende motor', 'een tram is in de buurt', [5, 130, 0.8], [stationair, tramwielen],
    { rate: LAAG, top: 13, toeren: 0.1 }),
  metro: rijdend('Metro: hol gerommel en een hoge zoem', 'een metro is in de buurt', [5, 160, 0.85], [stationair, metrowielen],
    { rate: LAAG, top: 20, toeren: 0.1 }),
  auto: rijdend('Auto rijdt voorbij', 'een auto is in de buurt', [4, 80, 0.6], [automotor, banden],
    { rate: LAAG, top: 14, toeren: 1.2, belang: 1 }),
  taxi: rijdend('Taxi wacht met draaiende motor', 'een taxi staat bij het station', [3, 60, 0.5], [diesel, banden],
    { rate: LAAG, top: 14, toeren: 1.2, belang: 1 }),
  fiets: rijdend('Vrijwiel van een fiets tikt zachtjes', 'iemand fietst langs', [2, 16, 0.4], [vrijwiel], { top: 5, belang: 1 }),
  boogpiep: lus('Wielen van een tram zingen in de bocht', 'een tram rijdt door een krappe bocht', [6, 120, 0.5], boogpiep, { belang: 1.2 }),
  busdeur: kort('Vouwdeur van een bus, met lucht', 'de deur van een bus gaat open of dicht', [3, 28, 0.42], busdeur, { belang: 1.2 }),
  busknielt: kort('Bus zakt met een zucht naar de stoep', 'een bus knielt bij de halte', [3, 30, 0.44], busknielt),
  trambel: kort('Trambel, twee slagen', 'een tram waarschuwt of vertrekt', [6, 110, 0.6], trambel, { vast: true, belang: 1.6 }),
  kaartGoed: kort('Tikje en een hoge piep', 'de conducteur scant een goed kaartje', [1, 6, 0.26], kaartGoed, { vast: true, zone: 'trein' }),
  kaartFout: kort('Drie lage piepjes', 'de conducteur scant een kaartje dat niet klopt', [1, 6, 0.28], kaartFout,
    { vast: true, zone: 'trein', belang: 1.2 }),
  tramdeur: kort('Twee toontjes en een deur die schuift', 'de deur van een tram gaat dicht', [3, 28, 0.42], tramdeur, { belang: 1.2 }),
  wissel: kort('Wielen slaan over een wissel', 'een tram rijdt over een wissel of kruising', [5, 60, 0.5], wissel, { belang: 1.2 }),
  metrodeur: kort('Drie toontjes en een deur die snel dichtgaat', 'de deur van een metro gaat dicht', [3, 28, 0.42], metrodeur,
    { belang: 1.2 }),
  metrowind: kort('Lucht uit de tunnel', 'er komt een metro het station in', [6, 45, 0.42], metrowind, { rate: LAAG }),
  fietsbel: kort('Fietsbel', 'een fietser waarschuwt', [3, 35, 0.4], fietsbel, { belang: 1.3 }),
  fietsenrek: kort('Fiets rammelt in het rek', 'iemand zet een fiets weg of pakt hem', [2, 22, 0.36], fietsenrek),
  fietstrap: rijdend('Trappen: ketting en banden', 'iemand trapt op een fiets', [2, 16, 0.36], [trappen], { top: 5, belang: 1 }),
  fietsrem: lus('Remblokjes schuren met een zacht piepje', 'een fietser remt', [2, 18, 0.32], remmen, { belang: 1.1 }),
  fietsslot: kort('Ringslot ratelt en klikt vast', 'iemand zet een fiets op slot of haalt hem eraf', [1.5, 12, 0.36], fietsslot),
  fietsstandaard: kort('Standaard klapt in of uit', 'iemand zet een fiets neer', [1.5, 14, 0.36], standaard),
  haltegong: kort('Zachte gong van twee tonen', 'de bus noemt de volgende halte', [2.5, 14, 0.36], haltegong, { vast: true, belang: 1.3 }),
  stopknop: kort('Klik en een belletje', 'iemand drukt in de bus op stop', [2, 12, 0.34], stopknop, { vast: true, belang: 1.2 }),
  claxon: kort('Claxon met twee tonen', 'je drukt in de auto op de claxon', [6, 90, 0.5], claxon, { vast: true, belang: 1.5 }),
  knipperlicht: kort('Tik, tak', 'je maakt een bocht met de auto', [1.5, 8, 0.26], knipperlicht, { vast: true }),
  autoZoem: rijdend('Elektrische auto: een zachte zoem en banden', 'een elektrische auto rijdt', [4, 60, 0.45], [zoem, banden],
    { rate: LAAG, top: 14, toeren: 1.8, belang: 1 }),
  autoklap: kort('Klap van plaatwerk en glas', 'je botst met de auto', [6, 90, 0.55], autoklap, { belang: 1.6 }),
  bons: kort('Zachte bons', 'je rijdt iemand omver', [3, 35, 0.4], bons, { belang: 1.3 }),
  plons: kort('Grote plons en bellen', 'je rijdt met de auto het water in', [6, 80, 0.55], plons, { belang: 1.6 }),
  autodeur: kort('Portier van een auto slaat dicht', 'iemand stapt in of uit een auto', [3, 35, 0.44], autodeur),
} satisfies Record<string, Soort>;
