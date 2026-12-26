import type { Indeling } from '../indeling/typen';
import type { Productvel } from '../product/productvel';
import { AANBIEDINGEN, affiche, hout, planken, tegel } from './bordjes';
import { kleur, type Bouwer } from './bouwer';
import type { Werk } from './koeling';

const TEGEL_M = 0.6;
const LAMP = kleur('#fff4e2', 1.5);

export function legVloer(bouw: Bouwer, { vel }: Pick<Werk, 'vel'>, { breed, diep, soort }: Indeling) {
  bouw.zet();
  const warm = soort === 'koffie' || soort === 'bakker';
  const diepte = soort === 'snacks' ? 0.33 : diep;
  const [nx, nz] = [Math.max(1, Math.round(breed / TEGEL_M)), Math.max(1, Math.round(diepte / TEGEL_M))];
  const [bx, bz] = [breed / nx, diepte / nz];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const [x, z] = [-breed / 2 + i * bx, -j * bz];
      const wit = 0.98 + ((i * 7 + j * 13) % 5) * 0.012;
      const beeld = warm ? planken(vel, (i * 5 + j * 3) % 2) : tegel(vel, (i * 5 + j * 3) % 3);
      bouw.vlak([[x, 0.004, z], [x + bx, 0.004, z], [x + bx, 0.004, z - bz], [x, 0.004, z - bz]], [wit, wit, wit], beeld);
    }
  }
}

/** Donkere schoonloopmat in de hal; dof, dus niet bij de glanzende vloer. */
export function legMat({ bouw }: Pick<Werk, 'bouw'>, { sluis }: Indeling) {
  if (!sluis) return;
  bouw.zet();
  const [half, mat] = [sluis.half - 0.12, kleur('#3a3c3f')];
  bouw.vlak([[-half, 0.012, -0.08], [half, 0.012, -0.08], [half, 0.012, sluis.z + 0.12], [-half, 0.012, sluis.z + 0.12]], mat);
}

/** Wanden met een houten lambrisering, een donker plafond en lange lampen. */
export function bouwRuimte({ bouw, gloed, vel }: Werk, { breed, diep, hoog, lijnen, soort }: Indeling) {
  for (const een of [bouw, gloed]) een.zet();
  const [half, y1] = [breed / 2 - 0.02, hoog - 0.04];
  const [muur, onder] = [kleur('#efece5'), kleur('#cfcac0')];
  const nerf = hout(vel);
  const achter = -diep + 0.03;
  if (soort !== 'snacks') {
    bouw.vlak([[-half, 0, achter], [half, 0, achter], [half, y1, achter], [-half, y1, achter]], [onder, onder, muur, muur]);
    bouw.vlak([[-half, 0, 0], [-half, 0, achter], [-half, y1, achter], [-half, y1, 0]], [onder, onder, muur, muur]);
    bouw.vlak([[half, 0, achter], [half, 0, 0], [half, y1, 0], [half, y1, achter]], [onder, onder, muur, muur]);
    // Houten band onder het plafond, rondom.
    const band = [y1 - 0.34, y1] as const;
    const wit = kleur('#ffffff');
    bouw.paneel([-half, half], band, achter + 0.02, wit, nerf);
    for (const kant of [-1, 1]) {
      const x = kant * (half - 0.02);
      const [van, tot] = kant < 0 ? [0, achter] : [achter, 0];
      bouw.vlak([[x, band[0], van], [x, band[0], tot], [x, band[1], tot], [x, band[1], van]], wit, nerf);
    }
  }
  const dak = kleur(soort === 'koffie' ? '#3b3430' : '#45494d');
  bouw.vlak([[-half, y1, achter], [half, y1, achter], [half, y1, 0], [-half, y1, 0]], dak);
  for (const op of soort === 'snacks' ? [] : lijnen.op) {
    const langs = lijnen.langs === 'x';
    const lang = (langs ? breed : diep) - 0.7;
    const plek = (langs ? [0, hoog - 0.14, op] : [op, hoog - 0.14, -diep / 2]) as [number, number, number];
    const maat = (langs ? [lang, 0.05, 0.1] : [0.1, 0.05, lang]) as [number, number, number];
    bouw.doos({ op: [plek[0], plek[1] + 0.052, plek[2]], maat: [maat[0] + 0.02, 0.03, maat[2] + 0.02], kleur: kleur('#1f2225') });
    gloed.doos({ op: plek, maat, kleur: LAMP, zonder: ['boven'] });
  }
}

/** Drie affiches boven de zijwanden of aan het plafond bij de ingang. */
export function hangAffiches({ bouw, gloed, vel }: Werk, { breed, hoog, sluis, soort }: Indeling, producten: Productvel) {
  // Alleen waar een affiche niets bedekt: in een brede winkel met een hal.
  if (soort === 'snacks' || breed <= 9 || !sluis) return;
  const bron = producten.vel.kaart.image as CanvasImageSource;
  const [b, h] = [0.56, 0.77];
  const plekken: [number, number][] = [[-sluis.half - 1.5, -1.9], [sluis.half + 1.6, -2.5]];
  plekken.forEach(([x, z], i) => {
    const y = Math.min(hoog - h - 0.12, 2.1);
    const beeld = affiche(vel, i, bron, producten.plek.get(AANBIEDINGEN[i]!.id)!);
    for (const draai of [0, Math.PI]) {
      gloed.zet(x, y, z, draai);
      gloed.vlak([[-b / 2, 0, 0.012], [b / 2, 0, 0.012], [b / 2, h, 0.012], [-b / 2, h, 0.012]], kleur('#ffffff', 0.82), beeld);
    }
    bouw.zet(x, 0, z);
    for (const dx of [-0.2, 0.2]) {
      bouw.doos({ op: [dx, y + h, 0], maat: [0.006, hoog - y - h, 0.006], kleur: kleur('#1f2225'), zonder: ['onder', 'boven'] });
    }
  });
}
