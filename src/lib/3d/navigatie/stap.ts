import type { Plaats } from '../wereld/typen';
import { overZijkant, type Staan } from './staan';

const STRAAL_M = 0.3;
/** Korter dan een lijf breed is: zo sla je ook bij hoge snelheid niets over. */
const DEELSTAP_M = 0.2;
/** Zo smal mag wie klem zit zich maken. */
const KLEM_M = 0.05;
/** Een stap is dan langer dan je breed bent: kijk ook onderweg, anders ga je zo door een dunne wand. */
const KIJK_M = 1.6 * KLEM_M;
/** Als de grond onder je verdwijnt, bijvoorbeeld in een dichtgaande deur, mag je zo ver wegstappen. */
const RED_M = 1;
/** In een lang poortje dat dichtging, is het vanuit het midden iets verder. */
const RED_POORT_M = 1.8;
const SCHUIN = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.45, -1.45].map((hoek) => [Math.cos(hoek), Math.sin(hoek)] as const);
/** In een dicht poortje: langs het glas schuiven mag, opzij tegen de stijl duwen brengt je nergens. */
const SCHUIN_IN_DEUR = SCHUIN.slice(0, 5);

/** Verplaatst iemand in kleine stapjes. Langs een rand of obstakel schuif je door in plaats van stil te vallen. */
export function maakStap({ ondergrond, pas, gescheiden, dichteDeur, botst }: Staan) {
  return (van: Plaats, dx: number, dz: number, straal = STRAAL_M): Plaats => {
    const lengte = Math.hypot(dx, dz);
    if (!(lengte > 0) || !Number.isFinite(lengte)) return van;
    let { x, y, z } = van;
    let grond = ondergrond(x, z, y);
    if (!grond) return red(van, dx / lengte, dz / lengte, lengte, straal);
    // Wie al te dicht op een rand staat, mag wel weg maar niet verder over de rand.
    const smal = straal < DEELSTAP_M;
    const klem = !pas(x, z, grond, straal);
    // Tegen de hoek van een poortje dat net dichtging past zelfs dat niet: dan is een plek met vloer en niets in de weg genoeg.
    let hoek = klem && !pas(x, z, grond, KLEM_M);
    const delen = Math.ceil(lengte / DEELSTAP_M);
    const [sx, sz] = [dx / delen, dz / delen];
    for (let i = 0; i < delen; i++) {
      let gelukt = false;
      for (const [cos, sin] of SCHUIN) {
        const [a, b] = [x + (sx * cos - sz * sin) * cos, z + (sx * sin + sz * cos) * cos];
        const volgende = ondergrond(a, b, y, grond.deel);
        if (!volgende || overZijkant(grond, volgende) || gescheiden({ ...grond, x, z }, { ...volgende, x: a, z: b })) continue;
        const past = pas(a, b, volgende, straal);
        const krap = !past && klem && pas(a, b, volgende, KLEM_M);
        if (!past && !krap && !(hoek && !botst({ x: a, y: volgende.y, z: b }, KLEM_M))) continue;
        if ((!past || smal) && isWand({ x, y, z }, a, b)) continue;
        [x, y, z, grond, gelukt] = [a, volgende.y, b, volgende, true];
        hoek &&= !past && !krap;
        break;
      }
      if (!gelukt) break;
    }
    return { x, y, z };
  };

  /** Staat er iets duns tussen deze plek en het eind van de stap? */
  function isWand({ x, y, z }: Plaats, a: number, b: number): boolean {
    const keer = Math.ceil(Math.hypot(a - x, b - z) / KIJK_M);
    for (let i = 1; i < keer; i++) if (botst({ x: x + ((a - x) * i) / keer, y, z: z + ((b - z) * i) / keer }, KLEM_M)) return true;
    return false;
  }

  /** De grond is weg: naar buiten in deze richting. In een poortje dat dichtging schuif je ook langs het glas. */
  function red(van: Plaats, rx: number, rz: number, lengte: number, straal: number): Plaats {
    const deur = dichteDeur(van)?.deel.vloer;
    if (!deur || deur.wachtbaar) return naarBuiten(van, rx, rz, RED_M, straal, deur !== undefined) ?? van;
    for (const [cos, sin] of SCHUIN_IN_DEUR) {
      const [a, b] = [rx * cos - rz * sin, rx * sin + rz * cos];
      const buiten = naarBuiten(van, a, b, RED_POORT_M, straal, true);
      if (!buiten) continue;
      // Je loopt er gewoon uit, in je eigen tempo.
      const stap = lengte * cos;
      return stap < Math.hypot(buiten.x - van.x, buiten.z - van.z) ? { x: van.x + a * stap, y: van.y, z: van.z + b * stap } : buiten;
    }
    return van;
  }

  /** De eerste plek in deze richting waar je weer kunt staan, als er niets tussen zit. */
  function naarBuiten(van: Plaats, rx: number, rz: number, verst: number, straal: number, inDeur: boolean): Plaats | null {
    for (let ver = KIJK_M; ver <= verst; ver += KIJK_M) {
      const [x, z] = [van.x + rx * ver, van.z + rz * ver];
      if (botst({ x, y: van.y, z }, KLEM_M)) return null;
      const grond = ondergrond(x, z, van.y);
      // Op de drempel van een dichte lift: alleen naar buiten, nooit een lege schacht in.
      if (grond?.deel.vloer.soort === 'lift' && inDeur) continue;
      if (grond && pas(x, z, grond, straal)) return { x, y: grond.y, z };
    }
    return null;
  }
}
