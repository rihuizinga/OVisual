import type { Ritregel, Ritscherm } from './ritscherm';

type Stift = CanvasRenderingContext2D;
type Letter = readonly [dikte: number, maat: number];

/** Maat van het beeld. Eén pixel is ruim een millimeter: de letters zijn zo groot als op een echt scherm boven het gangpad. */
export const SCHERMMAAT = { breed: 768, hoog: 336 };
const { breed: B, hoog: H } = SCHERMMAAT;
const [BLAUW, NACHT, WIT, ZACHT, GEEL, ROOD] = ['#0b3b91', '#071a4a', '#ffffff', '#c9d6f5', '#ffc917', '#ffb3a8'];
const LETTER = '"Atkinson Hyperlegible Next Variable", sans-serif';
const [RAND, KOP, MIDDEN, RIJ] = [22, 54, 200, 45];
const NAAM_X = 190;
/** Meer dan dit persen we een woord niet samen; past het dan nog niet, dan worden de letters kleiner. */
const SMALST = 0.85;

/** Schrijft een woord zo dat het altijd past. */
function schrijf(stift: Stift, tekst: string, x: number, y: number, [dikte, maat]: Letter, kleur: string, ruimte = B) {
  const zet = (hoog: number) => void (stift.font = `${dikte} ${hoog}px ${LETTER}`);
  zet(maat);
  const past = ruimte / (stift.measureText(tekst)?.width || 1);
  if (past < SMALST) zet(Math.floor((maat * past) / SMALST));
  stift.fillStyle = kleur;
  stift.fillText(tekst, x, y, ruimte);
}

function rechts(stift: Stift, tekst: string, x: number, y: number, letter: Letter, kleur: string) {
  stift.textAlign = 'right';
  schrijf(stift, tekst, x, y, letter, kleur);
  stift.textAlign = 'left';
}

/** Wit vlak met het spoor, zoals op de borden; geel als het spoor gewijzigd is. */
function tekenSpoor(stift: Stift, spoor: string, ander: boolean) {
  const [breed, hoog] = [168, 50];
  const [x, y] = [B - RAND - breed, KOP + 10];
  stift.fillStyle = ander ? GEEL : WIT;
  stift.fillRect(x, y, breed, hoog);
  schrijf(stift, 'spoor', x + 12, y + hoog / 2 + 2, [600, 30], BLAUW);
  stift.textAlign = 'center';
  schrijf(stift, spoor, x + 128, y + hoog / 2 + 2, [700, 46], BLAUW, 68);
  stift.textAlign = 'left';
}

/** De volgende halte over de volle breedte, zo groot dat je hem een paar rijen verder nog leest. */
function tekenVolgende(stift: Stift, { naam, tijd, later, spoor, ander }: Ritregel) {
  const y = KOP + 36;
  schrijf(stift, tijd, RAND, y, [700, 50], WIT, 140);
  if (later > 0) schrijf(stift, `+${later} min`, RAND + 156, y, [700, 38], ROOD, 150);
  else schrijf(stift, 'Volgende halte', RAND + 156, y, [500, 34], ZACHT, 260);
  if (spoor) tekenSpoor(stift, spoor, ander);
  schrijf(stift, naam, RAND, KOP + 104, [700, 80], WIT, B - 2 * RAND);
}

function tekenDaarna(stift: Stift, { naam, tijd, later, spoor, ander }: Ritregel, y: number) {
  schrijf(stift, tijd, RAND, y, [600, 36], WIT, 96);
  if (later > 0) schrijf(stift, `+${later}`, RAND + 100, y, [700, 30], ROOD, 56);
  schrijf(stift, naam, NAAM_X, y, [600, 38], WIT, B - NAAM_X - RAND - (spoor ? 140 : 0));
  if (spoor) rechts(stift, `spoor ${spoor}`, B - RAND, y, [600, 30], ander ? GEEL : ZACHT);
}

/** Zonder tijden: de plaatsen onder elkaar, zo groot als het er zijn. */
function tekenVia(stift: Stift, via: readonly string[]) {
  const getoond = via.slice(0, 4);
  const rij = (H - KOP) / (getoond.length + 0.4);
  const maat = Math.min(62, rij * 0.75);
  schrijf(stift, 'via', RAND, KOP + rij * 0.7, [500, 40], ZACHT);
  getoond.forEach((naam, i) => schrijf(stift, naam, RAND + 76, KOP + rij * (i + 0.7), [700, maat], WIT, B - 2 * RAND - 76));
}

/** Bovenaan waar de trein heen gaat en hoe laat het is, dan de volgende halte groot, en daaronder wat er nog komt. */
export function tekenRitscherm(stift: Stift, { naar, klok, volgende, daarna, via, melding }: Ritscherm) {
  stift.textBaseline = 'middle';
  stift.textAlign = 'left';
  stift.fillStyle = NACHT;
  stift.fillRect(0, 0, B, H);
  stift.fillStyle = BLAUW;
  stift.fillRect(0, 0, B, KOP);
  if (volgende) stift.fillRect(0, MIDDEN, B, 3);
  schrijf(stift, 'naar', RAND, KOP / 2 + 2, [500, 30], ZACHT);
  schrijf(stift, naar, RAND + 72, KOP / 2 + 1, [700, 38], WIT, B - 2 * RAND - 76 - 130);
  rechts(stift, klok, B - RAND, KOP / 2 + 1, [700, 38], WIT);
  if (volgende) tekenVolgende(stift, volgende);
  else if (via.length > 0) tekenVia(stift, via);
  else if (melding) schrijf(stift, melding, RAND, KOP + 64, [700, 48], WIT, B - 2 * RAND);
  daarna.forEach((halte, i) => tekenDaarna(stift, halte, MIDDEN + RIJ * (i + 0.5) + 2));
}

/** Eén korte boodschap over het hele scherm; de eerste regel is de kop. */
export function tekenBoodschap(stift: Stift, tekst: string) {
  const [kop, ...rest] = tekst.split('\n');
  stift.textBaseline = 'middle';
  stift.textAlign = 'left';
  stift.fillStyle = NACHT;
  stift.fillRect(0, 0, B, H);
  if (rest.length > 0) {
    schrijf(stift, kop!, RAND, H * 0.3, [600, 48], ZACHT, B - 2 * RAND);
    schrijf(stift, rest.join(' '), RAND, H * 0.56, [700, 86], WIT, B - 2 * RAND);
  } else schrijf(stift, kop!, RAND, H / 2, [600, 72], WIT, B - 2 * RAND);
}
