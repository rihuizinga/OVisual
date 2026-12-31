import { gebouw, type Bouw, type Grens } from './bouw';
import { gevel } from './gevel';
import { hal } from './hal';
import { lokalen } from './lokalen';
import { medewerkers } from './medewerkers';
import { werkplaats } from './werkplaats';

export function terrein(techniek: boolean, teken?: Bouw) {
  const grenzen: Grens[] = [];
  const bouw: Bouw = {
    tekst(...args) { teken?.tekst(...args); },
    blok(x, y, z, w, h, d, kleur, vast = false, ry = 0, rz = 0) {
      teken?.blok(x, y, z, w, h, d, kleur, vast, ry, rz);
      if (vast && y - h / 2 < 1.8 && y + h / 2 > .08)
        grenzen.push({ x, z, bx: w / 2, bz: d / 2, c: Math.cos(ry), s: Math.sin(ry) });
    },
  };
  for (const deel of techniek ? [werkplaats] : [gebouw, gevel, hal, lokalen, medewerkers]) deel(bouw);
  return grenzen;
}
