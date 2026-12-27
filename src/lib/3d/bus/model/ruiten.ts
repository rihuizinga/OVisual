import { doos, voegSamen, type Verf, type Vorm } from '../../station/basis/vormen';
import { CHAUFFEURSVAK } from './cabine';
import { HALF, HOOG, LANG, VLOER } from './maten';
import { helling, NEUS } from './omtrek';
import { mantel, rondVak, wand } from './plaat';
import { ruitenVan } from './romp';

const GLAS: Verf = { kleur: '#ffffff', ruw: 0.05 };

/** Al het glas dat niet beweegt: zijruiten, voorruit, achterruit en het glas om de chauffeur. */
export function bouwRuiten(): Vorm {
  const zij = ([-1, 1] as const).flatMap((kant) => ruitenVan(kant).map(([a, b]) =>
    wand(rondVak(a - 0.01, b + 0.01, HOOG.ruitOnder - 0.01, HOOG.ruitBoven + 0.01, 0.05), [], HALF - 0.012, 0.004, kant, GLAS)));
  const laag = (y: number) => ({ y, plek: ([x, z]: readonly [number, number]): [number, number] => [x, z + helling(y)] });
  return voegSamen([
    ...zij,
    mantel(NEUS, [laag(1.0), laag(1.65), laag(2.28)], GLAS),
    doos([0.012, 0.75, 1.2], [CHAUFFEURSVAK.rechts, VLOER + 0.95, 1.36], GLAS),
    doos([1.6, 0.6, 0.01], [0, 1.62, LANG + 0.004], GLAS),
  ]);
}
