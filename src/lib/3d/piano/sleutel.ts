type Stift = CanvasRenderingContext2D;

/** Hartlijn van een vioolsleutel van 100 hoog: x, y en hoe dik de lijn daar is. Zelf getekend, want niet elk toestel heeft dit teken. */
const LIJN: readonly (readonly [x: number, y: number, dik: number])[] = [
  [24, 68, 3], [18.5, 68.5, 3], [15.5, 63, 3.2], [18, 57, 3.6], [24, 55, 4.2], [31, 58.5, 5], [34.5, 65.5, 5.4], [31.5, 73, 4.8],
  [24, 77, 4], [14.5, 75.5, 4.6], [7, 69, 5.8], [4.5, 59.5, 6.4], [8, 49.5, 6.4], [15, 41, 6], [23, 33, 5.4], [29, 24, 5],
  [31, 14.5, 4.6], [29.5, 6.5, 3.6], [26, 2.8, 2.6], [21.5, 6.5, 3], [18.5, 15, 3.6], [18.5, 26, 3.6], [21, 42, 3.4], [24.5, 62, 3.4],
  [27.5, 80, 3.4], [27.5, 90, 3.4], [23.5, 96, 3], [17, 97, 2.6], [12.5, 93.5, 2.6],
];
const [BOL, BREED] = [[14.5, 90.5, 4.6] as const, 39];
const STAPPEN = 10;

/** Vloeiend door vier punten: de kromme loopt van het tweede naar het derde. */
const vloei = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** Grote vioolsleutel in de kleur van de stift; `midden` en `boven` zijn de plek, `hoog` de hoogte. */
export function tekenSleutel(stift: Stift, midden: number, boven: number, hoog: number) {
  const maat = hoog / 100;
  const stip = (x: number, y: number, straal: number) => {
    stift.beginPath();
    stift.arc(midden + (x - BREED / 2) * maat, boven + y * maat, straal * maat, 0, Math.PI * 2);
    stift.fill();
  };
  for (let i = 0; i < LIJN.length - 1; i++) {
    const [a, b, c, d] = [LIJN[Math.max(0, i - 1)]!, LIJN[i]!, LIJN[i + 1]!, LIJN[Math.min(LIJN.length - 1, i + 2)]!];
    for (let k = 0; k < STAPPEN; k++) {
      const [x, y, dik] = [0, 1, 2].map((as) => vloei(a[as]!, b[as]!, c[as]!, d[as]!, k / STAPPEN)) as [number, number, number];
      stip(x, y, dik / 2);
    }
  }
  stip(...BOL);
}

/** Twee achtsten met een balk erboven, in het midden van een vak van `maat` hoog en breed. */
export function tekenNoot(stift: Stift, x: number, y: number, maat: number) {
  stift.save();
  stift.translate(x, y);
  stift.scale(maat, maat);
  for (const [bx, by] of [[-0.22, 0.32], [0.26, 0.24]] as const) {
    stift.beginPath();
    stift.ellipse(bx, by, 0.17, 0.125, -0.35, 0, Math.PI * 2);
    stift.fill();
    stift.fillRect(bx + 0.095, by - 0.68, 0.065, 0.66);
  }
  stift.beginPath();
  for (const [px, py] of [[-0.125, -0.38], [0.42, -0.47], [0.42, -0.3], [-0.125, -0.21]] as const) stift.lineTo(px, py);
  stift.fill();
  stift.restore();
}
