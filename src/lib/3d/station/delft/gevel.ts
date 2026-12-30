import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { STIJLAFSTAND_M } from '../basis/gevelspiegel';
import { opLijn } from '../basis/lijnwerk';
import { Oppervlak } from '../basis/oppervlak';
import { doos } from '../basis/vormen';
import type { Deurwerk } from '../bewegend/deuren';
import { DONKERSTAAL, STAAL } from '../onderdelen/verven';
import { bouwDak } from './buiten/dak';
import { maakPuistof } from './buiten/gevelstof';
import { bouwKantoorglas } from './buiten/glas';
import { hangLetters } from './buiten/letters';
import { legStoep, zetIngang } from './ingang/deur';
import { DEUR_HOOG, DEUREN, SCHUIN, stoepdeuren, type Deur } from './ingang/deuren';
import { openingHalf } from './ingang/draaideur/maten';
import { GEVELGAT, GLAS_HOOG, openKantoor, ZAK } from './gemeente/plan';
import { GLASGANG, KANTOORDELEN, NOORDHAL, WAND_HOOG } from './noordhal/plan';
import { GEVEL_Y, HAL } from './plan';

/** Hoogste punt van het dak. */
const DAK_Y = 21;

/** Gesloten gevel met openingen voor de deuren; erboven loopt hij door. */
function gevelMetDeuren(wand: (lijn: readonly Punt[], onder?: number) => void, [a, b]: readonly [Punt, Punt], deuren: readonly Deur[]) {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [rv, ru] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
  const op = (weg: number): Punt => [a[0] + rv * weg, a[1] + ru * weg];
  let vanaf = 0;
  const openingen = deuren.map((deur) => [(deur.v - a[0]) * rv + (deur.u - a[1]) * ru, openingHalf(deur)] as const);
  for (const [midden, half] of openingen.toSorted(([x], [y]) => x - y)) {
    wand([op(vanaf), op(midden - half)]);
    wand([op(midden - half), op(midden + half)], DEUR_HOOG);
    vanaf = midden + half;
  }
  wand([op(vanaf), b]);
}

/** Kantoor boven de hal, en de gevel eronder om de rest van het gebouw; de hal heeft een eigen glaswand. */
function kantoor(plaats: Bouwplaats) {
  const glas = new Oppervlak();
  const wand = (lijn: readonly Punt[], onder = 0) => glas.wand(lijn, onder, GEVEL_Y, { onder: 0.9 });
  // Langs het eiland en bij de noordhal kijk je op de begane grond door het glas naar binnen.
  wand(GLASGANG, WAND_HOOG);
  gevelMetDeuren(wand, SCHUIN, DEUREN.filter(({ id }) => id.startsWith('zij')));
  const { west, oost, noord } = NOORDHAL;
  wand([SCHUIN[1], [oost, noord]]);
  wand([[oost, noord], [west, noord]], WAND_HOOG);
  wand([[west, noord], [-19.7, noord]]);
  // Aan de tramstraat is de begane grond glas: daarachter ligt de hal van de gemeente.
  const [gatNoord, gatZuid] = GEVELGAT;
  wand([[-19.7, -91.2], [-35.6, -84.7], gatNoord]);
  wand([gatNoord, [-53.2, -9.9], gatZuid], GLAS_HOOG + ZAK);
  wand([gatZuid, [-49.4, 6.7], [-45, 25.5], [-27, 18]]);
  const muur = new THREE.Mesh(glas.bouw(), maakPuistof());
  muur.castShadow = muur.receiveShadow = true;
  plaats.los(muur);
  bouwKantoorglas(plaats);
  bouwDak(plaats);
}

/** Glaswand van de hal met staanders, regels en openingen voor de deuren, tot aan de hoogte `top`. */
function glasgevel(plaats: Bouwplaats, a: Punt, b: Punt, deuren: readonly Deur[], top = GEVEL_Y) {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const op = (weg: number): Punt => [a[0] + ((b[0] - a[0]) * weg) / lengte, a[1] + ((b[1] - a[1]) * weg) / lengte];
  const graden = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  const openingen = deuren
    .map((deur) => [((deur.v - a[0]) * (b[0] - a[0]) + (deur.u - a[1]) * (b[1] - a[1])) / lengte, openingHalf(deur)] as const)
    .sort(([x], [y]) => x - y)
    .map(([midden, half]) => [midden - half, midden + half] as const);
  const glas = plaats.vlak('glas');
  glas.wand([a, b], DEUR_HOOG, top, { onder: 1 });
  let vanaf = 0;
  for (const [van, tot] of [...openingen, [lengte, lengte] as const]) {
    if (van - vanaf > 0.05) {
      glas.wand([op(vanaf), op(van)], 0, DEUR_HOOG, { onder: 1 });
      const [p, q] = [op(vanaf), op(van)];
      const [nv, nu] = [((b[1] - a[1]) / lengte) * 0.1, (-(b[0] - a[0]) / lengte) * 0.1];
      plaats.hindernis(
        [
          [p[0] - nv, p[1] - nu],
          [q[0] - nv, q[1] - nu],
          [q[0] + nv, q[1] + nu],
          [p[0] + nv, p[1] + nu],
        ],
        0,
        top,
        true,
      );
    }
    vanaf = tot;
  }
  for (const { v, u, weg } of opLijn([a, b], lengte / Math.round(lengte / STIJLAFSTAND_M))) {
    const inDeur = openingen.some(([van, tot]) => weg > van - 0.1 && weg < tot + 0.1);
    const onder = inDeur ? DEUR_HOOG : 0;
    plaats.lak(doos([0.16, top - onder, 0.06], [v, (top + onder) / 2, u], DONKERSTAAL, { draai: [0, graden, 0] }));
  }
  const [v, u] = op(lengte / 2);
  plaats.lak(doos([0.12, 0.08, lengte], [v, DEUR_HOOG, u], DONKERSTAAL, { draai: [0, graden, 0] }));
  plaats.lak(
    doos([0.4, 0.2, lengte + 0.3], [v, top - 0.08, u], { kleur: '#cfd6d8', ruw: 0.4, metaal: 0.4 }, { draai: [0, graden, 0] }),
  );
}

export function bouwGevel(plaats: Bouwplaats, deurwerk: Deurwerk) {
  plaats.laag = 'boven';
  kantoor(plaats);
  const zuid = DEUREN.filter(({ uit }) => uit === 180);
  const oost = DEUREN.filter(({ uit }) => uit === 90);
  glasgevel(plaats, HAL[0]!, HAL[1]!, []);
  glasgevel(plaats, HAL[1]!, HAL[2]!, zuid);
  glasgevel(plaats, HAL[2]!, HAL[3]!, oost);
  glasgevel(plaats, HAL[3]!, HAL[4]!, []);
  glasgevel(plaats, ...GLASGANG, [], WAND_HOOG);
  hangLetters(plaats);
  for (const deur of DEUREN) zetIngang(plaats, deur, deurwerk);
  for (const deuren of stoepdeuren()) legStoep(plaats, deuren);
  plaats.lak(doos([0.12, 0.12, 0.12], [HAL[3]![0], 0, HAL[3]![1]], STAAL));
  // De rest van het gebouw is kantoor: daar kun je niet in, behalve in de noordhal.
  for (const deel of openKantoor(KANTOORDELEN)) plaats.hindernis(deel, 0, DAK_Y);
}
