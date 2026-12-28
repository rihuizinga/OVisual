import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import { laatVastLos } from '../../omgeving/loslaten';
import type { Plaats, Stand } from '../../wereld/typen';
import { bouwBoot, werkBootvormen, type Boot } from '../model/bouwBoot';
import type { Route } from './route';
import { andereBoten, bouwSteiger } from './steiger';
import { bouwTunnel } from './tunnel';

/** Pas als je zo dichtbij bent, maken we de boten. */
const BOUW_M = 260;

interface Gebouwd {
  /** De boot waarin je meevaart. */
  boot: Boot;
  delen: { opruimen: () => void }[];
  groep: THREE.Group;
}

/** De boten, de steiger en het gewelf, in stapjes zodat het beeld doorloopt. */
function* werkVloot(ligplaats: Stand, route: Route): Werk<Gebouwd> {
  const vormen = yield* werkBootvormen();
  const [boot, steiger, tunnel] = [bouwBoot(vormen), bouwSteiger(ligplaats), bouwTunnel(route.verschuiving)];
  const buren = andereBoten(ligplaats).map((stand) => {
    const buur = bouwBoot(vormen);
    buur.zetOp(stand);
    return buur.groep;
  });
  const groep = laatVastLos(new THREE.Group().add(boot.groep, ...buren, steiger.groep, tunnel.groep));
  return { boot, delen: [vormen, steiger, tunnel], groep };
}

/** Bouwt de vloot zodra je in de buurt komt. */
export function maakVloot(ligplaats: Stand, route: Route) {
  const groep = new THREE.Group();
  let werk: ReturnType<typeof werkVloot> | null = null;
  let klaar: Gebouwd | null = null;
  return {
    groep,
    boot: () => klaar?.boot ?? null,
    /** Eén stapje bouwen, als dat nog moet. */
    bouw(ik: Plaats) {
      if (klaar || (!werk && Math.hypot(ik.x - ligplaats.x, ik.z - ligplaats.z) > BOUW_M)) return;
      werk ??= werkVloot(ligplaats, route);
      const { done, value } = werk.next();
      if (!done) return;
      klaar = value;
      groep.add(value.groep);
    },
    opruimen: () => klaar?.delen.forEach((deel) => deel.opruimen()),
  };
}
