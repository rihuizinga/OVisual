export const BREEDTE = 1080;
export const HOOGTE = 1760;
/** Hoogtes van boven naar beneden. */
export const RAAM_ONDER = 330;
export const KAST_BOVEN = 440;
export const VLOER = 1010;
export const ONDERSCHRIFT = 1552;

export const tekst = (inhoud: string, x: number, y: number, maat: number, extra = '') =>
  `<text x="${x}" y="${y}" font-size="${maat}" ${extra}>${inhoud}</text>`;
