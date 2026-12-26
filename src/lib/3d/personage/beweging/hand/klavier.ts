import { glij } from '../../vorm/veld';
import type { Plaats, Stand } from '../../../wereld/typen';
import { ARM, naar, POSE, type Pose } from '../pose';
import { grijp } from './grijpen';

/** Waar de vingertoppen heen gaan, zoals naar de toetsen van een piano: plekken in de wereld. */
export type Handplekken = readonly [links: Plaats, rechts: Plaats];

/** Handpalm naar beneden met ronde vingers. */
const [PALM_OMLAAG, KROM] = [1.35, 0.62];
/** Zo vlug volgen de handen, en zo lang duurt het voor ze er liggen. */
const [VOLGT, ERHEEN_S] = [16, 0.5];

/** Houdt beide handen bij iets dat voor je staat, en laat ze er vloeiend heen en weer gaan. */
export function maakHanden() {
  const punt = new Float32Array(6);
  let w = 0;
  return {
    volg(handen: Handplekken | undefined, { x, y, z, hoek }: Stand, sec: number, schaal: number) {
      if (handen) {
        const deel = w === 0 ? 1 : 1 - Math.exp(-sec * VOLGT);
        handen.forEach((plek, i) => {
          const [dx, dz] = [(plek.x - x) / schaal, (plek.z - z) / schaal];
          const doel = [Math.cos(hoek) * dx + Math.sin(hoek) * dz, (plek.y - y) / schaal, Math.cos(hoek) * dz - Math.sin(hoek) * dx];
          doel.forEach((waarde, as) => void (punt[i * 3 + as]! += (waarde - punt[i * 3 + as]!) * deel));
        });
      }
      const stap = sec / ERHEEN_S;
      w = handen ? Math.min(1, w + stap) : Math.max(0, w - stap);
    },
    leg(p: Pose) {
      if (w <= 0) return;
      const deel = glij(0, 1, w);
      for (const arm of [POSE.armL, POSE.armR]) {
        naar(p, arm + ARM.onderarm, PALM_OMLAAG, deel);
        naar(p, arm + ARM.vingers, KROM, deel);
      }
      grijp(p, true, punt[0]!, punt[1]!, punt[2]!, deel, true);
      grijp(p, false, punt[3]!, punt[4]!, punt[5]!, deel, true);
    },
  };
}
