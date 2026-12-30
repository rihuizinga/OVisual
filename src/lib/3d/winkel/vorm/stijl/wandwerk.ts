import { bol, meng, vak, verloop } from '../../product/pen';
import type { Beeld, Tekening, Vel } from '../vel';
import type { Stijl } from './stijl';

/** Per vorm: zoveel tegels naast en boven elkaar, en of elke rij een halve tegel verspringt. */
const VERBAND = { liggend: [3, 8, true], staand: [8, 3, true], vierkant: [5, 5, false] } as const;

const tegelwerk = ([naast, hoog, half]: readonly [number, number, boolean], tint: string): Tekening => (stift, b, h) => {
  vak(stift, meng(tint, -0.45), 0, 0, b, h);
  const [tb, th] = [b / naast, h / hoog];
  for (let rij = 0; rij < hoog; rij++) {
    for (let i = -1; i <= naast; i++) {
      const [x, y] = [(i + (half ? (rij % 2) / 2 : 0)) * tb, rij * th];
      const licht = (((i + 1 + rij * 3) * 7) % 5) * 0.035 - 0.1;
      const glans = verloop(stift, [0, y, 0, y + th], meng(tint, 0.16 + licht), meng(tint, licht - 0.04));
      vak(stift, glans, x + 1.2, y + 1.2, tb - 2.4, th - 2.4, 1.5);
    }
  }
};

/** Glanzende wandtegeltjes. */
export const wandtegels = (vel: Vel, { vorm, kleur }: Stijl['tegels']): Beeld =>
  vel.beeld('wandtegels', 192, 192, tegelwerk(VERBAND[vorm], kleur));

/** Dunne houten latten met schaduw ertussen. */
const latten = (tint: string): Tekening => (stift, b, h) => {
  vak(stift, '#1c1a18', 0, 0, b, h);
  const stap = b / 40;
  for (let i = 0; i < 40; i++) {
    const kleur = meng(tint, ((i * 7) % 5) * 0.05 - 0.12);
    vak(stift, verloop(stift, [i * stap, 0, (i + 0.7) * stap, 0], meng(kleur, 0.15), meng(kleur, -0.25)), i * stap, 0, stap * 0.7, h);
  }
};

/** Halfronde tegeltjes die over elkaar vallen, als vissenschubben. */
const schubben = (tint: string): Tekening => (stift, b, h) => {
  vak(stift, meng(tint, -0.5), 0, 0, b, h);
  const [r, rijen] = [b / 36, Math.ceil((h / b) * 36)];
  for (let rij = rijen; rij >= -1; rij--) {
    for (let i = 0; i <= 18; i++) {
      const [x, y] = [(i * 2 + (rij % 2 ? 1 : 0)) * r, rij * r];
      const licht = (((i * 5 + rij * 3) % 7) + 7) % 7;
      bol(stift, meng(tint, -0.5), x, y, r);
      bol(stift, meng(tint, licht * 0.05 - 0.1), x, y - r * 0.05, r * 0.92);
    }
  }
};

const HOEKEN = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
const LAPPEN = ['#b5714c', '#5c7f86', '#cfb272', '#7d5251', '#e4dccb', '#667a98', '#87936c'];

/** Bonte vierkante tegels met een patroon, elke tegel anders. */
const lappen = (tint: string): Tekening => (stift, b, h) => {
  const [naast, hoog] = [23, 6];
  const [tb, th] = [b / naast, h / hoog];
  vak(stift, meng(tint, -0.3), 0, 0, b, h);
  for (let i = 0; i < naast * hoog; i++) {
    const [kolom, rij] = [i % naast, Math.floor(i / naast)];
    const kies = kolom * 5 + rij * 11 + ((kolom * rij) % 3);
    const [vlak, patroon] = [LAPPEN[kies % LAPPEN.length]!, LAPPEN[(kies + 3) % LAPPEN.length]!];
    const [x, y] = [(kolom + 0.5) * tb, (rij + 0.5) * th];
    vak(stift, vlak, x - tb / 2 + 1, y - th / 2 + 1, tb - 2, th - 2);
    for (const [dx, dy] of kies % 3 === 0 ? HOEKEN : []) bol(stift, patroon, x + dx * tb * 0.3, y + dy * th * 0.3, tb * 0.16);
    if (kies % 3 !== 2) bol(stift, patroon, x, y, tb * 0.3);
    bol(stift, kies % 3 === 2 ? patroon : vlak, x, y, tb * 0.14);
  }
};

/** Voorkant van de toonbank in de stijl van de zaak, of niets als die gewoon van hout is. */
export function toonbankvoor(vel: Vel, { toonbank }: Stijl): Beeld | null {
  if (!toonbank) return null;
  const { vorm, kleur } = toonbank;
  const teken = { latten, schubben, lappen, tegels: (tint: string) => tegelwerk([13, 8, true], tint) }[vorm](kleur);
  return vel.beeld('toonbankvoor', 768, 200, teken);
}
