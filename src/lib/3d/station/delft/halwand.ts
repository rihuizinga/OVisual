import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { glad, Oppervlak } from '../basis/oppervlak';
import { rechthoek } from '../basis/stelsel';
import { doos, verf, type Verf } from '../basis/vormen';
import { STAAL } from '../onderdelen/verven';
import { gewelfhoogte } from './plafond/vorm';

export const PLEISTER: Verf = { kleur: '#f2f4f5', ruw: 0.6 };
/** Mozaïek tot hier, daarboven glad wit; van foto's van de eigenaar, de hoogte is geschat. */
export const MOZAIEK_Y = 2.5;
/** Boven de winkels en deuren is de wand overal wit. */
export const WIT_Y = 3.7;
/** Zo ver de hal in loopt de bocht van de wand naar het plafond; even breed als de gladde rand daar. */
const BOCHT_M = 1.45;
/** Boven de Kiosk is het een grote schelp, op een foto van de eigenaar; de maat is geschat. */
export const SCHELP_M = 3.6;
/** Net voor de wand, zodat hij niet gelijk valt met het plafond van de noordhal erachter. */
const VOOR_M = 0.012;
const [VAK_M, STAPPEN] = [2.5, 12];

/** Dicht stuk wand langs `u` of langs `v`: metalen plint, mozaïek en wit. Je kunt er niet doorheen; `dik` is de ruimte erachter. */
export function legHalwand(plaats: Bouwplaats, a: Punt, b: Punt, van = 0) {
  plaats.vlak('accentwand').wand([a, b], van, MOZAIEK_Y);
  const wit = new Oppervlak();
  wit.wand([a, b], MOZAIEK_Y, WIT_Y);
  plaats.lak(verf(wit.bouw(), PLEISTER));
  if (van > 0) return;
  const [v0, v1, u0, u1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])];
  plaats.lak(doos([v1 - v0 + 0.04, 0.1, u1 - u0 + 0.04], [(v0 + v1) / 2, 0.025, (u0 + u1) / 2], STAAL));
  plaats.hindernis(rechthoek(v0 - 0.05, u0 - 0.05, v1 + 0.05, u1 + 0.05), 0, 9);
}

/** De gladde witte wand boven winkels en mozaïek, die in een bocht overgaat in het plafond. De hal ligt links van de lijn. */
export function legBovenwand(plaats: Bouwplaats, a: Punt, b: Punt, bocht = BOCHT_M) {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [lv, lu] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
  const vlak = new Oppervlak();
  const kolom = (weg: number) => {
    const op = (naarBinnen: number): Punt => [a[0] + lv * weg + lu * naarBinnen, a[1] + lu * weg - lv * naarBinnen];
    const top = gewelfhoogte(...op(bocht)) + 0.02;
    const punt = (naarBinnen: number, y: number) => [op(naarBinnen)[0], y, op(naarBinnen)[1]] as const;
    // Een kwart ellips: onderaan gaat hij zonder knik verder waar de wand ophoudt.
    return Array.from({ length: STAPPEN + 1 }, (_, i) => {
      const hoek = (i / STAPPEN) * (Math.PI / 2);
      return punt(VOOR_M + bocht * (1 - Math.cos(hoek)), WIT_Y - 0.02 + (top - WIT_Y + 0.02) * Math.sin(hoek));
    });
  };
  const vakken = Math.ceil(lengte / VAK_M);
  for (let i = 0; i < vakken; i++) {
    const [links, rechts] = [kolom((lengte * i) / vakken), kolom((lengte * (i + 1)) / vakken)];
    for (let k = 1; k < links.length; k++) {
      vlak.vierhoek([links[k - 1]!, rechts[k - 1]!, rechts[k]!, links[k]!], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
  plaats.lak(verf(glad(vlak.bouw()), PLEISTER));
}
