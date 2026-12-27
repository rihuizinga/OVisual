import { LOGOS_AAN, type Merktekening } from './merk';

/** Losse letters op een wand, met waar dat zo is een rond bordje dat haaks op de wand hangt. */
export interface Losletters {
  /** Lengte van de tekst, in keren de hoogte. */
  lang: number;
  teken: Merktekening;
  rond?: Merktekening;
}

const LETTER = '"Atkinson Hyperlegible Next Variable", "Arial Black", Arial, sans-serif';

const tekst = (woorden: string, kleur: string, maat = 0.8, links = 0): Merktekening => (ctx, b, h) => {
  ctx.fillStyle = kleur;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${h * maat}px ${LETTER}`;
  ctx.fillText(woorden, (b + links * h) / 2, h * 0.53, b - links * h - 8);
};

/** Oranje rondje met een draaiend spit erin, en de naam in kleine letters ernaast. */
const doner: Merktekening = (ctx, b, h) => {
  tekst('The Döner Company', '#e2560a', 0.66, 1.1)(ctx, b, h);
  ctx.fillStyle = '#e2560a';
  ctx.beginPath();
  ctx.arc(h * 0.5, h * 0.5, h * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(h * 0.3, h * 0.27);
  ctx.lineTo(h * 0.7, h * 0.27);
  ctx.lineTo(h * 0.58, h * 0.72);
  ctx.lineTo(h * 0.42, h * 0.72);
  ctx.fill();
  ctx.fillRect(h * 0.48, h * 0.16, h * 0.04, h * 0.68);
};

const ahRond: Merktekening = (ctx, b, h) => {
  ctx.fillStyle = '#00a0df';
  ctx.beginPath();
  ctx.arc(b / 2, h / 2, h * 0.49, 0, Math.PI * 2);
  ctx.fill();
  tekst('ah', '#ffffff', 0.56)(ctx, b, h * 0.86);
  tekst('to go', '#ffffff', 0.2)(ctx, b, h * 1.5);
};

const LETTERS: readonly [RegExp, Losletters][] = [
  [/starbucks/i, { lang: 9.6, teken: tekst('STARBUCKS COFFEE', '#1b2320') }],
  [/^ah to go/i, { lang: 4.4, teken: tekst('AH to go', '#008fca'), rond: ahRond }],
  [/d.ner/i, { lang: 7.4, teken: doner }],
];

/** Letters in de kleuren van de zaak; een onbekende naam krijgt gewone donkere letters. */
export function losseLetters(naam: string): Losletters {
  const eigen = LOGOS_AAN ? LETTERS.find(([past]) => past.test(naam))?.[1] : undefined;
  return eigen ?? { lang: Math.max(2, naam.length * 0.55), teken: tekst(naam, '#1b2320', 0.7) };
}
