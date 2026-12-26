import * as THREE from 'three';
import { werkEven, type Werk } from '../werk';
import type { Vel } from './vel';

/** Hoe scherp een vel is, en van welke afstand: verder weg zie je op een telefoon geen verschil meer. */
const TREDEN = [{ schaal: 1, tot: 7 }, { schaal: 0.5, tot: 16 }, { schaal: 0.25, tot: Infinity }] as const;
/** Pas zoveel verder weg wordt het minder scherp, anders wisselt het steeds als je heen en weer loopt. */
const SPELING_M = 2;
/** Zo lang tekenen we hoogstens per beeld. */
const TEKEN_MS = 2;
/** Sta je opeens zo ver weg, dan is dit misschien het laatste beeld dat de winkel nog meedoet: dan maken we het meteen af. */
const AF_M = 24;

/** Kiest de trede bij deze afstand; `nu` is de trede die er al is. */
export function kiesTrede(meter: number, nu: number): number {
  const nieuw = TREDEN.findIndex(({ tot }) => meter < tot);
  return nieuw > nu && meter < TREDEN[nu]!.tot + SPELING_M ? nu : nieuw;
}

/** Houdt een vel zo scherp als nodig is; zo past een heel station vol winkels in het geheugen van een telefoon. */
export function maakScherpte(vel: Vel) {
  let [trede, werk]: [number, Werk<void> | null] = [TREDEN.length - 1, null];
  return {
    /** De eerste keer, bij het bouwen. */
    begin: () => vel.teken(TREDEN[trede]!.schaal),
    volg(meter: number) {
      const nieuw = kiesTrede(meter, trede);
      if (nieuw !== trede) [trede, werk] = [nieuw, vel.teken(TREDEN[nieuw]!.schaal)];
      if (werk && werkEven(werk, meter > AF_M ? Infinity : TEKEN_MS)) werk = null;
    },
  };
}

/** Haalt plaatjes van de grafische kaart. Komt het weer in beeld, dan zet three.js ze er vanzelf terug. */
export function laatLos(deel: THREE.Object3D, behalve?: THREE.Texture) {
  deel.traverse((kind) => {
    if (!(kind instanceof THREE.Mesh || kind instanceof THREE.Points)) return;
    const { map } = kind.material as THREE.MeshBasicMaterial;
    if (map && map !== behalve) map.dispose();
  });
}
