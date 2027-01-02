import type { Bouw, Grens, Omtrek } from './bouw';
import { krakeelpolder } from './krakeelpolder';
import { westplantsoen } from './westplantsoen';
import { OMTREK } from './route';

/** Zo dik is de rand van de wereld; daar loop je niet doorheen. */
const RAND = 2;

function randVan({ x1, z1, x2, z2 }: Omtrek): Grens[] {
  const [x, z, bx, bz] = [(x1 + x2) / 2, (z1 + z2) / 2, (x2 - x1) / 2, (z2 - z1) / 2];
  return [
    { x: x1, z, bx: RAND, bz: bz + RAND, c: 1, s: 0 }, { x: x2, z, bx: RAND, bz: bz + RAND, c: 1, s: 0 },
    { x, z: z1, bx: bx + RAND, bz: RAND, c: 1, s: 0 }, { x, z: z2, bx: bx + RAND, bz: RAND, c: 1, s: 0 },
  ];
}

export function terrein(techniek: boolean, teken?: Bouw) {
  const grenzen = randVan(OMTREK[techniek ? 'K' : 'W']);
  const bouw: Bouw = {
    tekst: (...args) => teken?.tekst(...args),
    vorm: (...args) => teken?.vorm(...args),
    fiets: (...args) => teken?.fiets(...args),
    ruimte: (...args) => teken?.ruimte(...args),
    boom(x, z, jong) {
      teken?.boom(x, z, jong);
      grenzen.push({ x, z, bx: 0.22, bz: 0.22, c: 1, s: 0 });
    },
    blok(x, y, z, w, h, d, kleur, vast = false, ry = 0, rz = 0) {
      teken?.blok(x, y, z, w, h, d, kleur, vast, ry, rz);
      if (vast && y - h / 2 < 1.8 && y + h / 2 > .08)
        grenzen.push({ x, z, bx: w / 2, bz: d / 2, c: Math.cos(ry), s: Math.sin(ry) });
    },
  };
  (techniek ? krakeelpolder : westplantsoen)(bouw);
  return grenzen;
}
