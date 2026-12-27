import { klem, kortsteDraai } from '../../../../rekenen/getal';
import type { Gezicht, Plaats, Stand } from '../../../wereld/typen';
import type { Kaart, Scanner } from './controle';

export interface Controlewens {
  /** Zit de reiziger? Anders staat die. */
  zit?: boolean;
  wat?: Kaart['wat'];
  /** Lengte van de reiziger ten opzichte van een gewone volwassene. */
  schaal?: number;
}

/** Zo houdt een reiziger zijn kaartje op: opzij naar de conducteur toe, hoogte boven de vloer en hoe ver naar voren. */
const PLEK = { zit: { hoog: 1.02, voor: 0.42 }, staat: { hoog: 1.2, voor: 0.4 } } as const;
const [NAAR_RECHTS, NAAR_LINKS] = [0.24, -0.02];
/** Wie aan het raam zit, reikt verder naar het gangpad: naar rechts, en naar links voor het lijf langs. */
const [VERDER_RECHTS, VERDER_LINKS] = [0.09, 0.19];
/** Zo ver voor de reiziger staat de conducteur in het gangpad: naast de knieën, voorbij de rugleuning. */
const VOOR_M = 0.42;
/** Verder draait iemand zijn hoofd niet, in radialen. */
const OPZIJ_MAX = 1.2;

/** Wanneer wat gebeurt, in seconden: het kaartje komt, het apparaat erbij, het piept, beide weg, een knik, en door. */
const TIJD = { pak: 0.35, scan: 1.35, piep: 2.25, weg: 2.6, knik: 3.05, knikEind: 3.65, klaar: 3.75 } as const;

const zetPlek = ({ x, y, z, hoek }: Stand, opzij: number, hoog: number, voor: number): Plaats => ({
  x: x + Math.cos(hoek) * opzij + Math.sin(hoek) * voor,
  y: y + hoog,
  z: z + Math.sin(hoek) * opzij - Math.cos(hoek) * voor,
});
const hoekNaar = (van: Plaats, naar: Plaats) => Math.atan2(naar.x - van.x, van.z - naar.z);

/** Waar de conducteur in het gangpad gaat staan. `opzij` is hoe ver het midden daarvan rechts van de reiziger ligt; links is negatief. */
export function controleplek(reiziger: Stand, opzij: number): Stand {
  const plek = zetPlek(reiziger, opzij, 0, VOOR_M);
  return { ...plek, hoek: reiziger.hoek - (Math.sign(opzij) * Math.PI) / 2 };
}

/** Wat je over de houding van de conducteur en de reiziger heen legt. */
interface Beeld {
  conducteur: { scanner: Scanner; blik: number; gezicht: Gezicht };
  reiziger: { kaart?: Kaart; blik?: number; gezicht?: Gezicht };
  /** Eén beeld waar: nu klinkt het apparaat. */
  piept: boolean;
  /** De conducteur kan door; de reiziger stopt zijn kaartje nog weg. */
  klaar: boolean;
}

/**
 * Eén kaartcontrole. Begin als de conducteur stilstaat, en roep `volg` elk beeld aan. Zolang `toont` niet waar is, wacht de
 * conducteur: zo kiest een speler zelf wanneer die zijn kaartje laat zien.
 */
export function maakKaartcontrole(reiziger: Stand, conducteur: Stand, { zit = false, wat = 'telefoon', schaal = 1 }: Controlewens = {}) {
  const { hoog, voor } = zit ? PLEK.zit : PLEK.staat;
  const rechts = zetPlek(reiziger, 1, 0, 0);
  const kant = (conducteur.x - reiziger.x) * (rechts.x - reiziger.x) + (conducteur.z - reiziger.z) * (rechts.z - reiziger.z);
  const verder = (kant > 0 ? VERDER_RECHTS : -VERDER_LINKS) * klem((Math.abs(kant) - 0.7) / 0.4);
  const opzij = NAAR_LINKS + (NAAR_RECHTS - NAAR_LINKS) * klem(0.5 + kant) + verder;
  // Een stoel blijft even hoog, ook voor wie klein is.
  const bij = zetPlek(reiziger, opzij * schaal, zit ? 0.46 + (hoog - 0.46) * schaal : hoog * schaal, voor * schaal);
  const kaart: Kaart = { wat, bij, voor: conducteur };
  const kijkt = (van: Stand, naar: Plaats) => klem(kortsteDraai(hoekNaar(van, naar) - van.hoek), -OPZIJ_MAX, OPZIJ_MAX);
  const [omlaag, op] = [kijkt(conducteur, bij), kijkt(conducteur, reiziger)];
  const terug = kijkt(reiziger, conducteur);
  const klaarhouden: Scanner = { knik: 0 };
  const lezen: Scanner = { bij, knik: 0 };
  const beeld: Beeld = {
    conducteur: { scanner: klaarhouden, blik: op, gezicht: 'blij' },
    reiziger: { kaart: undefined, blik: terug, gezicht: 'neutraal' },
    piept: false,
    klaar: false,
  };
  let tijd = 0;
  return {
    volg(sec: number, toont = true): Beeld {
      const vorige = tijd;
      tijd += sec;
      if (!toont && vorige <= TIJD.pak) tijd = Math.min(tijd, TIJD.pak);
      const leest = tijd > TIJD.scan && tijd < TIJD.weg;
      beeld.conducteur.scanner = leest ? lezen : klaarhouden;
      beeld.conducteur.blik = leest ? omlaag : op;
      klaarhouden.knik = Math.sin(Math.PI * klem((tijd - TIJD.knik) / (TIJD.knikEind - TIJD.knik))) ** 2;
      beeld.reiziger.kaart = tijd > TIJD.pak && tijd < TIJD.weg + 0.1 ? kaart : undefined;
      beeld.reiziger.blik = tijd < TIJD.klaar ? terug : 0;
      beeld.reiziger.gezicht = tijd > TIJD.piep && tijd < TIJD.klaar ? 'blij' : 'neutraal';
      beeld.piept = vorige < TIJD.piep && tijd >= TIJD.piep;
      beeld.klaar = tijd >= TIJD.klaar;
      return beeld;
    },
  };
}
