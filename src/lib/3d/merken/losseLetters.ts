import { LOGOS_AAN, type Merktekening } from './merk';

/** Losse letters op een wand, met waar dat zo is een rond bordje dat haaks op de wand hangt. */
export interface Losletters {
  /** Lengte van de tekst, in keren de hoogte. */
  lang: number;
  /** Hoogte in meters, als die anders is dan gewone letters. */
  hoog?: number;
  teken: Merktekening;
  /** Een bord met een eigen vlak, in plaats van losse letters. */
  bord?: boolean;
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

const DONERROOD = '#e2470a';

/** Rond logo met een draaiend spit erin; `x` is het midden. */
function spit(ctx: CanvasRenderingContext2D, x: number, h: number, vlak: string, vorm: string) {
  ctx.fillStyle = vlak;
  ctx.beginPath();
  ctx.arc(x, h * 0.5, h * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = vorm;
  ctx.beginPath();
  for (const [opzij, y] of [[-0.2, 0.27], [0.2, 0.27], [0.08, 0.72], [-0.08, 0.72]] as const) ctx.lineTo(x + opzij * h, y * h);
  ctx.fill();
  ctx.fillRect(x - h * 0.02, h * 0.16, h * 0.04, h * 0.68);
}

/** Gele letters met een rond logo ervoor. */
const doner: Merktekening = (ctx, b, h) => {
  spit(ctx, h * 0.5, h, '#f2ac12', '#ffffff');
  tekst('The Döner Company', '#f2ac12', 0.66, 1.1)(ctx, b, h);
};

/** Losse letters in drie regels, rood en groen, met het ronde logo ervoor. */
export const donerletters: Merktekening = (ctx, b, h) => {
  spit(ctx, h * 0.5, h, DONERROOD, '#ffffff');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${h * 0.26}px ${LETTER}`;
  ([['The', '#2f7d3a'], ['Döner', DONERROOD], ['Company', '#2f7d3a']] as const).forEach(([regel, kleur], i) => {
    ctx.fillStyle = kleur;
    ctx.fillText(regel, h * 1.04, h * (0.23 + i * 0.27), b - h * 1.1);
  });
};

/** Witte lichtletters met een dunne donkere rand, zodat ze op een witte wand leesbaar blijven. */
const smullers: Merktekening = (ctx, b, h) => {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${h * 0.7}px ${LETTER}`;
  ctx.strokeStyle = '#4a4a48';
  ctx.lineWidth = h * 0.09;
  ctx.lineJoin = 'round';
  ctx.strokeText('Smullers', b / 2, h * 0.53, b - 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Smullers', b / 2, h * 0.53, b - 12);
};

/** Rode tekstballon met een dikke witte rand, een donkere buitenlijn en een punt linksonder. */
const kiosk: Merktekening = (ctx, b, h) => {
  const ballon = (rand: number, kleur: string) => {
    const [x, y, breed, hoog] = [rand, rand, b - 2 * rand, h * 0.76 - 2 * rand];
    ctx.fillStyle = kleur;
    ctx.beginPath();
    ctx.roundRect(x, y, breed, hoog, h * 0.16 - rand);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b * 0.2 + rand, y + hoog - 1);
    ctx.lineTo(b * 0.2 + rand, h * 0.98 - rand * 2.4);
    ctx.lineTo(b * 0.2 + h * 0.3 - rand * 1.4, y + hoog - 1);
    ctx.fill();
  };
  ballon(0, '#2a2523');
  ballon(h * 0.014, '#ffffff');
  ballon(h * 0.07, '#e23218');
  tekst('Kiosk', '#ffffff', 0.66)(ctx, b, h * 0.76);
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
  [/^smullers/i, { lang: 3.6, hoog: 0.36, teken: smullers }],
  [/^kiosk/i, { lang: 2.05, hoog: 0.52, teken: kiosk, bord: true }],
];

/** Letters in de kleuren van de zaak; een onbekende naam krijgt gewone donkere letters. */
export function losseLetters(naam: string): Losletters {
  const eigen = LOGOS_AAN ? LETTERS.find(([past]) => past.test(naam))?.[1] : undefined;
  return eigen ?? { lang: Math.max(2, naam.length * 0.55), teken: tekst(naam, '#1b2320', 0.7) };
}
