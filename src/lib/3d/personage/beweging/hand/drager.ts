import type { Gereedschap } from '../../uiterlijk';

/** Wat de bewegingen van iemands lijf en spullen moeten weten. */
export interface Drager {
  schaal: number;
  hoofd: number;
  oud: boolean;
  koffer: boolean;
  stok: boolean;
  /** Heeft een fluit aan een koord, zoals een conducteur. */
  fluit?: boolean;
  /** Hoeveel verder de armen van het lijf hangen, om een buik of dikke jas heen, in radialen. */
  ruim?: number;
  /** Hoeveel verder naar voren die hangt, over een borst of buik, in meters. */
  bol?: number;
  inHand: 'niets' | 'telefoon' | 'koffie';
  gereedschap?: Gereedschap;
}
