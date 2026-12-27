import { kioskOpLuifel, KIOSKROOD } from './kiosk';
import { LOGOS_AAN, type Merktekening } from './merk';

/**
 * Winkelnamen zoals ze op Nederlandse stations hangen, zelf getekend met lijnen en letters.
 * De merken zijn van hun eigenaren. Staat `LOGOS_AAN` uit, dan komt overal de gewone naam.
 */
export interface Winkelmerk {
  /** Kleur van de hele luifel. */
  vlak: string;
  teken: Merktekening;
  /** Kleur van binnen, voor borden en schorten, als die anders is dan de luifel. */
  huis?: string;
}

type Stift = CanvasRenderingContext2D;
const LETTER = '"Atkinson Hyperlegible Next Variable", "Arial Black", Arial, sans-serif';
const SCHREEF = 'Georgia, "Times New Roman", serif';

interface Tekst {
  tekst: string;
  /** Hoogte van de letters als deel van het vak. */
  maat: number;
  kleur: string;
  /** Midden, als deel van de hoogte. */
  y?: number;
  dikte?: number;
  letter?: string;
  schuin?: boolean;
}

/** Zet tekst met het midden op x; geeft de breedte terug. */
function schrijf(ctx: Stift, x: number, hoog: number, { tekst, maat, kleur, y = 0.53, dikte = 800, letter = LETTER, schuin }: Tekst) {
  ctx.fillStyle = kleur;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${schuin ? 'italic ' : ''}${dikte} ${hoog * maat}px ${letter}`;
  ctx.fillText(tekst, x, hoog * y);
  return ctx.measureText(tekst).width;
}

function schijf(ctx: Stift, x: number, y: number, r: number, kleur: string) {
  ctx.fillStyle = kleur;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ster(ctx: Stift, x: number, y: number, r: number, kleur: string) {
  ctx.fillStyle = kleur;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const [hoek, straal] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? r * 0.42 : r];
    ctx.lineTo(x + Math.cos(hoek) * straal, y + Math.sin(hoek) * straal);
  }
  ctx.fill();
}

/** Alleen een woord in de eigen kleur. */
const woord = (vlak: string, tekst: Tekst): Winkelmerk => ({ vlak, teken: (ctx, b, h) => void schrijf(ctx, b / 2, h, tekst) });

/** Lichtblauw blok met afgeronde hoeken, met "ah" uit losse bogen en stelen. */
const ahToGo: Merktekening = (ctx, b, h) => {
  const x = b / 2 - h * 1.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x + h * 0.34, h * 0.08);
  ctx.lineTo(x + h * 0.95, h * 0.08);
  ctx.quadraticCurveTo(x + h * 1.05, h * 0.08, x + h * 1.05, h * 0.2);
  ctx.lineTo(x + h * 1.05, h * 0.8);
  ctx.quadraticCurveTo(x + h * 1.05, h * 0.92, x + h * 0.93, h * 0.92);
  ctx.lineTo(x + h * 0.12, h * 0.92);
  ctx.quadraticCurveTo(x, h * 0.92, x, h * 0.8);
  ctx.lineTo(x, h * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#00a0df';
  ctx.lineWidth = h * 0.12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + h * 0.36, h * 0.62, h * 0.15, 0, Math.PI * 2);
  ctx.moveTo(x + h * 0.51, h * 0.46);
  ctx.lineTo(x + h * 0.51, h * 0.78);
  ctx.moveTo(x + h * 0.68, h * 0.24);
  ctx.lineTo(x + h * 0.68, h * 0.78);
  ctx.moveTo(x + h * 0.68, h * 0.6);
  ctx.arc(x + h * 0.81, h * 0.6, h * 0.13, Math.PI, 0);
  ctx.lineTo(x + h * 0.94, h * 0.78);
  ctx.stroke();
  schrijf(ctx, x + h * 1.95, h, { tekst: 'to go', maat: 0.62, kleur: '#ffffff', dikte: 700 });
};

/** Groene schijf met een figuur met kroon en golvend haar. */
function zeemeermin(ctx: Stift, x: number, y: number, r: number) {
  schijf(ctx, x, y, r, '#ffffff');
  schijf(ctx, x, y, r * 0.93, '#00704a');
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.09;
  for (const kant of [-1, 1]) {
    for (const uit of [0.34, 0.52, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(x + kant * r * 0.16, y - r * 0.42);
      ctx.bezierCurveTo(x + kant * r * uit * 1.3, y - r * 0.3, x + kant * r * uit * 0.7, y + r * 0.2, x + kant * r * uit, y + r * 0.6);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.14, r * 0.24, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - r * 0.26, y - r * 0.56, r * 0.52, r * 0.14);
  ster(ctx, x, y - r * 0.68, r * 0.17, '#ffffff');
}

/** Alleen het ronde logo, voor op een ruit. */
export const starbucksRond: Merktekening = (ctx, b, h) => zeemeermin(ctx, b / 2, h / 2, h * 0.49);

/** Het ronde logo met de naam ernaast. */
const starbucks: Merktekening = (ctx, b, h) => {
  ctx.font = `800 ${h * 0.5}px ${LETTER}`;
  const lang = ctx.measureText('STARBUCKS').width;
  const x = b / 2 - lang / 2 - h * 0.1;
  const r = h * 0.44;
  zeemeermin(ctx, x, h / 2, r);
  schrijf(ctx, x + r + h * 0.12 + lang / 2, h, { tekst: 'STARBUCKS', maat: 0.5, kleur: '#ffffff' });
};

/** Rode ovaal met geel schuin schrift. */
const smullers: Merktekening = (ctx, b, h) => {
  ctx.fillStyle = '#c8102e';
  ctx.beginPath();
  ctx.ellipse(b / 2, h / 2, Math.min(b * 0.47, h * 2.2), h * 0.44, -0.03, 0, Math.PI * 2);
  ctx.fill();
  schrijf(ctx, b / 2, h, { tekst: 'Smullers', maat: 0.56, kleur: '#ffd100', schuin: true, dikte: 900 });
};

const doner: Merktekening = (ctx, b, h) => {
  schrijf(ctx, b / 2, h, { tekst: 'THE', maat: 0.2, kleur: '#f3e3c3', y: 0.16, dikte: 700 });
  schrijf(ctx, b / 2, h, { tekst: 'DÖNER', maat: 0.54, kleur: '#ffffff', y: 0.5, dikte: 900 });
  schrijf(ctx, b / 2, h, { tekst: 'COMPANY', maat: 0.21, kleur: '#f3e3c3', y: 0.87, dikte: 700 });
};

const gwk: Merktekening = (ctx, b, h) => {
  ctx.font = `800 ${h * 0.52}px ${LETTER}`;
  const [links, rechts] = [ctx.measureText('GWK').width, ctx.measureText('Travelex').width];
  const begin = b / 2 - (links + rechts + h * 0.3) / 2;
  schrijf(ctx, begin + links / 2, h, { tekst: 'GWK', maat: 0.52, kleur: '#ffcb05' });
  schrijf(ctx, begin + links + h * 0.3 + rechts / 2, h, { tekst: 'Travelex', maat: 0.52, kleur: '#ffffff' });
};

/** Twee broodhelften met de naam ertussen. */
const burgerKing: Merktekening = (ctx, b, h) => {
  ctx.fillStyle = '#f5a01d';
  for (const kant of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(b / 2, h * (0.5 + kant * 0.24), h * 0.62, h * 0.2, 0, kant < 0 ? Math.PI : 0, kant < 0 ? 0 : Math.PI);
    ctx.fill();
  }
  schrijf(ctx, b / 2, h, { tekst: 'BURGER', maat: 0.24, kleur: '#d62300', y: 0.39, dikte: 900 });
  schrijf(ctx, b / 2, h, { tekst: 'KING', maat: 0.27, kleur: '#d62300', y: 0.63, dikte: 900 });
};

const MERKEN: readonly [RegExp, Winkelmerk][] = [
  [/^AH to go/i, { vlak: '#00a0df', teken: ahToGo }],
  [/^Kiosk/i, { vlak: KIOSKROOD, teken: kioskOpLuifel }],
  [/^Starbucks/i, { vlak: '#1f3933', teken: starbucks }],
  [/^Smullers/i, { vlak: '#ffd100', teken: smullers }],
  [/D.ner Company/i, { vlak: '#1c1917', teken: doner }],
  [/^GWK/i, { vlak: '#2a1a7a', teken: gwk }],
  [/^Burger King/i, { vlak: '#f5ebdc', teken: burgerKing, huis: '#d62300' }],
  [/^HEMA/i, woord('#e4001b', { tekst: 'HEMA', maat: 0.74, kleur: '#ffffff', dikte: 700 })],
  [/^Etos/i, { ...woord('#ffffff', { tekst: 'etos', maat: 0.78, kleur: '#0095da', y: 0.48 }), huis: '#0095da' }],
  [/^Bruna/i, woord('#d50032', { tekst: 'Bruna', maat: 0.72, kleur: '#ffffff' })],
  [/^Rituals/i, woord('#1f1b18', { tekst: 'RITUALS...', maat: 0.5, kleur: '#efe6d8', letter: SCHREEF, dikte: 400 })],
  [/^Dunkin/i, woord('#ffffff', { tekst: "DUNKIN'", maat: 0.66, kleur: '#ff671f', dikte: 900 })],
  [/^YO!/i, woord('#ee7623', { tekst: 'YO! Sushi', maat: 0.7, kleur: '#ffffff', schuin: true, dikte: 900 })],
  [/^Julia/i, {
    ...woord('#f3ece0', { tekst: "Julia's", maat: 0.74, kleur: '#b3202a', letter: SCHREEF, schuin: true, dikte: 700 }), huis: '#b3202a',
  }],
  [/^Sissy/i, woord('#f4f1ec', { tekst: 'SISSY-BOY', maat: 0.5, kleur: '#22201e', dikte: 500 })],
  [/^Victoria/i, woord('#1b1517', { tekst: "VICTORIA'S SECRET", maat: 0.42, kleur: '#f3c6d3', letter: SCHREEF, dikte: 400 })],
  [/^Bakker Bart/i, woord('#7a1f2b', { tekst: 'Bakker Bart', maat: 0.62, kleur: '#ffffff', letter: SCHREEF, dikte: 700 })],
];

/** Uiterlijk van een bekende winkel, of null: dan komt de gewone naam op de luifel. */
export function winkelmerk(naam: string): Winkelmerk | null {
  return LOGOS_AAN ? (MERKEN.find(([past]) => past.test(naam))?.[1] ?? null) : null;
}

/** De kleur waarin een winkel van binnen is aangekleed. */
export const huiskleur = ({ naam, tint }: { naam: string; tint: string }) => winkelmerk(naam)?.huis ?? tint;
