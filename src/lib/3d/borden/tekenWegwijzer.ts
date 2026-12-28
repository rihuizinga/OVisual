import { tekenPictogram, type Pictogram } from './pictogrammen';
import { tekenPijl, type Pijlrichting } from './tekenPijl';
import { BORDLETTER } from './tekenSpoorbord';

/** Blauw van de bewegwijzering op stations. */
export const WEGWIJZERBLAUW = '#0b3b91';
const WIT = '#eef1f6';

export type Bordstuk =
  | { pijl: Pijlrichting }
  | { beeld: Pictogram }
  | { spoor: string }
  | { tekst: string; sub?: string }
  /** Schuift alles hierna naar de rechterkant. */
  | { ruimte: true };

const HOOG = 128;

function breedte(stift: CanvasRenderingContext2D, stuk: Bordstuk): number {
  if ('ruimte' in stuk) return 0;
  if ('tekst' in stuk) {
    stift.font = `600 ${stuk.sub ? 50 : 62}px ${BORDLETTER}`;
    const hoofd = stift.measureText(stuk.tekst).width;
    stift.font = `500 32px ${BORDLETTER}`;
    return Math.max(hoofd, stuk.sub ? stift.measureText(stuk.sub).width : 0) + 10;
  }
  return 'spoor' in stuk ? Math.max(92, 46 + stuk.spoor.length * 34) : 92;
}

function tekenStuk(stift: CanvasRenderingContext2D, stuk: Bordstuk, [x, breed]: [number, number]) {
  if ('pijl' in stuk) tekenPijl(stift, stuk.pijl, [x + 6, 24, 80], WIT);
  else if ('beeld' in stuk) tekenPictogram(stift, stuk.beeld, [x, 18, 92], WIT, WEGWIJZERBLAUW);
  else if ('spoor' in stuk) {
    stift.fillStyle = WIT;
    stift.beginPath();
    stift.roundRect(x, 18, breed, 92, 8);
    stift.fill();
    stift.fillStyle = WEGWIJZERBLAUW;
    stift.textAlign = 'center';
    stift.font = `700 68px ${BORDLETTER}`;
    stift.fillText(stuk.spoor, x + breed / 2, 88);
  } else if ('tekst' in stuk) {
    stift.fillStyle = WIT;
    stift.textAlign = 'left';
    stift.font = `600 ${stuk.sub ? 50 : 62}px ${BORDLETTER}`;
    stift.fillText(stuk.tekst, x, stuk.sub ? 62 : 86);
    stift.font = `500 32px ${BORDLETTER}`;
    if (stuk.sub) stift.fillText(stuk.sub, x, 104);
  }
}

/** Tekent een blauw bord van `breed` bij 128 pixels; past de inhoud niet, dan krimpt die mee. */
export function tekenWegwijzer(stift: CanvasRenderingContext2D, stukken: readonly Bordstuk[], breed: number) {
  stift.save();
  stift.fillStyle = WEGWIJZERBLAUW;
  stift.fillRect(0, 0, breed, HOOG);
  stift.textBaseline = 'alphabetic';
  const [tussen, marge] = [22, 26];
  const maten = stukken.map((stuk) => breedte(stift, stuk));
  const totaal = maten.reduce((som, maat) => som + maat, 0) + tussen * (stukken.length - 1);
  const schaal = Math.min(1, (breed - marge * 2) / totaal);
  stift.translate(marge, (HOOG * (1 - schaal)) / 2);
  stift.scale(schaal, schaal);
  const over = (breed - marge * 2) / schaal - totaal;
  const vullers = stukken.filter((stuk) => 'ruimte' in stuk).length;
  let x = 0;
  stukken.forEach((stuk, i) => {
    tekenStuk(stift, stuk, [x, maten[i]!]);
    x += maten[i]! + tussen + ('ruimte' in stuk ? over / vullers : 0);
  });
  stift.restore();
}

/** Groen bord naar de nooduitgang. */
export function tekenNooduitgang(stift: CanvasRenderingContext2D, breed: number, hoog: number, richting: Pijlrichting) {
  stift.fillStyle = '#0f8a4d';
  stift.fillRect(0, 0, breed, hoog);
  tekenPijl(stift, richting, [breed * 0.62, hoog * 0.18, hoog * 0.64]);
  tekenPictogram(stift, 'uitgang', [breed * 0.12, hoog * 0.12, hoog * 0.76], '#ffffff', '#0f8a4d');
}
