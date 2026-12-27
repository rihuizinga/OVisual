import type { Houding, Plaats } from '../../../wereld/typen';
import type { MetFiets } from '../fietsen';
import type { Sprong } from '../springen/springen';
import type { Trap } from '../trap';
import type { Zitvlak } from '../zitten/zitten';
import type { Kaart, Scanner } from '../controle/controle';
import type { Ritgevoel } from '../onderweg/ritgevoel';
import type { Tafel } from '../onderweg/tafel';
import type { Tijdverdrijf } from '../onderweg/tijdverdrijf';
import type { Handplekken } from './klavier';
import type { Gereedschap } from '../../uiterlijk';

/** Wat de bewegingen van iemands lijf en spullen moeten weten. */
export interface Drager {
  schaal: number;
  hoofd: number;
  oud: boolean;
  koffer: boolean;
  stok: boolean;
  /** Zit in een rolstoel. */
  rolstoel?: boolean;
  rugzak?: boolean;
  /** Draagt een tas op de rechterheup. */
  zijtas?: boolean;
  /** Heeft een fluit aan een koord, zoals een conducteur. */
  fluit?: boolean;
  /** Hoeveel verder de armen van het lijf hangen, om een buik of dikke jas heen, in radialen. */
  ruim?: number;
  /** Hoeveel verder naar voren die hangt, over een borst of buik, in meters. */
  bol?: number;
  inHand: 'niets' | 'telefoon' | 'koffie';
  gereedschap?: Gereedschap;
}

export interface Tilt {
  rechts?: Plaats;
  links?: Plaats;
}

/** Een houding, met eventueel zitten terwijl iemand praat, belt of koffie drinkt. */
export interface Personagehouding extends Houding {
  zit?: boolean;
  /**
   * Waar iemand op zit als het geen stoel is: zonder leuning, op een trede, sokkel of kaderand. Hoort bij `zit`; geef het ook
   * mee bij het opstaan. De rand ligt 0,3 m vóór de plek, en `y` is de vloer waar de voeten horen.
   */
  zitvlak?: Zitvlak;
  /** Waar de hand heen gaat bij drukken, pakken, weggooien, handen wassen en schoonmaken: een plek in de wereld. */
  reik?: Plaats;
  /** Houdt iets groots vast dat zelf beweegt, zoals een loopplank: per hand een plek in de wereld. Het lijf buigt mee. */
  tilt?: Tilt;
  /** Waar iemand zijn telefoon houdt om in te checken: vlak boven de lezer, in de wereld. Kan stilstaand en in het voorbijgaan. */
  lezer?: Plaats;
  /**
   * Midden van het glas van een scanner, in de wereld: wie iets in de hand heeft, houdt dat er even voor, zoals een bonnetje of
   * iets uit een winkel. Het glas ligt plat, of kijkt met `staand` naar iemand toe.
   */
  scan?: Plaats & { staand?: boolean };
  /** Conducteur: heeft het apparaat voor kaartjes voor de buik, ook tijdens het lopen, of houdt het ergens bij. */
  scanner?: Scanner;
  /** Je kijkt door de ogen van deze persoon: dan zit het hoofd zelf niet in beeld. Met `zittend` pas als hij echt zit. */
  zonderHoofd?: boolean | 'zittend';
  /** Pakt telefoon of vervoerspas uit de binnenzak en laat die zien; zonder dit veld gaat hij weer weg. Kan zittend en staand. */
  kaart?: Kaart;
  /** Wijst met een vinger naar een plek in de wereld, dichtbij zoals op een scherm of ver weg. Kan zittend en staand, voor of opzij. */
  wijst?: Plaats;
  /** Bij het gebaar `wachten`: altijd met de armen over elkaar. Zonder dit wacht ieder op zijn eigen manier. */
  armen?: 'over elkaar';
  /** Zittend in de trein bij het gebaar `zitten`: lezen, uit het raam kijken of dommelen. */
  doet?: Tijdverdrijf;
  /** Zit aan een tafel, uit `tafelVoor`: vrije handen liggen erop, en een boek komt erboven. */
  tafel?: Tafel;
  /** Een punt op een paal om je aan vast te houden, in de wereld; `y` is de hoogte van de hand. De andere hand blijft vrij. */
  paal?: Plaats;
  /** Hoe de vloer beweegt in een rijdende trein of bus, uit `maakRitgevoel`: iemand wiegt mee met bochten en remmen. */
  rit?: Ritgevoel;
  /** Beide handen vlak voor je, zoals op de toetsen van een piano. */
  handen?: Handplekken;
  /** Bij het gebaar `klappen`: hoe ver de handen nu open zijn. 0 is tegen elkaar: dan klinkt de klap. */
  klap?: number;
  /**
   * Zit achter een balie met `handen` op het toetsenbord. `op` is hoe ver iemand opkijkt naar bezoek, `knik` hoe diep het knikje
   * is, allebei van 0 tot 1. `maakBaliewerk` in `zitten/balie.ts` maakt dit voor je.
   */
  balie?: { op: number; knik: number };
  /** Op de fiets, of met de fiets aan de hand. Wie rijdt, zit waar het zadel is; x en z tellen dan niet. */
  fiets?: MetFiets;
  /** Geef mee zolang iemand op een trap is of er vlak voor of achter: dan komen de voeten op de treden. */
  trap?: Trap;
  /**
   * Hoe zichtbaar iemand is: 0 is weg, 1 of leeg is gewoon. Ertussen vervaagt iemand met een fijn ruispatroon, voor wie minder
   * beweging wil zien. Laat dit van beeld naar beeld lopen; de houding gaat gewoon door.
   */
  zichtbaar?: number;
  /** Wordt geduwd in een rolstoel: de wielen draaien, maar de handen blijven op schoot. */
  geduwd?: boolean;
  /** Duwt iemand in een rolstoel, die `DUWT_OP_M` (0,62 m) voor je is en dezelfde kant op kijkt. */
  duwt?: boolean;
  /** Springt over een dicht poortje; `springOver` zegt waar iemand dan is. */
  sprong?: Sprong;
}
