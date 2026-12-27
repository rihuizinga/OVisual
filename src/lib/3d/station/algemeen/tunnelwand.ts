import type { Punt } from '../../spoor/spoorpad';
import type { Vloer } from '../../wereld/typen';
import { snijOpHoogte } from './helling/helling';
import type { Vlakvraag } from './vlakvraag';

export const TUNNEL_M = 2.75;
const STAP_M = 0.25;
/** De wand houdt iets onder de treden op, zodat hij er nergens doorheen komt. */
const ONDER_M = 0.15;
/** Zoveel ruimte hoort er boven een tree te zijn. */
const HOOFD_M = 2.2;
/** Het plafond ligt in blokjes van 40 cm; zo blijft er langs de wand geen strookje hangen. */
const RUIM_M = 0.21;

export interface Wandstuk { lijn: [Punt, Punt]; tot: number }

/**
 * Verdeelt een tunnelwand in stukken. Loopt er een trap dwars door de wand, dan blijft alleen staan wat onder de treden zit;
 * anders steekt de wand midden door de trap. `y` is de vloer van de tunnel.
 */
export function wandstukken([a, b]: readonly [Punt, Punt], y: number, vraag: Vlakvraag): Wandstuk[] {
  const op = (deel: number): Punt => [a[0] + (b[0] - a[0]) * deel, a[1] + (b[1] - a[1]) * deel];
  const delen = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STAP_M));
  const boven = y + TUNNEL_M;
  const stukken: Wandstuk[] = [];
  for (let i = 0; i < delen; i++) {
    const lijn: [Punt, Punt] = [op(i / delen), op((i + 1) / delen)];
    const treden = [...lijn, op((i + 0.5) / delen)].flatMap((punt) => vraag.op(punt)
      .filter(({ soort }) => soort === 'trap').map((trap) => trap.hoogte(...punt)))
      .filter((hoogte) => hoogte > y - ONDER_M && hoogte < boven + ONDER_M);
    const tot = Math.min(boven, ...treden.map((hoogte) => hoogte - ONDER_M));
    const vorig = stukken.at(-1);
    if (vorig && vorig.tot === tot) vorig.lijn[1] = lijn[1];
    else stukken.push({ lijn, tot });
  }
  return stukken.filter(({ tot }) => tot > y + 0.05);
}

/** Een trap die aan beide zijden iets breder is. */
function verbreed({ vlak, hoogte }: Vloer): Pick<Vloer, 'vlak' | 'hoogte'> {
  const [p, q] = vlak as [Punt, Punt];
  // Een geschatte trap begint met zijn breedte, een trap van de kaart met zijn lengte. Over de breedte blijft de hoogte gelijk.
  const dwarsEerst = Math.abs(hoogte(...p) - hoogte(...q)) < 0.1;
  const [a, b, c, d] = (dwarsEerst ? [...vlak.slice(1), p] : vlak) as [Punt, Punt, Punt, Punt];
  const breed = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1;
  const [dx, dz] = [((d[0] - a[0]) / breed) * RUIM_M, ((d[1] - a[1]) / breed) * RUIM_M];
  return { hoogte, vlak: [[a[0] - dx, a[1] - dz], [b[0] - dx, b[1] - dz], [c[0] + dx, c[1] + dz], [d[0] + dx, d[1] + dz]] };
}

/** Openingen in het plafond van een tunnel, daar waar je op een trap anders je hoofd stoot. */
export function plafondgaten({ vlak, hoogte }: Vloer, vraag: Vlakvraag): Punt[][] {
  const plafond = hoogte(...vlak[0]!) + TUNNEL_M;
  const trappen = new Set(vlak.flatMap((punt) => vraag.rond(punt)).filter(({ soort }) => soort === 'trap'));
  return [...trappen].map((trap) => snijOpHoogte(verbreed(trap), plafond - HOOFD_M, plafond + ONDER_M)).filter((gat) => gat.length > 2);
}
