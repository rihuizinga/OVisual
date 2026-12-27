import type { Haltetrein } from '../../trein/halte/haltetrein';
import { isIn } from '../../trein/halte/binnen';
import type { TreinPlek } from '../../trein/vorm/spoorbocht';
import type { Plaats } from '../../wereld/typen';
import type { Zicht } from '../plek/zicht';
import type { Reiziger, Stap } from '../typen';

/** Een plek in de trein, die meegaat als de trein rijdt. */
interface Mee {
  plek: TreinPlek;
  stoel: TreinPlek | null;
  /** Kijkrichting in de trein. */
  hoek: number;
}

/** Iemand die met een trein meekomt of weggaat. */
export interface Treinrit {
  halte: Haltetrein;
  /** De deur die iemand neemt. */
  deur: string;
  wil: 'eruit' | 'erin' | 'blijft';
  /** Wacht op zijn beurt, of is door de deur gegaan. */
  fase: 'wacht' | 'loopt';
  /** De weg vanaf de deur; null zolang die nog gezocht wordt. */
  weg: readonly Plaats[] | null;
  /** Wat iemand na het uitstappen gaat doen, als `weg` daarheen gaat. */
  daarna: Stap | null;
  /** Welke stoel iemand op het oog heeft. */
  stoel: string | null;
  /** De deuren zijn dicht: iemand staat of zit stil en rijdt mee. */
  mee: Mee | null;
}

/** Kun je in deze trein lopen? Dan liggen zijn vloeren aan het perron. */
export const isOpen = ({ fase, trein }: Haltetrein) => fase === 'staat' && !trein.deuren.dicht;

export const isBinnen = ({ trein }: Haltetrein, plek: Plaats) => isIn(trein.naarTrein(plek), trein.lengte);

/** Is deze trein weg uit beeld? Zit de speler erin, dan blijft iedereen tot de trein ze overneemt. */
export const isVertrokken = ({ loper: { plek } }: Reiziger, { halte }: Treinrit, zicht: Zicht) =>
  halte.fase === 'weg' && !halte.ikBinnen && !zicht(plek);

/** Onthoudt waar iemand in de trein is, op het moment dat de deuren dicht zijn. */
export function houVast(r: Reiziger, rit: Treinrit) {
  const { trein } = rit.halte;
  const { plek, hoek } = r.loper;
  const lokaal = trein.naarTrein(plek);
  r.loper.vx = r.loper.vz = 0;
  rit.mee = {
    plek: lokaal, stoel: r.stap?.zitje ? trein.naarTrein(r.stap.zitje) : null, hoek: hoek - trein.hoekInWereld(lokaal.langs, 0),
  };
}

/** Zet iemand waar zijn plek in de trein nu is. */
export function rijdMee(r: Reiziger, { halte: { trein }, mee }: Treinrit) {
  if (!mee) return;
  const plek = trein.naarWereld(mee.plek);
  const hoek = mee.hoek + trein.hoekInWereld(mee.plek.langs, 0);
  Object.assign(r.loper, { plek, hoek });
  r.thuis = plek;
  if (!r.stap) return;
  r.stap.doel = { ...plek, hoek };
  if (r.stap.zitje && mee.stoel) r.stap.zitje = { ...r.stap.zitje, ...trein.naarWereld(mee.stoel), hoek };
}
