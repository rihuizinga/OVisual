import * as THREE from 'three';
import { isZuinig } from '../../licht/zuinig';
import { werkEven, type Werk } from '../werk';
import type { Vel } from './vel';

/** Hoe scherp een vel is, tot hoeveel meter: verder weg zie je op een telefoon geen verschil meer. */
export interface Trede {
  schaal: number;
  tot: number;
}
const WINKEL: readonly Trede[] = [{ schaal: 1, tot: 7 }, { schaal: 0.5, tot: 16 }, { schaal: 0.25, tot: Infinity }];
/** Op een telefoon is het scherm te klein om meer te zien; vol scherp kost daar vijftig megabyte per vel. */
const WINKEL_TELEFOON: readonly Trede[] = [{ schaal: 0.7, tot: 5 }, { schaal: 0.4, tot: 12 }, { schaal: 0.2, tot: Infinity }];
const winkeltreden = () => (isZuinig() ? WINKEL_TELEFOON : WINKEL);
/** Pas zoveel verder weg wordt het minder scherp, anders wisselt het steeds als je heen en weer loopt. */
const SPELING_M = 2;
/** Zo lang tekenen we hoogstens per beeld. */
const TEKEN_MS = 2;
/** Sta je opeens zo ver weg, dan is dit misschien het laatste beeld dat de winkel nog meedoet: dan maken we het meteen af. */
const AF_M = 24;

/** Kiest de trede bij deze afstand; `nu` is de trede die er al is. */
export function kiesTrede(meter: number, nu: number, treden = WINKEL): number {
  const nieuw = treden.findIndex(({ tot }) => meter < tot);
  return nieuw > nu && meter < treden[nu]!.tot + SPELING_M ? nu : nieuw;
}

/** Houdt een vel zo scherp als nodig is; zo past een heel station vol winkels in het geheugen van een telefoon. */
export function maakScherpte(vel: Vel, treden = winkeltreden()) {
  let [trede, werk]: [number, Werk<void> | null] = [treden.length - 1, null];
  return {
    /** De eerste keer, bij het bouwen. */
    begin: () => vel.teken(treden[trede]!.schaal),
    volg(meter: number) {
      const nieuw = kiesTrede(meter, trede, treden);
      if (nieuw !== trede) [trede, werk] = [nieuw, vel.teken(treden[nieuw]!.schaal)];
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
