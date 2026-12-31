import { maakToeval } from '../../../../fiets/toeval';
import { opVel, PUT, vul, wandX, type Stift, type Vlek } from './perspectief';

/** Schotten van de kast, van achter naar voren, en de planken onder de straat. */
const SCHOTTEN = [9.4, 7.4, 5.9, 4.75, 3.8, 3.05, 2.4] as const;
const PLANKEN = [0.12, 1.45, 2.75, 4.05, 5.4] as const;
const DIK_M = 0.09;
const RUG = ['#7f3436', '#93504e', '#64292c', '#8a5a44', '#3f5f4a', '#2b2d31', '#9a7a52', '#74413a', '#51705c'] as const;

type Kant = -1 | 1;
/** Een plek op de wand; `uit` is hoever iets uit de wand naar het midden steekt. */
const opWand = (kant: Kant, ver: number, diep: number, uit = 0): Vlek => opVel(kant * (wandX(ver) - uit), diep, ver);
const vlak = (kant: Kant, [v0, v1]: readonly [number, number], [d0, d1]: readonly [number, number], uit = 0): Vlek[] =>
  [opWand(kant, v0, d0, uit), opWand(kant, v1, d0, uit), opWand(kant, v1, d1, uit), opWand(kant, v0, d1, uit)];

/** Vakken met schaduw erin en lichte planken ervoor. `inVak` zet er iets in: `voor` en `achter` zijn afstanden, `plank` is de diepte. */
function tekenKast(stift: Stift, kant: Kant, inVak: (nr: number, voor: number, achter: number, plank: number, hoog: number) => void) {
  vul(stift, vlak(kant, [PUT.voor * 0.8, PUT.achter], [0, 7]), '#8b9098');
  let nr = 0;
  for (let k = 0; k < SCHOTTEN.length - 1; k++) for (let r = 0; r < PLANKEN.length - 1; r++) {
    const [achter, voor] = [SCHOTTEN[k]! - DIK_M, SCHOTTEN[k + 1]! + DIK_M];
    const [boven, plank] = [PLANKEN[r]! + DIK_M, PLANKEN[r + 1]! - DIK_M];
    const donker = 58 - r * 7;
    vul(stift, vlak(kant, [voor, achter], [boven, plank]), `hsl(215 6% ${donker * 0.72}%)`);
    // De zijkant van het schot en de bovenkant van de plank, dieper in de kast.
    vul(stift, vlak(kant, [achter - 0.22, achter], [boven, plank]), `hsl(215 6% ${donker * 0.95}%)`);
    vul(stift, vlak(kant, [voor, achter], [plank - 0.13, plank]), `hsl(210 8% ${donker + 14}%)`);
    inVak(nr++, voor + 0.05, achter - 0.24, plank, plank - boven);
  }
}

/** Rechts: planken vol boeken, hier en daar een stapeltje en een wereldbol. */
export function tekenBoeken(stift: Stift) {
  const toeval = maakToeval(5);
  tekenKast(stift, 1, (nr, voor, achter, plank, hoog) => {
    if (nr === 9) return tekenBol(stift, (voor + achter) / 2, plank);
    let ver = achter;
    const einde = voor + (achter - voor) * toeval() * 0.45;
    while (ver > einde) {
      const dik = 0.1 + toeval() * 0.12;
      const [van, top] = [Math.max(voor, ver - dik), plank - hoog * (0.6 + toeval() * 0.28)];
      const kleur = RUG[Math.floor(toeval() * RUG.length)]!;
      vul(stift, vlak(1, [van, ver - 0.012], [top, plank], 0.02), kleur);
      vul(stift, vlak(1, [van, van + dik * 0.25], [top, plank], 0.02), 'rgba(255, 235, 220, 0.2)');
      for (const op of [0.14, 0.2, 0.8]) {
        const streep = top + (plank - top) * op;
        vul(stift, vlak(1, [van + 0.012, ver - 0.024], [streep, streep + 0.025], 0.02), 'rgba(236, 205, 150, 0.6)');
      }
      ver -= dik;
    }
  });
}

function tekenBol(stift: Stift, ver: number, plank: number) {
  const [[x, y], [, voet]] = [opWand(1, ver, plank - 0.62), opWand(1, ver, plank)];
  const straal = (voet - y) * 0.62;
  stift.fillStyle = '#c3c9cd';
  stift.beginPath();
  stift.ellipse(x, voet - straal * 0.15, straal * 0.8, straal * 0.28, 0, 0, Math.PI * 2);
  stift.fill();
  const licht = stift.createRadialGradient(x - straal * 0.35, y - straal * 0.35, straal * 0.1, x, y, straal);
  licht.addColorStop(0, '#e9f0ea');
  licht.addColorStop(0.5, '#7fa39a');
  licht.addColorStop(1, '#40605f');
  stift.fillStyle = licht;
  stift.beginPath();
  stift.arc(x, y, straal, 0, Math.PI * 2);
  stift.fill();
  stift.strokeStyle = '#d9dcdc';
  stift.lineWidth = straal * 0.1;
  stift.beginPath();
  stift.arc(x, y, straal * 1.12, -1.2, 1.8);
  stift.stroke();
}

/** Omtrek van een glas in een vak: `u` van 0 tot 1 langs de plank, `v` van 0 op de plank tot 1 bovenin. */
type Omtrek = readonly (readonly [u: number, v: number])[];
const spiegel = (helft: Omtrek): Omtrek => [...helft, ...[...helft].reverse().map(([u, v]) => [1 - u, v] as const)];
const KOLF = spiegel([[0.12, 0], [0.08, 0.1], [0.38, 0.58], [0.38, 0.86], [0.33, 0.9]]);
const BEKER = spiegel([[0.16, 0], [0.16, 0.66], [0.12, 0.7]]);
const FLES = spiegel([[0.24, 0], [0.22, 0.5], [0.4, 0.64], [0.4, 0.86]]);
const ZANDLOPER = spiegel([
  [0.18, 0], [0.18, 0.06], [0.24, 0.1], [0.28, 0.3], [0.47, 0.43], [0.28, 0.58], [0.24, 0.78], [0.18, 0.8], [0.18, 0.86],
]);
const VOET = spiegel([[0.12, 0], [0.12, 0.1], [0.3, 0.14]]);
const GLAZEN: readonly (readonly [Omtrek, vloeistof: string | null])[] = [
  [KOLF, '#a8a04e'], [BEKER, null], [FLES, '#8a4a46'], [ZANDLOPER, '#b98d55'], [KOLF, '#7fa9bd'], [FLES, '#6f94b0'], [BEKER, '#b56f8e'],
];

/** Links: kolven, bekers, flesjes, een zandloper, een rekje met buisjes en een microscoop. */
export function tekenGlaswerk(stift: Stift) {
  tekenKast(stift, -1, (nr, voor, achter, plank, hoog) => {
    // Glas staat rechtop en kijkt naar je toe; plat op de wand wordt het een scherf.
    const [midden, voet, top] = [(voor + achter) / 2, plank - 0.06, plank - hoog * 0.92];
    const [[x, onder], [, boven]] = [opWand(-1, midden, voet), opWand(-1, midden, top)];
    const breed = Math.min((onder - boven) * 0.62, Math.abs(opWand(-1, voor, voet)[0] - opWand(-1, achter, voet)[0]) * 0.92);
    const vorm = (omtrek: Omtrek, [u0, u1]: readonly [number, number], tot = 1) => omtrek.map(([u, v]): Vlek =>
      [x + breed * (u0 + (u1 - u0) * u - 0.5), onder - Math.min(v, tot) * (onder - boven)]);
    if (nr === 13) return tekenMicroscoop(stift, vorm);
    if (nr === 9 || nr === 18) return tekenBuisjes(stift, vorm);
    for (const [k, deel] of (nr % 3 === 0 ? [[0.02, 0.5], [0.5, 0.98]] as const : [[0.1, 0.9]] as const).entries()) {
      const [omtrek, vloeistof] = GLAZEN[(nr * 3 + k * 2) % GLAZEN.length]!;
      vul(stift, vorm(omtrek, deel), 'rgba(112, 140, 156, 0.9)');
      if (vloeistof) vul(stift, vorm(omtrek, deel, 0.34), vloeistof);
      stift.strokeStyle = 'rgba(214, 228, 236, 0.95)';
      stift.lineWidth = 2.5;
      stift.stroke();
      vul(stift, vorm([[0.3, 0.06], [0.36, 0.06], [0.42, 0.5], [0.4, 0.5]], deel), 'rgba(255, 255, 255, 0.55)');
    }
  });
}

type Vorm = (omtrek: Omtrek, deel: readonly [number, number], tot?: number) => Vlek[];

function tekenMicroscoop(stift: Stift, vorm: Vorm) {
  const heel = [0.08, 0.92] as const;
  vul(stift, vorm(VOET, heel), '#aab6bd');
  vul(stift, vorm([[0.62, 0.1], [0.8, 0.1], [0.8, 0.6], [0.55, 0.72], [0.5, 0.62], [0.64, 0.5]], heel), '#76848d');
  vul(stift, vorm([[0.2, 0.3], [0.66, 0.3], [0.66, 0.36], [0.2, 0.36]], heel), '#5d6a73');
  vul(stift, vorm([[0.32, 0.42], [0.46, 0.4], [0.62, 0.9], [0.5, 0.95]], heel), '#c5d0d6');
}

function tekenBuisjes(stift: Stift, vorm: Vorm) {
  const heel = [0.06, 0.94] as const;
  for (const u of [0.12, 0.3, 0.48, 0.66, 0.84]) {
    vul(stift, vorm([[u - 0.06, 0.12], [u + 0.06, 0.12], [u + 0.06, 0.72], [u - 0.06, 0.72]], heel), 'rgba(190, 214, 226, 0.75)');
    vul(stift, vorm([[u - 0.06, 0.12], [u + 0.06, 0.12], [u + 0.06, 0.36], [u - 0.06, 0.36]], heel), '#5f7f95');
  }
  for (const v of [0, 0.42]) vul(stift, vorm([[0, v], [1, v], [1, v + 0.1], [0, v + 0.1]], heel), '#9a6a3c');
  for (const u of [0, 0.92]) vul(stift, vorm([[u, 0], [u + 0.08, 0], [u + 0.08, 0.52], [u, 0.52]], heel), '#7f5430');
}
