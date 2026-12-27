import { doos, voegSamen, type Verf, type Vorm } from '../../../station/basis/vormen';
import { mantel, rondVak, wand } from '../../model/plaat';
import { BINNEN, CABINE_M, HALF, HOOG, VLOER, type Baksoort } from '../maten';
import { neuslaag, NEUS, ruitenVan } from './romp';

const GLAS: Verf = { kleur: '#ffffff', ruw: 0.05 };

/** Al het glas van een bak dat niet beweegt. */
export function bouwGlas(soort: Baksoort): Vorm {
  const zij = ([-1, 1] as const).flatMap((kant) => ruitenVan(soort, kant).map(([a, b]) =>
    wand(rondVak(a - 0.01, b + 0.01, HOOG.ruitOnder - 0.01, HOOG.ruitBoven + 0.01, 0.06), [], HALF - 0.012, 0.004, kant, GLAS)));
  const voor = soort === 'kop' ? [
    mantel(NEUS, [neuslaag(1.04), neuslaag(1.7), neuslaag(2.42)], GLAS),
    doos([BINNEN * 2 - 0.1, 0.82, 0.012], [0, VLOER + 0.99, CABINE_M], GLAS),
  ] : [];
  return voegSamen([...zij, ...voor]);
}
