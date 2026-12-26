import type { Punt } from '../../spoor/spoorpad';
import { maakToeval, type Stift } from '../basis/tekenvel';

/**
 * Tekening in de geest van de stadsplattegrond op het plafond: een langgerekte vestingstad met grachten, blokken huizen en
 * polders eromheen. Het is een eigen tekening, geen kopie van de kaart uit 1877.
 */
export const KAART_PX = [1536, 2048] as const;

const INKT = '#152f6e';
const WATER = '#456bb4';
const PAPIER = '#eef1ef';

/** Omtrek van de stad, met de knikken van oude bolwerken. */
const STAD: Punt[] = [
  [560, 210],
  [760, 170],
  [960, 230],
  [1080, 380],
  [1130, 620],
  [1150, 900],
  [1120, 1200],
  [1130, 1480],
  [1040, 1720],
  [860, 1830],
  [640, 1820],
  [470, 1700],
  [400, 1450],
  [420, 1180],
  [390, 900],
  [410, 620],
  [450, 380],
];
/** Grachten in de lengte: x boven, x midden, x onder en breedte. */
const GRACHTEN = [
  [560, 520, 560, 20],
  [690, 650, 680, 24],
  [850, 800, 800, 16],
  [985, 960, 930, 20],
] as const;
/** Dwarsstraten en dwarsgrachten: y links, y rechts en breedte. */
const DWARS = [
  [330, 350, 8],
  [440, 420, 14],
  [560, 590, 7],
  [690, 680, 9],
  [800, 830, 16],
  [930, 920, 7],
  [1040, 1060, 8],
  [1150, 1140, 15],
  [1270, 1290, 7],
  [1390, 1370, 9],
  [1500, 1520, 14],
  [1620, 1610, 7],
  [1720, 1730, 8],
] as const;

function omtrek(stift: Stift, punten: readonly Punt[]) {
  stift.beginPath();
  punten.forEach(([x, y]) => stift.lineTo(x, y));
  stift.closePath();
}

const grachtX = ([a, b, c]: readonly [number, number, number, number], y: number) => {
  const t = (y - 200) / 1600;
  return t < 0.5 ? a + (b - a) * t * 2 : b + (c - b) * (t - 0.5) * 2;
};

function polder(stift: Stift) {
  const toeval = maakToeval(61);
  stift.strokeStyle = INKT;
  for (let i = 0; i < 46; i++) {
    const [x, y, hoek] = [toeval() * 1536, toeval() * 2048, toeval() > 0.5 ? 0.35 : -1.1];
    const [b, l] = [70 + toeval() * 150, 120 + toeval() * 260];
    stift.save();
    stift.translate(x, y);
    stift.rotate(hoek + toeval() * 0.1);
    stift.fillStyle = ['#e2e9ec', '#d6e2ee', '#eef1ef'][i % 3]!;
    stift.fillRect(-b / 2, -l / 2, b, l);
    stift.globalAlpha = 0.5;
    stift.lineWidth = 2;
    for (let k = -b / 2; k <= b / 2; k += 13) {
      stift.beginPath();
      stift.moveTo(k, -l / 2);
      stift.lineTo(k, l / 2);
      stift.stroke();
    }
    stift.restore();
  }
}

/** Blokken huizen: een rand van smalle percelen rond een binnentuin. */
function blokken(stift: Stift) {
  const toeval = maakToeval(77);
  const zijden: ((y: number) => number)[] = [() => 380, ...GRACHTEN.map((gracht) => (y: number) => grachtX(gracht, y)), () => 1160];
  const rijen: (readonly number[])[] = [[190, 190], ...DWARS, [1840, 1840]];
  stift.lineWidth = 1.6;
  for (let r = 1; r < rijen.length; r++) {
    for (let k = 1; k < zijden.length; k++) {
      const [y0, y1] = [rijen[r - 1]![0]! + 12, rijen[r]![0]! - 12];
      const [x0, x1] = [zijden[k - 1]!((y0 + y1) / 2) + 20, zijden[k]!((y0 + y1) / 2) - 20];
      const markt = k === 4 && r === 6;
      if (markt || x1 - x0 < 24 || y1 - y0 < 24) continue;
      stift.fillStyle = ['#dde6f1', '#cfdced', '#e6ecf2'][Math.floor(toeval() * 3)]!;
      stift.fillRect(x0, y0, x1 - x0, y1 - y0);
      stift.fillStyle = '#e6edf0';
      stift.fillRect(x0 + 24, y0 + 20, Math.max(0, x1 - x0 - 48), Math.max(0, y1 - y0 - 40));
      stift.strokeStyle = INKT;
      stift.strokeRect(x0, y0, x1 - x0, y1 - y0);
      for (let y = y0; y < y1; y += 7 + toeval() * 9) {
        for (const x of [x0, x1 - 24]) {
          stift.beginPath();
          stift.moveTo(x, y);
          stift.lineTo(x + 24, y);
          stift.stroke();
        }
      }
    }
  }
}

/** Water zoals op een oude kaart: lichtblauw, met aan elke kant een dunne lijn voor de kade. Volgt het huidige pad. */
function kade(stift: Stift, breed: number) {
  stift.strokeStyle = INKT;
  stift.lineWidth = breed;
  stift.stroke();
  stift.strokeStyle = WATER;
  stift.lineWidth = breed - 7;
  stift.stroke();
}

function water(stift: Stift) {
  stift.lineCap = 'round';
  for (const [links, rechts, breed] of DWARS) {
    stift.beginPath();
    stift.moveTo(380, links);
    stift.lineTo(1160, rechts);
    if (breed >= 14) kade(stift, breed);
    else {
      stift.strokeStyle = PAPIER;
      stift.lineWidth = breed;
      stift.stroke();
    }
  }
  for (const gracht of GRACHTEN) {
    stift.beginPath();
    for (let y = 190; y <= 1850; y += 80) stift.lineTo(grachtX(gracht, y), y);
    kade(stift, gracht[3]);
  }
}

function kerken(stift: Stift) {
  stift.fillStyle = INKT;
  for (const [x, y, s] of [
    [985, 885, 1],
    [600, 745, 0.9],
    [560, 1590, 0.6],
  ] as const) {
    stift.fillRect(x - 58 * s, y - 13 * s, 116 * s, 26 * s);
    stift.fillRect(x + 4 * s, y - 34 * s, 24 * s, 68 * s);
    stift.fillRect(x - 78 * s, y - 16 * s, 24 * s, 32 * s);
  }
}

function namen(stift: Stift) {
  stift.fillStyle = INKT;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  // Sierlijk en zo groot dat je stukken ervan herkent, ook al is de kaart in latten geknipt.
  const zet = (tekst: string, x: number, y: number, maat: number, hoek = 0) => {
    stift.save();
    stift.translate(x, y);
    stift.rotate(hoek);
    stift.font = `italic 700 ${maat}px "Snell Roundhand", "Apple Chancery", Georgia, "Times New Roman", serif`;
    stift.fillText(tekst, 0, 0);
    stift.restore();
  };
  zet('Delft', 1330, 1000, 300, Math.PI / 2);
  zet('Oude Delft', 528, 1230, 84, Math.PI / 2);
  zet('Koornmarkt', 690, 1400, 78, Math.PI / 2);
  zet('Markt', 890, 885, 96);
  zet('Verwersdijk', 975, 520, 78, Math.PI / 2);
  zet('Schie', 1150, 1900, 110, 0.5);
  zet('Hof van Delft', 170, 780, 130, -Math.PI / 2);
  zet('Vrijenban', 1300, 300, 120, 0.4);
}

export function tekenKaart(stift: Stift) {
  const [breed, hoog] = KAART_PX;
  stift.fillStyle = PAPIER;
  stift.fillRect(0, 0, breed, hoog);
  polder(stift);
  // Singel en vestinggracht.
  stift.lineJoin = 'round';
  omtrek(stift, STAD);
  kade(stift, 58);
  stift.fillStyle = PAPIER;
  stift.fill();
  stift.lineWidth = 3;
  stift.strokeStyle = INKT;
  stift.stroke();
  stift.save();
  stift.clip();
  blokken(stift);
  water(stift);
  kerken(stift);
  stift.restore();
  stift.beginPath();
  for (const [x, y] of [
    [900, 1840],
    [980, 1920],
    [1080, 1990],
    [1150, 2060],
  ] as const)
    stift.lineTo(x, y);
  kade(stift, 40);
  // Het spoor langs de westkant van de stad.
  stift.strokeStyle = INKT;
  stift.lineWidth = 9;
  stift.setLineDash([26, 12]);
  stift.beginPath();
  for (const [x, y] of [
    [250, 0],
    [300, 500],
    [310, 1100],
    [330, 1600],
    [420, 2048],
  ] as const)
    stift.lineTo(x, y);
  stift.stroke();
  stift.setLineDash([]);
  namen(stift);
}
