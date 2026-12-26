import type * as THREE from 'three';
import type { Fietstype } from '../typen';
import { maakBouwsel } from './bouwsel';
import { achteras, bouwFrame, vooras } from './frame';
import { FIETSSOORTEN } from './soorten';
import { bouwVoorkant } from './stuur';
import { bouwCranks, bouwPedaal } from './trappers';
import { bouwAchterop, bouwVoorop } from './uitrusting';
import { bouwWiel, type Fijnheid } from './wielen';

/** Hele fiets als één vorm, voor de fietsen vlak bij je. De lak blijft wit: elke fiets krijgt zijn eigen kleur. */
export function vormGeparkeerd(type: Fietstype, fijn: Fijnheid = 1): THREE.BufferGeometry {
  const soort = FIETSSOORTEN[type];
  const b = maakBouwsel();
  bouwFrame(b, soort, fijn);
  bouwAchterop(b, soort, fijn);
  bouwVoorkant(b, soort, fijn);
  bouwVoorop(b, soort, fijn);
  bouwWiel(b, vooras(soort), soort.voorwiel, soort.band, fijn);
  bouwWiel(b, achteras(soort), soort.wiel, soort.band, fijn);
  bouwCranks(b, soort, fijn, soort.trapas);
  const [r, h, v] = soort.trapas;
  for (const kant of [-1, 1] as const) bouwPedaal(b, kant, fijn, [r, h + kant * soort.crank, v]);
  return b.klaar();
}
