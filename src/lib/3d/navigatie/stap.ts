import type { Plaats } from '../wereld/typen';
import { overZijkant, type Ondergrond, type Staan } from './staan';

const STRAAL_M = 0.3;
/** Korter dan een lijf breed is: zo sla je ook bij hoge snelheid niets over. */
const DEELSTAP_M = 0.2;
/** Als de grond onder je verdwijnt, bijvoorbeeld in een dichtgaande deur, mag je zo ver wegstappen. */
const RED_M = 1;
const SCHUIN = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.45, -1.45].map((hoek) => [Math.cos(hoek), Math.sin(hoek)] as const);

/** Verplaatst iemand in kleine stapjes. Langs een rand of obstakel schuif je door in plaats van stil te vallen. */
export function maakStap({ ondergrond, pas, dichteLift }: Staan) {
  /** De schacht in of uit terwijl de deur dicht is. */
  const doorDichteLift = (van: Ondergrond, naar: Ondergrond, x: number, z: number) =>
    van.deel !== naar.deel && (van.deel.vloer.soort === 'lift') !== (naar.deel.vloer.soort === 'lift') && dichteLift(x, z, naar.y);

  return (van: Plaats, dx: number, dz: number, straal = STRAAL_M): Plaats => {
    const lengte = Math.hypot(dx, dz);
    if (!(lengte > 0) || !Number.isFinite(lengte)) return van;
    let { x, y, z } = van;
    let grond = ondergrond(x, z, y);
    if (!grond) return red(van, dx / lengte, dz / lengte, straal);
    // Wie al te dicht op een rand staat, mag wel weg maar niet verder over de rand.
    const klem = !pas(x, z, grond, straal);
    const delen = Math.ceil(lengte / DEELSTAP_M);
    const [sx, sz] = [dx / delen, dz / delen];
    for (let i = 0; i < delen; i++) {
      let gelukt = false;
      for (const [cos, sin] of SCHUIN) {
        const [a, b] = [x + (sx * cos - sz * sin) * cos, z + (sx * sin + sz * cos) * cos];
        const volgende = ondergrond(a, b, y, grond.deel);
        if (!volgende || overZijkant(grond, volgende) || doorDichteLift(grond, volgende, a, b)) continue;
        if (!(pas(a, b, volgende, straal) || (klem && pas(a, b, volgende, 0.05)))) continue;
        [x, y, z, grond, gelukt] = [a, volgende.y, b, volgende, true];
        break;
      }
      if (!gelukt) break;
    }
    return { x, y, z };
  };

  function red(van: Plaats, rx: number, rz: number, straal: number): Plaats {
    for (let ver = DEELSTAP_M; ver <= RED_M; ver += DEELSTAP_M) {
      const [x, z] = [van.x + rx * ver, van.z + rz * ver];
      const grond = ondergrond(x, z, van.y);
      // Op de drempel van een dichte lift: alleen naar buiten, nooit een lege schacht in.
      if (grond?.deel.vloer.soort === 'lift' && dichteLift(van.x, van.z, van.y)) continue;
      if (grond && pas(x, z, grond, straal)) return { x, y: grond.y, z };
    }
    return van;
  }
}
