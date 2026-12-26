import * as THREE from 'three';
import type { Bouwplaats } from '../basis/bouwplaats';
import { bakkenVan } from './bakken';
import { maakPoortbediening } from '../poortjes/bediening';
import { maakBeeldschermen } from './beeldschermen';
import { maakIncheckpaal } from './incheckpaal';
import { maakKaartautomaat } from './kaartautomaat';
import { maakKluisje } from './kluisje';
import { maakOpstelling, type Opstelling, type Voorwerp } from './opstelling';
import { maakHanddroger, maakToiletpot, maakWastafel } from './sanitair';
import { maakWatertap } from './watertap';

const MAKERS: Record<string, (opstelling: Opstelling) => Voorwerp> = {
  kaartautomaat: maakKaartautomaat,
  incheckpaal: maakIncheckpaal,
  watertap: maakWatertap,
  kluiswand: maakKluisje,
  toiletpot: maakToiletpot,
  wastafel: maakWastafel,
  handdroger: maakHanddroger,
};

/**
 * Maakt elk meubel dat je kunt bedienen ook echt bedienbaar, waar het ook staat. Zo werkt een automaat op elk station en
 * elk perron zonder extra werk. Roep dit aan als alle meubels geplaatst zijn.
 */
export function maakBediening(plaats: Bouwplaats) {
  const gedeeld = { schermen: maakBeeldschermen(), reis: { ingecheckt: false } };
  for (const laag of ['boven', 'onder'] as const) {
    const groep = new THREE.Group();
    const voorwerpen: Voorwerp[] = [];
    plaats.plaatsingen[laag].forEach((plaatsing, i) => {
      const opstelling = maakOpstelling(plaats, laag, `${plaatsing.naam}-${laag}-${i}`, plaatsing, gedeeld);
      plaats.bakken.push(...bakkenVan(plaatsing.naam, opstelling.id, opstelling.plek));
      const maak = MAKERS[plaatsing.naam];
      if (!maak) return;
      const voorwerp = maak(opstelling);
      voorwerpen.push(voorwerp);
      plaats.bedienbaar.push(voorwerp.bedienbaar);
      groep.add(opstelling.groep);
    });
    plaats.bewegers.push({ laag, altijd: true, groep, ververs: (sec) => voorwerpen.forEach((deel) => deel.ververs?.(sec)) });
  }
  return { poorten: maakPoortbediening(plaats, gedeeld.reis) };
}
