import {
  betaald, kassa, koeldeur, koelkast, koffiemolen, mislukt, oven, ovenbel, ritsel, rolluik, scanner, stoom, winkelbel, winkeldeur,
} from '../klank/winkel';
import { barista, flesje, mandje, pinnen } from '../klank/straat/toonbank';
import { bonnetje, bonscan } from '../klank/straat/deurEnBon';
import { kort, LAAG, lus, soms, type Soort } from './soort';

export const WINKEL = {
  kassa: kort('Kassalade springt open met een klein belletje', 'iemand rekent af', [2, 14, 0.36], kassa),
  scanner: kort('Korte piep van een scanner', 'iets wordt gescand bij de kassa', [1.8, 12, 0.26], scanner, { vast: true }),
  bonnetje: kort('Papier schuift uit de gleuf en wordt afgescheurd', 'de zelfscankassa drukt je bonnetje', [1.5, 9, 0.32], bonnetje),
  bonscan: kort('Twee korte tonen', 'iemand scant zijn bonnetje bij de uitgang', [1.8, 12, 0.28], bonscan, { vast: true }),
  koelkast: lus('Zacht zoemende koelkast', 'er staat een koelvitrine', [1.5, 10, 0.24], koelkast, { rate: LAAG, belang: 0.6 }),
  koeldeur: kort('Glazen koeldeur: rubber laat los en valt weer dicht', 'iemand opent een koelvitrine', [1.5, 10, 0.34], koeldeur),
  betaald: kort('Twee tonen omhoog', 'iemand heeft betaald', [1.8, 12, 0.28], betaald, { vast: true }),
  mislukt: kort('Twee lage tonen', 'betalen of een poortje lukt niet', [1.8, 12, 0.28], mislukt, { vast: true }),
  oven: lus('Ventilator van een broodjesoven, met tikkend metaal', 'de oven staat aan', [1.5, 9, 0.24], oven, { belang: 0.6 }),
  ovenbel: kort('Drie tikjes op een belletje', 'de broodjes zijn klaar', [2, 14, 0.3], ovenbel, { vast: true }),
  koffiemolen: kort('Koffiebonen worden gemalen', 'iemand bestelt koffie', [2, 16, 0.4], koffiemolen),
  stoom: kort('Stoompijpje in de melk', 'de koffie krijgt melkschuim', [2, 14, 0.34], stoom),
  flesje: kort('Flesje of blikje tikt tegen de plank', 'iemand pakt iets te drinken', [1.3, 9, 0.3], flesje),
  mandje: kort('Hengsel van een winkelmandje klapt om', 'iemand pakt een mandje of zet het terug', [1.5, 11, 0.32], mandje),
  pinnen: kort('Vier gelijke toetspiepjes', 'iemand toetst een pincode', [1.3, 7, 0.24], pinnen, { vast: true }),
  barista: soms('Koffie malen en melk opstomen', 'de koffiezaak is open', [2.5, 20, 0.34], barista, { varianten: 4, stilte: [6, 20] }),
  rolluik: kort('Rolluik ratelt omlaag en klapt dicht', 'een winkel gaat open of dicht', [3, 38, 0.5], rolluik),
  winkelbel: kort('Twee zachte tonen omhoog', 'iemand stapt een winkel binnen', [2, 13, 0.28], winkelbel, { vast: true }),
  winkeldeur: kort('Glazen schuifdeur gaat open of dicht', 'de deur van een winkel of hal beweegt', [2, 15, 0.32], winkeldeur),
  ritsel: kort('Geritsel van een papieren zak', 'iemand pakt brood of een tas', [1.2, 7, 0.26], ritsel, { belang: 0.7 }),
} satisfies Record<string, Soort>;
