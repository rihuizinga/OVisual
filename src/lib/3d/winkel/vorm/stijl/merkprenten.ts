import { bol, meng, strooi, vak, type Stift } from '../../product/pen';

type Prent = (stift: Stift, b: number, h: number) => void;

/** Rode zon boven rollende golven. */
export const golf: Prent = (stift, b, h) => {
  vak(stift, '#f3e9d6', 0, 0, b, h);
  bol(stift, '#d9532c', b * 0.6, h * 0.34, b * 0.24);
  for (let rij = 0; rij < 5; rij++) {
    for (let i = -1; i < 5; i++) {
      const [x, y] = [b * (i * 0.28 + (rij % 2) * 0.14 + 0.05), h * (0.68 + rij * 0.09)];
      for (let ring = 0; ring < 4; ring++) bol(stift, ring % 2 ? '#f3e9d6' : '#2c4a63', x, y, b * (0.17 - ring * 0.04));
    }
  }
};

/** Hamburger in lagen. */
export const burger: Prent = (stift, b, h) => {
  vak(stift, '#e9a63a', 0, 0, b, h);
  const laag = (kleur: string, y: number, hoog: number, breed = 0.7) =>
    vak(stift, kleur, b * (0.5 - breed / 2), h * y, b * breed, h * hoog, h * hoog * 0.45);
  vak(stift, '#c4783a', b * 0.17, h * 0.32, b * 0.66, h * 0.17, h * 0.08);
  const los = strooi('zaadjes');
  for (let i = 0; i < 16; i++) bol(stift, '#f8e8c0', b * (0.26 + los() * 0.48), h * (0.35 + los() * 0.09), b * 0.016, b * 0.01, los() * 3);
  laag('#6db33f', 0.5, 0.035, 0.74);
  laag('#d8412f', 0.535, 0.03);
  laag('#f7c33c', 0.565, 0.025, 0.72);
  laag('#5a2f18', 0.59, 0.06);
  laag('#c4783a', 0.655, 0.07, 0.66);
};

/** Twee trostomaten met blad. */
export const tomaat: Prent = (stift, b, h) => {
  vak(stift, '#f2e3c4', 0, 0, b, h);
  for (const [x, y, r] of [[0.36, 0.45, 0.2], [0.62, 0.6, 0.23]] as const) {
    bol(stift, '#a82a22', b * x, h * y, b * r);
    bol(stift, '#cf3f31', b * (x - 0.02), h * (y - 0.012), b * r * 0.9);
    bol(stift, meng('#cf3f31', 0.5), b * (x - 0.08), h * (y - 0.05), b * r * 0.18, b * r * 0.1, -0.6);
    for (let i = 0; i < 5; i++) {
      const hoek = (i / 5) * Math.PI * 2;
      const [bx, by] = [b * (x + Math.cos(hoek) * 0.06), h * y - b * (r * 0.75 - Math.sin(hoek) * 0.025)];
      bol(stift, '#4f7a41', bx, by, b * 0.055, b * 0.016, hoek);
    }
  }
};
