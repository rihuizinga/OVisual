import type { Punt } from '../../../../spoor/spoorpad';
import type { Plaats, Zitplek } from '../../../../wereld/typen';
import { STOELEN } from './meubels';
import { KLEED_ZIT, KLEEDPLEKKEN } from './picknick';

/** Zitplaatsen in stationsmeters. Bij een tafel sta je achter de stoel op, op een kleed naar buiten. */
export function verdeelPlekken([ox, oz]: Punt) {
  const lezers: Zitplek[] = [];
  const buiten: Zitplek[] = [];
  const vrij: Zitplek[] = [];
  const schuif = ({ x, y, z }: Plaats) => ({ x: x + ox, y, z: z + oz });
  STOELEN.forEach(({ id, hoek, achter: [x, z], ...plek }, i) => {
    const stoel = { id, hoek, ...schuif(plek), eigenOgen: true, uit: schuif({ x, y: plek.y, z }) };
    const werkplek = id.startsWith('bieb-bank-') || id.startsWith('bieb-werk-');
    const bezet = werkplek ? i % 3 === 1 : id.startsWith('bieb-studie-') ? i % 2 === 0 : i % 5 === 1;
    if (bezet) lezers.push(stoel);
    else vrij.push(stoel);
  });
  for (const kleed of KLEEDPLEKKEN) {
    for (const [i, plek] of kleed.entries()) {
      const { id, hoek } = plek;
      const stoel = { id, hoek, ...schuif(plek), zitvlak: { hoog: KLEED_ZIT } };
      if (i < 3) buiten.push(stoel);
      else vrij.push({ ...stoel, uit: { x: stoel.x - Math.sin(hoek) * 0.6, y: stoel.y, z: stoel.z + Math.cos(hoek) * 0.6 } });
    }
  }
  return { lezers, buiten, vrij };
}
