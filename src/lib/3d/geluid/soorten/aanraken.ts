import {
  afval, droger, dweil, kaartje, kar, klaptafel, klep, klink, kluis, knop, kraan, papierrol, schakelaar, slot, stofzuiger, vacuum, watertap,
  zeep,
} from '../klank/aanraken';
import { kort, LAAG, lus, type Soort } from './soort';

/** Alles wat je zelf kunt bedienen, en de spullen van de schoonmaak. */
export const AANRAKEN = {
  wcDeur: kort('Klink en een deur die dichtvalt', 'een wc-deur gaat open of dicht', [1.5, 12, 0.4], klink),
  slot: kort('Draaislot klikt', 'iemand doet een deur op slot of van het slot', [1.2, 8, 0.34], slot),
  spoelen: kort('Treintoilet zuigt met een harde hap lucht', 'iemand spoelt de wc door', [1.5, 14, 0.55], vacuum),
  kraan: lus('Stromend water in een wasbak', 'de kraan staat open', [1.2, 9, 0.34], kraan),
  zeep: kort('Zeeppompje', 'iemand pakt zeep', [1, 5, 0.28], zeep),
  droger: lus('Handdroger blaast', 'de handdroger staat aan', [1.5, 14, 0.46], droger),
  papierrol: kort('Papierrol draait en het papier scheurt', 'iemand pakt wc-papier of een doekje', [1, 6, 0.3], papierrol),
  klep: kort('Klepje valt dicht', 'een prullenbak gaat dicht', [1.5, 11, 0.36], klep),
  afval: kort('Iets valt in de prullenbak', 'iemand gooit iets weg', [1.5, 9, 0.32], afval),
  klaptafel: kort('Klaptafeltje gaat open of dicht', 'iemand gebruikt een tafeltje in de trein', [1.2, 8, 0.34], klaptafel),
  knop: kort('Knop klikt', 'iemand drukt op een knop van een deur, lift of automaat', [1, 7, 0.3], knop),
  leeslamp: kort('Klein schakelaartje', 'een leeslampje gaat aan of uit', [1, 4, 0.22], schakelaar),
  kaartje: kort('Automaat drukt een kaartje en laat het vallen', 'de kaartautomaat is klaar', [1.5, 11, 0.34], kaartje),
  watertap: kort('Flesje loopt vol', 'iemand vult een fles bij het watertappunt', [1.5, 10, 0.32], watertap),
  kluis: kort('Kluisdeurtje en een zoemend slot', 'een bagagekluis gaat open of dicht', [2, 16, 0.42], kluis),
  dweil: lus('Natte dweil veegt over de vloer', 'een schoonmaker dweilt', [1.5, 10, 0.3], dweil, { rate: LAAG }),
  schoonmaakkar: lus('Rollende kar met een rammelende emmer', 'een schoonmaker duwt zijn kar', [2, 18, 0.38], kar, { rate: LAAG }),
  stofzuiger: lus('Stofzuiger', 'een schoonmaker zuigt de trein of de hal', [2, 24, 0.42], stofzuiger, { rate: LAAG }),
} satisfies Record<string, Soort>;
