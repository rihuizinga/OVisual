import { bol, meng, strooi, vak, type Doek } from './pen';

/** Punt van een ronde kaas: links en rechts de korst, daartussen het zuivel met een paar gaatjes. */
function kaas({ stift, b, h, product: { id, tint: [zuivel, korst] } }: Doek) {
  const los = strooi(id);
  vak(stift, zuivel, 0, 0, b, h);
  vak(stift, meng(zuivel, 0.3), 0, 0, b, h * 0.12);
  for (let i = 0; i < 9; i++) bol(stift, meng(zuivel, -0.16), b * (0.15 + los() * 0.7), h * (0.2 + los() * 0.6), 0.2 + los() * 0.28, 0.18);
  vak(stift, korst, 0, 0, b * 0.05, h);
  vak(stift, korst, 0, h * 0.92, b, h * 0.08);
}

/** Warme wafel die uit een papieren zakje steekt. */
function wafel({ stift, b, h, product: { tint: [papier, deeg] } }: Doek) {
  const [x, y, r] = [b / 2, h * 0.46, b * 0.44];
  vak(stift, papier, 0, 0, b, h);
  bol(stift, meng(deeg, -0.35), x, y, r);
  bol(stift, deeg, x, y, r * 0.95);
  stift.save();
  stift.beginPath();
  stift.arc(x, y, r * 0.92, 0, Math.PI * 2);
  stift.clip();
  for (let i = -5; i <= 5; i++) {
    vak(stift, meng(deeg, -0.25), x + i * r * 0.19 - 0.05, y - r, 0.1, r * 2);
    vak(stift, meng(deeg, -0.25), x - r, y + i * r * 0.19 - 0.05, r * 2, 0.1);
  }
  stift.restore();
  vak(stift, papier, 0, h * 0.62, b, h * 0.38);
  vak(stift, meng(papier, -0.12), 0, h * 0.62, b, h * 0.015);
}

export const MARKTWAAR: Record<string, (doek: Doek) => void> = { 'jonge-kaas': kaas, 'oude-kaas': kaas, stroopwafel: wafel };
