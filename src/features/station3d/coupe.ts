import * as THREE from 'three';
import type { Loopgebied, Loopstand } from '@/lib/3d/lopen/loper';
import { kiesUit, maakToeval, schatZitters } from '@/lib/3d/mensen/bezetting';
import { zetOpStoelen } from '@/lib/3d/mensen/gedrag';
import { maakLeven, type Leven } from '@/lib/3d/mensen/leven';
import type { Gesprekstand } from '@/lib/3d/mensen/ondertitels';
import { bouwInterieur, gangpad } from '@/lib/3d/trein/interieur';
import type { TreinOpPad } from '@/lib/3d/trein/zetOpPad';
import type { Drukte } from '@/services/ov/types';

/** Zo ver om je heen zitten mensen; verderop zie je toch alleen rugleuningen. */
const BEZET_M = 38;

export interface Coupe {
  gebied: Loopgebied;
  begin: Loopstand;
  leven: Leven;
}

/** Laat je in een trein rondlopen: de buitenkant maakt plaats voor een interieur met ramen. */
export function maakCoupe(houder: THREE.Group, drukte: Drukte, meld: (stand: Gesprekstand) => void) {
  let nu: { coupe: Coupe; groep: THREE.Group; trein: TreinOpPad } | null = null;

  function stapUit() {
    if (!nu) return;
    nu.trein.groep.visible = true;
    nu.groep.removeFromParent();
    nu.groep.traverse((deel) => {
      if (deel instanceof THREE.Mesh) deel.geometry.dispose();
    });
    nu = null;
  }

  return {
    stapUit,
    stapIn(trein: TreinOpPad): Coupe {
      stapUit();
      const { plekOp, midden, lengte } = trein;
      const voorkant = midden - lengte / 2;
      const interieur = bouwInterieur(plekOp, voorkant, lengte);
      const { x, z, dx, dz } = plekOp(midden);
      const toeval = maakToeval(Math.round(Math.abs(x * 7 + z * 13)) + 1);
      const dichtbij = interieur.stoelen.filter((stoel) => Math.hypot(stoel.x - x, stoel.z - z) < BEZET_M);
      const mensen = zetOpStoelen(dichtbij, schatZitters(drukte, dichtbij.length), toeval);
      const gebied = { perrons: [gangpad(plekOp, voorkant, lengte)], gaten: [] };
      const leven = maakLeven({ gebied, mensen, waar: 'trein', meld, kies: (lijst) => kiesUit(lijst, toeval) });
      const groep = new THREE.Group().add(interieur.groep, leven.groep);
      houder.add(groep);
      trein.groep.visible = false;
      nu = { groep, trein, coupe: { gebied, leven, begin: { x, z, hoek: Math.atan2(-dx, dz) } } };
      return nu.coupe;
    },
  };
}
