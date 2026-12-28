import * as THREE from 'three';
import type { Seizoen } from '@/lib/tijd/seizoen';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { tekenvel } from '../../basis/tekenvel';
import { hangIjspegels, maakDraden } from '../../winter/ijspegels';
import { hangSterren, type Ster } from '../../winter/sterren';
import { schijnVlokken } from '../../winter/vloerlicht';
import { tekenVlokvel, VLOKVEL_PX } from '../../winter/vlokken';
import { HAL_Y, TUSSEN_Y, VIDE } from '../plan';

/** Kringen op de tussenverdieping, in twee rijen; ertussen loop je vrij naar de liften en de trappen. */
export const KRINGEN: Punt[] = [-1, 1].flatMap((kant): Punt[] => [[kant * 6.3, -0.2], [kant * 6.3, 2.2], [kant * 4.2, 7.6]]);

/** Rechts van de lift, gezien vanaf de tussenverdieping. */
const STERREN: Ster[] = Array.from({ length: 9 }, (_, i) => ({ v: 12.05, y: HAL_Y + 0.72 - ((i * 7) % 4) * 0.27, u: -14.2 + i * 1.75 }));

/** Langs de lange zijden hangen de lampjes voor de grijze strook langs tot voor de glazen wand, zoals op een foto van de eigenaar. */
export const isLangeZijde = ([av]: Punt, [bv]: Punt) => Math.abs(av) === 12.2 && av === bv;

export function versierWinter(plaats: Bouwplaats, hekken: readonly (readonly Punt[])[], { kerst, winter }: Seizoen, rustig: boolean) {
  if (!kerst && !winter) return;
  const map = new THREE.CanvasTexture(tekenvel(VLOKVEL_PX, VLOKVEL_PX, tekenVlokvel));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  if (winter) schijnVlokken(plaats, 'onder', KRINGEN, TUSSEN_Y, map, rustig);
  if (!kerst) return;
  hangIjspegels(plaats, 'boven', maakDraden(hekken, (plek) => ligtIn(plek, VIDE), isLangeZijde), HAL_Y, rustig);
  hangSterren(plaats, 'boven', STERREN, map);
}
