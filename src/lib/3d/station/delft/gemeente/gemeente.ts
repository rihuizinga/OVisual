import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { doos, type Verf, type Vorm } from '../../basis/vormen';
import { legNoppen } from '../../onderdelen/geleiding';
import { maakBegaanbaar, meet } from '../../verticaal/helling';
import { trapLoop } from '../../verticaal/trap';
import { traptrede } from '../../verticaal/trede';
import { maakBeeld } from './beeld';
import { legBediening } from './bediening';
import { BANK_HOOG, HINDERNISSEN, KAMERS, ZITPLEKKEN } from './indeling';
import {
  BORDES, GLAS, GLAS_HOOG, GOOT, HELLING, hellingHoogte, KOPWAND, NAAD, NOORD, NOORDWAND, OMTREK, TRAP, ZAK, ZUIDWAND, ZUIL_R, ZUILEN,
} from './plan';

const STIJL: Verf = { kleur: '#17191c', ruw: 0.45, metaal: 0.4 };
const DORPEL: Verf = { kleur: '#c9c7c0', ruw: 0.6 };

/** Houdt van een blok alleen de kanten over die je ziet: 0 en 1 zijn opzij, 2 boven, 3 onder, 4 en 5 voor en achter. */
const kanten = (vorm: Vorm, welke: readonly number[]): Vorm => {
  const index = [...vorm.index!.array];
  return vorm.setIndex(welke.flatMap((kant) => index.slice(kant * 6, kant * 6 + 6)));
};

/** Dunne hindernissen langs een lijn. */
function dicht(plaats: Bouwplaats, lijn: readonly Punt[], tot: number, half = 0.12) {
  for (let i = 1; i < lijn.length; i++) {
    const [a, b] = [lijn[i - 1]!, lijn[i]!];
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nv, nu] = [((b[1] - a[1]) / lengte) * half, (-(b[0] - a[0]) / lengte) * half];
    plaats.hindernis([[a[0] - nv, a[1] - nu], [b[0] - nv, b[1] - nu], [b[0] + nv, b[1] + nu], [a[0] + nv, a[1] + nu]], ZAK, ZAK + tot);
  }
}

/** Waar je loopt en waar niet. Dit staat er altijd, ook als de inrichting nog niet gebouwd is. */
function legVloeren(plaats: Bouwplaats) {
  const trap = { ...TRAP, yBoven: 0, yOnder: ZAK };
  const loop = trapLoop(trap, TRAP.boven[0] - TRAP.onder[0]);
  const onderTrap = maakBegaanbaar(plaats, trap, loop, { soort: 'trap', trede: (weg) => traptrede(loop, weg) });
  const { van, tot, noord, zuid } = HELLING;
  const onderHelling = rechthoek(tot + 0.4, noord, van, zuid + 0.05);
  plaats.vloer({
    id: 'gemeente', soort: 'hal', laag: 'steen', vlak: OMTREK, gaten: [onderTrap, onderHelling], hoogte: () => ZAK,
  });
  plaats.vloer({
    id: 'helling-gemeente', soort: 'gang', laag: 'steen', vlak: rechthoek(tot - 0.4, noord, van + 0.4, zuid),
    hoogte: (v) => hellingHoogte(v) + ZAK,
  });
  dicht(plaats, [[van, zuid], [tot, zuid]], BORDES + 1, 0.08);
  dicht(plaats, [[van, zuid + 0.1], [van, TRAP.boven[1] - TRAP.breed / 2]], BORDES + 1);
  dicht(plaats, [[van, TRAP.boven[1] + TRAP.breed / 2], [van, NAAD.zuid]], BORDES + 1);
  for (const wand of [NOORDWAND, KOPWAND, GLAS, ZUIDWAND]) dicht(plaats, wand, GLAS_HOOG);
  plaats.hindernis([...GLAS, ...GOOT.toReversed()], ZAK, 1);
  for (const [v, u] of ZUILEN) plaats.hindernis(rechthoek(v - ZUIL_R, u - ZUIL_R, v + ZUIL_R, u + ZUIL_R), ZAK, ZAK + 4);
}

/** De stoep loopt af naar de voet van het glas, met een stenen rand langs de straat. */
function legGoot(plaats: Bouwplaats) {
  for (let i = 1; i < GLAS.length; i++) {
    const [a, b, c, d] = [GLAS[i - 1]!, GLAS[i]!, GOOT[i]!, GOOT[i - 1]!];
    plaats.vlak('beton').vierhoek(
      [[a[0], ZAK + 0.02, a[1]], [b[0], ZAK + 0.02, b[1]], [c[0], 0.02, c[1]], [d[0], 0.02, d[1]]],
      [[0, a[1]], [0, b[1]], [2, c[1]], [2, d[1]]],
    );
  }
  for (const kant of [0, GLAS.length - 1]) {
    const [[v, u], [w]] = [GLAS[kant]!, GOOT[kant]!];
    plaats.lak(doos([v - w, 0.05 - ZAK, 0.1], [(v + w) / 2, ZAK, u], DORPEL));
  }
}

/** De glazen gevel aan de tramstraat, met zwarte stijlen, van de vloer tot onder de overstek. */
function zetGlas(plaats: Bouwplaats) {
  plaats.vlak('glas').wand(GLAS, ZAK, GLAS_HOOG + ZAK, { onder: 1 });
  GLAS.forEach(([v, u], i) => {
    const volgende = GLAS[i + 1];
    if (volgende) {
      const [dv, du] = [volgende[0] - v, volgende[1] - u];
      const [lengte, graden] = [Math.hypot(dv, du) + 0.03, (Math.atan2(dv, du) * 180) / Math.PI];
      const [mv, mu] = [v + dv / 2, u + du / 2];
      plaats.lak(
        kanten(doos([0.2, 0.1, lengte], [mv, ZAK + 0.05, mu], DORPEL, { draai: [0, graden, 0] }), [0, 1, 2]),
        kanten(doos([0.1, 0.06, lengte], [mv, ZAK + 2.6, mu], STIJL, { draai: [0, graden, 0] }), [0, 1, 3]),
        kanten(doos([0.2, 0.14, lengte], [mv, GLAS_HOOG + ZAK - 0.07, mu], STIJL, { draai: [0, graden, 0] }), [0, 1, 3]),
      );
    }
    plaats.lak(kanten(doos([0.14, GLAS_HOOG, 0.06], [v, ZAK, u], STIJL), [0, 1, 4, 5]));
  });
}

/** Noppen onder aan de trap, voor wie slecht ziet. */
function legWaarschuwing(plaats: Bouwplaats) {
  const { naar } = meet(TRAP);
  const half = TRAP.breed / 2 - 0.08;
  const begin = TRAP.boven[0] - TRAP.onder[0] + 0.3;
  legNoppen(plaats, ZAK, [naar(-half, begin), naar(half, begin), naar(half, begin + 0.6), naar(-half, begin + 0.6)]);
}

/** Meubels waar je omheen loopt, stoelen en banken waar je op kunt zitten, en het glas van de spreekkamers. */
function legIndeling(plaats: Bouwplaats) {
  for (const { vlak, hoog } of HINDERNISSEN) plaats.hindernis(vlak, ZAK, ZAK + hoog);
  for (const { id, plek, voor, leuning } of ZITPLEKKEN) {
    const [x, z] = plaats.stelsel.naarWereld(...plek);
    const hoek = plaats.stelsel.hoek(Math.atan2(voor[0], -voor[1]));
    plaats.zitplekken.push({ id, x, y: ZAK, z, hoek, ...(!leuning && { zitvlak: { hoog: BANK_HOOG } }) });
  }
  const { voor, west, midden, oost } = KAMERS;
  const glas = plaats.vlak('glas');
  glas.wand([[west, NOORD], [west, voor], [oost, voor]], ZAK, ZAK + 2.6, { onder: 1 });
  glas.wand([[midden, NOORD], [midden, voor]], ZAK, ZAK + 2.6, { onder: 1 });
}

/** De publiekshal van de gemeente. Vloeren en glas staan er meteen; de rest komt als je dichtbij bent en gaat daarna weer weg. */
export function bouwGemeente(plaats: Bouwplaats) {
  plaats.laag = 'boven';
  legVloeren(plaats);
  legWaarschuwing(plaats);
  legGoot(plaats);
  zetGlas(plaats);
  legIndeling(plaats);
  plaats.bewegers.push(maakBeeld(plaats, legBediening(plaats)));
}
