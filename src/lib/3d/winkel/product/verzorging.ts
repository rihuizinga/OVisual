import { bol, meng, vak, type Stift } from './pen';

type Plaatje = (stift: Stift, x: number, y: number, r: number, kleur: string) => void;

const zon: Plaatje = (stift, x, y, r) => {
  for (let i = 0; i < 8; i++) {
    const hoek = (i / 8) * Math.PI * 2;
    bol(stift, '#f28c1b', x + Math.cos(hoek) * r * 0.95, y + Math.sin(hoek) * r * 0.95, r * 0.28, r * 0.09, hoek);
  }
  bol(stift, '#f6b21b', x, y, r * 0.58);
};

const bellen: Plaatje = (stift, x, y, r, kleur) => {
  for (const [dx, dy, deel] of [[-0.4, 0.3, 0.6], [0.5, 0.05, 0.45], [-0.1, -0.65, 0.35], [0.65, -0.7, 0.2]] as const) {
    bol(stift, kleur, x + dx * r, y + dy * r, deel * r);
    bol(stift, meng(kleur, 0.6), x + (dx - deel * 0.3) * r, y + (dy - deel * 0.3) * r, deel * r * 0.35);
  }
};

const kies: Plaatje = (stift, x, y, r) => {
  bol(stift, '#ffffff', x, y - r * 0.25, r * 0.8, r * 0.65);
  for (const kant of [-1, 1]) bol(stift, '#ffffff', x + kant * r * 0.42, y + r * 0.4, r * 0.3, r * 0.65, -kant * 0.15);
  bol(stift, '#cfe8f2', x - r * 0.35, y - r * 0.45, r * 0.2, r * 0.12, -0.5);
};

const pleister: Plaatje = (stift, x, y, r) => {
  stift.save();
  stift.translate(x, y);
  stift.rotate(-0.5);
  vak(stift, '#d99a6c', -r * 1.2, -r * 0.42, r * 2.4, r * 0.84, r * 0.4);
  vak(stift, '#f3d3b5', -r * 0.42, -r * 0.42, r * 0.84, r * 0.84);
  stift.restore();
};

const pillen: Plaatje = (stift, x, y, r, kleur) => {
  for (const [dx, dy] of [[-0.6, -0.35], [0.45, -0.45], [-0.15, 0.45], [0.85, 0.4]] as const) {
    bol(stift, meng(kleur, -0.25), x + dx * r, y + dy * r + r * 0.07, r * 0.4);
    bol(stift, kleur, x + dx * r, y + dy * r, r * 0.4);
    vak(stift, meng(kleur, -0.2), x + (dx - 0.3) * r, y + (dy - 0.03) * r, r * 0.6, r * 0.07);
  }
};

const bloem: Plaatje = (stift, x, y, r, kleur) => {
  for (let i = 0; i < 5; i++) {
    const hoek = (i / 5) * Math.PI * 2 - Math.PI / 2;
    bol(stift, kleur, x + Math.cos(hoek) * r * 0.55, y + Math.sin(hoek) * r * 0.55, r * 0.5, r * 0.34, hoek);
  }
  bol(stift, '#f7d774', x, y, r * 0.3);
};

const ringen: Plaatje = (stift, x, y, r) => {
  stift.lineWidth = r * 0.24;
  ['#c2446d', '#3f7fb5', '#f0b429'].forEach((kleur, i) => {
    stift.strokeStyle = kleur;
    stift.beginPath();
    stift.arc(x + (i - 1) * r * 0.65, y + (i % 2 ? 0.3 : -0.25) * r, r * 0.5, 0, Math.PI * 2);
    stift.stroke();
  });
};

const PLAATJES: Record<string, Plaatje> = {
  shampoo: bellen, douchegel: bellen, handgel: bellen, zonnebrand: zon, tandpasta: kies, tandenborstel: kies, pleisters: pleister,
  pijnstillers: pillen, vitamines: pillen, handcreme: bloem, gezichtscreme: bloem, maandverband: bloem, haarelastiek: ringen,
};

/** Het plaatje op iets van de drogist; geeft terug of er een is. */
export function tekenVerzorging(stift: Stift, id: string, [x, y, r]: readonly [number, number, number], kleur: string): boolean {
  const plaatje = PLAATJES[id];
  plaatje?.(stift, x, y, r, kleur);
  return plaatje !== undefined;
}
