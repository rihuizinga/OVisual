import { tekenPijl } from './tekenPijl';
import { BORDLETTER } from './tekenSpoorbord';

/** Oranjegeel van de borden boven de poortjes van de fietsenstalling in Delft; naar foto's. */
export const POORTGEEL = '#f9a825';
const ZWART = '#101112';
/** Zo breed is het bord bij 128 hoog. */
export const POORTBORD_BREED = 520;
const HOOG = 128;
/** Naast het gele vlak staat de pijl op zwart, met eronder een gele strook. */
const [PIJLVAK, STROOK, VAK] = [76, 27, 76];

export interface Poortbord {
  kant: 'links' | 'rechts';
  sporen: readonly [string, string];
  regels: readonly [string, string];
}

/** Zwart vakje met een klein "spoor" boven het nummer; linksboven mist een hoekje. */
function tekenSpoorvak(stift: CanvasRenderingContext2D, nummer: string, x: number, y: number) {
  stift.fillStyle = ZWART;
  stift.beginPath();
  for (const [dx, dy] of [[0, 14], [38, 14], [38, 0], [VAK, 0], [VAK, VAK], [0, VAK]] as const) stift.lineTo(x + dx, y + dy);
  stift.fill();
  stift.textAlign = 'left';
  stift.font = `600 12px ${BORDLETTER}`;
  stift.fillText('spoor', x, y + 11);
  stift.fillStyle = POORTGEEL;
  stift.textAlign = 'center';
  stift.font = `700 58px ${BORDLETTER}`;
  stift.fillText(nummer, x + VAK / 2, y + 67);
}

/** Bord naar twee sporen met de eindbestemming in twee regels, 520 bij 128. */
export function tekenPoortbord(stift: CanvasRenderingContext2D, { kant, sporen, regels }: Poortbord) {
  const links = kant === 'links';
  /** Plek vanaf de kant van de pijl, voor iets van deze breedte. */
  const plek = (vanaf: number, breed: number) => (links ? vanaf : POORTBORD_BREED - vanaf - breed);
  stift.save();
  stift.textBaseline = 'alphabetic';
  stift.fillStyle = POORTGEEL;
  stift.fillRect(0, 0, POORTBORD_BREED, HOOG);
  stift.fillStyle = ZWART;
  stift.fillRect(plek(0, PIJLVAK), 0, PIJLVAK, HOOG - STROOK);
  tekenPijl(stift, kant, [plek(9, 58), 28, 58], POORTGEEL);
  const eerste = PIJLVAK + 14;
  const tweede = eerste + VAK + 16;
  // Links en rechts lees je de sporen van laag naar hoog.
  tekenSpoorvak(stift, sporen[0], plek(links ? eerste : tweede, VAK), 20);
  tekenSpoorvak(stift, sporen[1], plek(links ? tweede : eerste, VAK), 20);
  stift.fillStyle = ZWART;
  stift.textAlign = links ? 'left' : 'right';
  stift.font = `700 40px ${BORDLETTER}`;
  const begin = tweede + VAK + 16;
  regels.forEach((regel, i) => stift.fillText(regel, links ? begin : POORTBORD_BREED - begin, 48 + i * 43, POORTBORD_BREED - begin - 12));
  stift.restore();
}
