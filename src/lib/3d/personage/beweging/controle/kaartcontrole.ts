import { klem, kortsteDraai } from '../../../../rekenen/getal';
import type { Gezicht, Plaats, Stand } from '../../../wereld/typen';
import type { Kaart, Scanner } from './controle';

export interface Controlewens {
  /** Zit de reiziger? Anders staat die. */
  zit?: boolean;
  wat?: Kaart['wat'];
  /** Lengte van de reiziger ten opzichte van een gewone volwassene. */
  schaal?: number;
  /**
   * Kijkt de speler hier door eigen ogen? Dan komt het kaartje recht tussen jullie in, en buigt de conducteur maar een klein stukje:
   * zo blijft het gezicht in beeld.
   */
  eigenOgen?: boolean;
}

/** Zo houdt een reiziger zijn kaartje op: opzij naar de conducteur toe, hoogte boven de vloer en hoe ver naar voren. */
const PLEK = { zit: { hoog: 1.02, voor: 0.42 }, staat: { hoog: 1.2, voor: 0.4 } } as const;
const [NAAR_RECHTS, NAAR_LINKS] = [0.24, -0.02];
/** Wie aan het raam zit, reikt verder naar het gangpad: naar rechts, en naar links voor het lijf langs. */
const [VERDER_RECHTS, VERDER_LINKS] = [0.09, 0.19];
/** Zo ver voor de reiziger staat de conducteur in het gangpad: naast de knieën, voorbij de rugleuning. */
const VOOR_M = 0.42;
/** Kijk je door eigen ogen: hoe ver je het kaartje naar de conducteur toe houdt, hoe hoog, en hoe diep die hooguit buigt. */
const [REIKT_M, HOOG_M, DIEPST] = [0.46, 0.97, 0.26];
/** Verder draait iemand zijn hoofd niet, in radialen. */
const OPZIJ_MAX = 1.2;

/** Wanneer wat gebeurt, in seconden: het kaartje komt, het apparaat erbij, het piept, beide weg, een knik, en door. */
const TIJD = { pak: 0.35, scan: 1.35, piep: 2.25, weg: 2.6, knik: 3.05, knikEind: 3.65, klaar: 3.75 } as const;

function zetPlek({ x, y, z, hoek }: Stand, opzij: number, hoog: number, voor: number, uit = { x: 0, y: 0, z: 0 }) {
  uit.x = x + Math.cos(hoek) * opzij + Math.sin(hoek) * voor;
  uit.y = y + hoog;
  uit.z = z + Math.sin(hoek) * opzij - Math.cos(hoek) * voor;
  return uit;
}
/** Een vaste plek, een ding dat zelf meebeweegt, of een functie die zegt waar iemand nu is. */
export type Waar = Stand | (() => Stand);
const waar = (wie: Waar) => (typeof wie === 'function' ? wie() : wie);
const hoekNaar = (van: Plaats, naar: Plaats) => Math.atan2(naar.x - van.x, van.z - naar.z);

const kijkt = (van: Stand, naar: Plaats) => klem(kortsteDraai(hoekNaar(van, naar) - van.hoek), -OPZIJ_MAX, OPZIJ_MAX);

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
 * conducteur: zo kiest een speler zelf wanneer die zijn kaartje laat zien. Waar beiden zijn, wordt elk beeld opnieuw gelezen.
 */
export function maakKaartcontrole(reiziger: Waar, conducteur: Waar, wens: Controlewens = {}) {
  const { zit = false, wat = 'telefoon', schaal = 1, eigenOgen = false } = wens;
  const { hoog, voor } = zit ? PLEK.zit : PLEK.staat;
  // Een stoel blijft even hoog, ook voor wie klein is.
  const hoogte = zit ? 0.46 + (hoog - 0.46) * schaal : hoog * schaal;
  const bij = { x: 0, y: 0, z: 0 };
  const plek = { x: 0, y: 0, z: 0 };
  const kaart: Kaart = { wat, bij, voor: plek };
  let [omlaag, op, terug] = [0, 0, 0];
  /** De trein rijdt en draait, dus elk beeld opnieuw. */
  function kijkRond() {
    const [r, c] = [waar(reiziger), waar(conducteur)];
    const kant = Math.cos(r.hoek) * (c.x - r.x) + Math.sin(r.hoek) * (c.z - r.z);
    const verder = (kant > 0 ? VERDER_RECHTS : -VERDER_LINKS) * klem((Math.abs(kant) - 0.7) / 0.4);
    const opzij = NAAR_LINKS + (NAAR_RECHTS - NAAR_LINKS) * klem(0.5 + kant) + verder;
    if (eigenOgen) zetPlek({ ...r, hoek: hoekNaar(r, c) }, 0, HOOG_M, REIKT_M, bij);
    else zetPlek(r, opzij * schaal, hoogte, voor * schaal, bij);
    [plek.x, plek.y, plek.z] = [c.x, c.y, c.z];
    [omlaag, op, terug] = [kijkt(c, bij), kijkt(c, r), kijkt(r, c)];
  }
  kijkRond();
  const klaarhouden: Scanner = { knik: 0 };
  const lezen: Scanner = { bij, knik: 0, diepst: eigenOgen ? DIEPST : undefined };
  const beeld: Beeld = {
    conducteur: { scanner: klaarhouden, blik: op, gezicht: 'blij' },
    reiziger: { kaart: undefined, blik: terug, gezicht: 'neutraal' },
    piept: false,
    klaar: false,
  };
  let tijd = 0;
  return {
    volg(sec: number, toont = true): Beeld {
      kijkRond();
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
