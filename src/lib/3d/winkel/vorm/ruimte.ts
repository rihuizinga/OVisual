import { isGezellig, isMuur, type Indeling } from '../indeling/typen';
import { dichteStukken } from '../indeling/stelsel';
import { affiche, hout } from './bordjes';
import { kleur, type Bouwer } from './bouwer';
import type { Werk } from './koeling';
import { stijlVan } from './stijl/stijl';
import type { Werk as Stukwerk } from '../werk';

const LAMP = kleur('#fff4e2', 1.5);
/** Onder zo'n laag plafond hangt een affiche in de weg als je erachter staat. */
const LAAG_M = 3;

/** De vloer is één vlak; het patroon en de deurmat komen uit de verf. */
export function legVloer(bouw: Bouwer, { breed, diep, soort }: Indeling) {
  bouw.zet();
  const [half, diepte] = [breed / 2, isMuur(soort) ? 0.33 : diep];
  bouw.vlak([[-half, 0.004, 0], [half, 0.004, 0], [half, 0.004, -diepte], [-half, 0.004, -diepte]], kleur('#ffffff'));
}

/** Wanden met een houten lambrisering, een donker plafond en lange lampen. */
export function bouwRuimte({ bouw, gloed, vel }: Werk, { breed, diep, hoog, lijnen, soort, zijdeur }: Indeling) {
  for (const een of [bouw, gloed]) een.zet();
  const [half, y1, stijl] = [breed / 2 - 0.02, hoog - 0.04, stijlVan(soort)];
  const [muur, onder] = [kleur(stijl.muur), kleur(stijl.muur, 0.72)];
  const nerf = stijl.band ? vel.effen : hout(vel);
  const achter = -diep + 0.03;
  if (!isMuur(soort)) {
    bouw.vlak([[-half, 0, achter], [half, 0, achter], [half, y1, achter], [-half, y1, achter]], [onder, onder, muur, muur]);
    bouw.vlak([[-half, 0, 0], [-half, 0, achter], [-half, y1, achter], [-half, y1, 0]], [onder, onder, muur, muur]);
    for (const [van, tot] of dichteStukken(-achter, zijdeur)) {
      bouw.vlak([[half, 0, -tot], [half, 0, -van], [half, y1, -van], [half, y1, -tot]], [onder, onder, muur, muur]);
    }
    // Band onder het plafond, rondom: van hout, of in de huiskleur.
    const band = [y1 - 0.34, y1] as const;
    const wit = kleur(stijl.band ?? '#ffffff');
    bouw.paneel([-half, half], band, achter + 0.02, wit, nerf);
    for (const kant of [-1, 1]) {
      const x = kant * (half - 0.02);
      const [van, tot] = kant < 0 ? [0, achter] : [achter, 0];
      bouw.vlak([[x, band[0], van], [x, band[0], tot], [x, band[1], tot], [x, band[1], van]], wit, nerf);
    }
  }
  const dak = kleur(isGezellig(soort) ? '#3b3430' : '#45494d');
  bouw.vlak([[-half, y1, achter], [half, y1, achter], [half, y1, 0], [-half, y1, 0]], dak);
  for (const op of isMuur(soort) ? [] : lijnen.op) {
    const langs = lijnen.langs === 'x';
    const lang = (langs ? breed : diep) - 0.7;
    const plek = (langs ? [0, hoog - 0.14, op] : [op, hoog - 0.14, -diep / 2]) as [number, number, number];
    const maat = (langs ? [lang, 0.05, 0.1] : [0.1, 0.05, lang]) as [number, number, number];
    bouw.doos({ op: [plek[0], plek[1] + 0.052, plek[2]], maat: [maat[0] + 0.02, 0.03, maat[2] + 0.02], kleur: kleur('#1f2225') });
    gloed.doos({ op: plek, maat, kleur: LAMP, zonder: ['boven'] });
  }
}

/** Drie affiches boven de zijwanden of aan het plafond bij de ingang. */
export function* hangAffiches({ bouw, gloed, vel }: Werk, { breed, hoog, sluis, soort }: Indeling): Stukwerk<void> {
  // Alleen waar een affiche niets bedekt: in een brede winkel met een hal.
  if (isMuur(soort) || breed <= 9 || !sluis || hoog < LAAG_M) return;
  const [b, h] = [0.56, 0.77];
  const plekken: [number, number][] = [[-sluis.half - 1.5, -1.9], [sluis.half + 1.6, -2.5]];
  for (const [i, [x, z]] of plekken.entries()) {
    yield;
    const y = Math.min(hoog - h - 0.12, 2.1);
    const beeld = affiche(vel, i);
    for (const draai of [0, Math.PI]) {
      gloed.zet(x, y, z, draai);
      gloed.vlak([[-b / 2, 0, 0.012], [b / 2, 0, 0.012], [b / 2, h, 0.012], [-b / 2, h, 0.012]], kleur('#ffffff', 0.82), beeld);
    }
    bouw.zet(x, 0, z);
    for (const dx of [-0.2, 0.2]) {
      bouw.doos({ op: [dx, y + h, 0], maat: [0.006, hoog - y - h, 0.006], kleur: kleur('#1f2225'), zonder: ['onder', 'boven'] });
    }
  }
}
