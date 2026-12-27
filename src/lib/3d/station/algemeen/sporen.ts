import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { stroken } from '../../spoor/vlakken';
import { SPOOR_Y } from '../../spoor/wereld';
import { opLijn } from '../basis/lijnwerk';
import type { Stationsmaterialen } from '../basis/materialen';
import { doos, verf, voegSamen, type Verf } from '../basis/vormen';
import { maakVloerstof } from '../basis/vloerstof';

const GRIND = SPOOR_Y - 0.17;
const RAILS = [{ van: -0.79, tot: -0.72 }, { van: 0.72, tot: 0.79 }];
const VOETEN = [{ van: -0.83, tot: -0.68 }, { van: 0.68, tot: 0.83 }];
const BLANK: Verf = { kleur: '#c4c5c6', ruw: 0.24, metaal: 0.9 };
const ROEST: Verf = { kleur: '#5a4030', ruw: 0.85, metaal: 0.1 };
const LIGGER: Verf = { kleur: '#8b867c', ruw: 0.95 };
const TUSSEN_LIGGERS_M = 0.6;
/** Verderop zie je de dwarsliggers toch niet; een groot station heeft er tienduizenden. */
const LIGGERS_TOT_M = 80;
/** Zo veel passen er tegelijk; naast zestien sporen zijn het er ruim vierduizend. */
const MEEST_LIGGERS = 6000;
/** Pas na zoveel meter lopen kiezen we opnieuw. */
const OPNIEUW_M = 8;
/** Zo ver van het midden van het station liggen er dwarsliggers. */
const STATION_M = 450;

/** Alleen de bovenkant en de lange zijden; de rest ligt in het grind. */
function dwarsligger() {
  const vorm = doos([2.5, 0.1, 0.25], [0, 0, 0], LIGGER);
  const index = [...vorm.index!.array];
  vorm.setIndex([...index.slice(12, 18), ...index.slice(24, 36)]);
  return vorm;
}

/** Dwarsliggers rond de kijker. `ververs` legt ze opnieuw neer als je een stuk verder bent. */
export function maakLiggers(lijnen: Punt[][], lak: THREE.Material, y: number) {
  const plekken = lijnen.flatMap((lijn) => opLijn(lijn, TUSSEN_LIGGERS_M)).filter(({ v, u }) => Math.hypot(v, u) < STATION_M);
  const liggers = new THREE.InstancedMesh(dwarsligger(), lak, Math.min(MEEST_LIGGERS, plekken.length));
  liggers.count = 0;
  const matrix = new THREE.Matrix4();
  let vorige: { x: number; z: number } | null = null;
  return {
    liggers,
    ververs({ x, z }: { x: number; z: number }) {
      if (vorige && Math.hypot(x - vorige.x, z - vorige.z) < OPNIEUW_M) return;
      vorige = { x, z };
      let aantal = 0;
      for (const { v, u, hoek } of plekken) {
        if (Math.hypot(v - x, u - z) > LIGGERS_TOT_M || aantal >= MEEST_LIGGERS) continue;
        liggers.setMatrixAt(aantal++, matrix.makeRotationY(hoek).setPosition(v, y, u));
      }
      liggers.count = aantal;
      liggers.visible = aantal > 0;
      liggers.instanceMatrix.needsUpdate = true;
      if (aantal > 0) liggers.computeBoundingSphere();
    },
  };
}

/** Sporen voor een heel station in drie tekenopdrachten: grind, dwarsliggers dichtbij en staven met een blanke kop. */
export function bouwLichtSpoor({ lak, licht }: Stationsmaterialen, lijnen: Punt[][], basis: number) {
  const grind = stroken(lijnen, [{ van: -2, tot: 2 }], basis + GRIND, maakVloerstof('ballast', licht, { zacht: true }));
  const kleur = new Float32Array(grind.geometry.getAttribute('position').count * 3).fill(1);
  grind.geometry.setAttribute('color', new THREE.BufferAttribute(kleur, 3));
  const staven = new THREE.Mesh(voegSamen([
    verf(stroken(lijnen, RAILS, basis + SPOOR_Y, lak).geometry, BLANK),
    verf(stroken(lijnen, VOETEN, basis + SPOOR_Y - 0.12, lak).geometry, ROEST),
  ]), lak);
  const { liggers, ververs } = maakLiggers(lijnen, lak, basis + GRIND - 0.02);
  return { groep: new THREE.Group().add(grind, liggers, staven), ververs };
}
