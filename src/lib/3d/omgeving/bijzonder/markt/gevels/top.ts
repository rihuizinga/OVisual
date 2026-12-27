import { GROEN_LUIK, LICHTE_STEEN, ROOM, RUITJES, SMEEDIJZER } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { schelp, tegenDeKlok } from '../vorm/sieraad';
import { STOF, type Punt2 } from '../vorm/typen';
import { blok, boog, opPlek, plaat, rechthoek } from '../vorm/vormen';
import { VERF, type Huis, type Topsoort } from './huizen';

const ACHTER = -0.35;
/** De top staat net voor de muur en de goot eronder. */
const VOOR = 0.15;

/** Rechterhelft van de omtrek, van de goot naar de top; `half` is de halve breedte. */
export function omtrekVan(soort: Topsoort, half: number, goot: number, top: number): Punt2[] {
  const hals = Math.min(half * 0.4, 0.75);
  if (soort === 'trap') {
    const treden = Math.max(3, Math.round((top - goot) / 0.62));
    return Array.from({ length: treden }, (_, i): Punt2[] => {
      const x = half + ((hals - half) * i) / (treden - 1);
      const y = goot + ((top - goot) * i) / treden;
      return [[x, y], [x, y + (top - goot) / treden]];
    }).flat();
  }
  if (soort === 'klok') {
    const bocht = Array.from({ length: 7 }, (_, i): Punt2 => {
      const h = (i / 6) * (Math.PI / 2);
      return [half - (half - hals) * Math.sin(h), goot + 0.25 + (top - goot - 0.75) * (1 - Math.cos(h))];
    });
    return [[half, goot], ...bocht, [hals, top - 0.35], [hals * 0.6, top - 0.1], [0, top]];
  }
  return [[half, goot], [half, goot + 0.2], [hals, top - 0.45], [hals, top]];
}

/** Lichte dekstenen op alles wat naar boven kijkt. */
function dekstenen(m: Metselaar, rechts: readonly Punt2[], soort: Topsoort) {
  const rand = [...rechts, ...[...rechts].reverse().map(([x, y]): Punt2 => [-x, y])];
  rand.slice(1).forEach(([bx, by], i) => {
    const [ax, ay] = rand[i]!;
    if (Math.abs(ax - bx) < 0.02) return;
    if (soort === 'trap') return blok(m, [bx - 0.07, ay, ACHTER - 0.05], [ax + 0.07, ay + 0.1, VOOR + 0.06], LICHTE_STEEN);
    const strook: Punt2[] = [[ax, ay], [ax, ay + 0.12], [bx, by + 0.12], [bx, by]];
    plaat(m, tegenDeKlok(strook), ACHTER - 0.04, VOOR + 0.05, LICHTE_STEEN, true);
  });
}

/** Zoldervenster met luiken en een steen erboven. */
function venster(m: Metselaar, x: number, y: number) {
  plaat(m, rechthoek(x, y, 0.78, 1.05), VOOR, VOOR + 0.03, RUITJES);
  for (const kant of [-1, 1]) {
    blok(m, [x + kant * 0.42 - 0.05, y, VOOR], [x + kant * 0.42 + 0.05, y + 1.05, VOOR + 0.07], ROOM);
    blok(m, [x + kant * 0.68 - 0.19, y, VOOR], [x + kant * 0.68 + 0.19, y + 1.05, VOOR + 0.05], GROEN_LUIK);
  }
  blok(m, [x - 0.52, y - 0.1, VOOR], [x + 0.52, y, VOOR + 0.12], LICHTE_STEEN);
  blok(m, [x - 0.52, y + 1.05, VOOR], [x + 0.52, y + 1.17, VOOR + 0.08], LICHTE_STEEN);
}

/** Top op één huis: een muur die boven het dak uitsteekt, in de kleur van de gevel eronder. */
export function bouwTop(m: Metselaar, [, van, tot, z, goot, gemeten, soort, verf]: Huis, fijn: boolean) {
  if (soort === 'lijst') return;
  const { muur, stuc } = VERF[verf];
  const half = (tot - van) / 2;
  // Een topgevel steekt altijd iets boven het dak erachter uit.
  const [voet, top] = [goot - 0.8, gemeten + 0.55];
  const rechts = omtrekVan(soort, half, goot, top);
  const omtrek = tegenDeKlok([[-half, voet], [half, voet], ...rechts, ...[...rechts].reverse().map(([x, y]): Punt2 => [-x, y])]);
  m.in(opPlek((van + tot) / 2, 0, z), () => {
    plaat(m, zonderDubbel(omtrek), ACHTER, VOOR, { kleur: muur, stof: stuc ? STOF.verf : STOF.baksteen }, true);
    if (!fijn) return;
    dekstenen(m, rechts, soort);
    blok(m, [-half, voet - 0.1, -0.02], [half, voet + 0.08, VOOR + 0.1], stuc ? ROOM : LICHTE_STEEN);
    const hoog = top - goot;
    if (hoog > 1.9) {
      venster(m, 0, goot + 0.1);
      // Muurankers naast het venster.
      for (const x of [-1.3, 1.3]) blok(m, [x - 0.03, goot + 0.1, VOOR], [x + 0.03, goot + 0.65, VOOR + 0.05], SMEEDIJZER);
    }
    if (soort === 'klok') m.in(opPlek(0, top - 0.55, VOOR), () => schelp(m, 0.26, 0.1, LICHTE_STEEN, 5));
    if (soort === 'tuit') plaat(m, boog(0, top - 0.02, 0.5, 0.45, false, 4), -0.2, 0, LICHTE_STEEN, true);
  });
}

const zonderDubbel = (omtrek: readonly Punt2[]) => omtrek.filter(([x, y], i) => {
  const [vx, vy] = omtrek[(i + omtrek.length - 1) % omtrek.length]!;
  return Math.hypot(x - vx, y - vy) > 1e-4;
});
