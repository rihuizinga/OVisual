import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { STRAAL_M } from '../../spoor/wereld';
import { oppervlak } from '@/lib/wegen/grenzen';
import { metSneeuw } from '../sneeuw';
import { snijUit } from './snijUit';
import { PEILHOOGTE } from './typen';
import { driehoeken } from './vormen';

const HOEK: Punt[] = [[-STRAAL_M, -STRAAL_M], [STRAAL_M, -STRAAL_M], [STRAAL_M, STRAAL_M], [-STRAAL_M, STRAAL_M]];

/**
 * De foto ligt ook onder de straten: mist de kaart een stuk, dan zie je die en geen gat. Is er water, dan ligt hij daar nog
 * onder. Waar je naar beneden kunt is hij open, anders loopt hij dwars door een trap of een perron.
 */
export function maakOndergrond(foto: THREE.Texture, metWater: boolean, openingen: readonly (readonly Punt[])[]) {
  const open = openingen.flatMap((ring) => driehoeken([[...ring]]));
  // Linksom gezien van boven, zodat het vlak naar boven kijkt.
  const punten = snijUit(driehoeken([HOEK]), open).flatMap((vlak) => (oppervlak(vlak) > 0 ? [...vlak].reverse() : vlak));
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(punten.flatMap(([x, z]) => [x, 0, z]), 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(punten.flatMap(() => [0, 1, 0]), 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(
    punten.flatMap(([x, z]) => [x / (STRAAL_M * 2) + 0.5, 0.5 - z / (STRAAL_M * 2)]), 2,
  ));
  const vlak = new THREE.Mesh(vorm, metSneeuw(new THREE.MeshStandardMaterial({ map: foto, roughness: 0.9 })));
  vlak.position.y = (metWater ? PEILHOOGTE.water : PEILHOOGTE.laag) - 0.05;
  vlak.receiveShadow = true;
  return vlak;
}
