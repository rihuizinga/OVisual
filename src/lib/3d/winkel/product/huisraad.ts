import { bol, meng, vak, type Stift } from './pen';

export type Plaatje = (stift: Stift, x: number, y: number, r: number, kleur: string) => void;

const KLEUREN = ['#d8434e', '#e9b63a', '#4f9d69', '#3c7fb8', '#8a5aa8'];

const staafjes: Plaatje = (stift, x, y, r) => KLEUREN.forEach((kleur, i) => {
  const links = x + (i - 2.5) * r * 0.5;
  vak(stift, kleur, links, y - r * 0.8, r * 0.36, r * 1.9);
  vak(stift, meng(kleur, 0.6), links + r * 0.06, y - r * 1.05, r * 0.24, r * 0.26);
});

const lijntjes: Plaatje = (stift, x, y, r) => {
  for (let i = 0; i < 5; i++) vak(stift, '#9fb7b8', x - r, y - r * 0.9 + i * r * 0.42, r * (i === 4 ? 1.2 : 2), r * 0.09);
};

const sokken: Plaatje = (stift, x, y, r) => {
  for (const [dx, kleur] of [[-0.75, '#3c5a99'], [0.25, '#e9b63a']] as const) {
    vak(stift, kleur, x + dx * r, y - r * 1.1, r * 0.55, r * 1.7, r * 0.15);
    vak(stift, kleur, x + dx * r, y + r * 0.2, r * 0.95, r * 0.55, r * 0.26);
    vak(stift, '#ffffff', x + dx * r, y - r * 0.8, r * 0.55, r * 0.14);
  }
};

const vlam: Plaatje = (stift, x, y, r) => {
  bol(stift, '#f2a13a', x, y, r * 0.5, r * 0.9);
  bol(stift, '#fff0b8', x, y + r * 0.25, r * 0.24, r * 0.45);
};

export const HUISRAAD: Record<string, Plaatje> = {
  pennen: staafjes, potloden: staafjes, notitieboek: lijntjes, sokken, geurkaars: vlam,
};
