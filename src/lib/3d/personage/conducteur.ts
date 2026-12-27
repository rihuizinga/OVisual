import { maakToeval } from '@/lib/rekenen/toeval';
import { NS_GEEL } from '../merken/ns';
import { kiesAccessoires, PALETTEN, uit, weeg, type Toeval } from './outfit';
import type { Uiterlijk } from './uiterlijk';
import { willekeurigUiterlijk } from './willekeurig';

const BLAUW = '#17234a';

/** Een conducteur: elke keer iemand anders, altijd in hetzelfde donkerblauwe NS-uniform, met logo en fluit. */
export function conducteurUiterlijk(toeval: Toeval): Uiterlijk {
  const leeftijd = toeval() < 0.16 ? 'oud' : 'volwassen';
  const mens = willekeurigUiterlijk(toeval, { feest: null, leeftijd });
  const bedekt = mens.haar.soort === 'hoofddoek';
  const plat = !['afro', 'krullen', 'knot', 'dubbeleknot', 'dreads'].includes(mens.haar.soort);
  const { bril } = kiesAccessoires(toeval, mens.lijf, { koud: false }, PALETTEN[0]!);
  return {
    ...mens,
    kleding: {
      boven: { soort: 'overhemd', kleur: '#e9edf3', patroon: 'effen' },
      jas: { soort: 'uniform', kleur: BLAUW },
      onder: { soort: 'recht', kleur: BLAUW },
      schoenen: { soort: uit(toeval, ['nette', 'enkellaarsjes'] as const), kleur: '#1e1c20' },
    },
    accessoires: {
      hoed: { soort: !bedekt && plat && toeval() < 0.6 ? 'dienstpet' : 'geen', kleur: BLAUW },
      bril,
      tas: { soort: 'schoudertas', kleur: '#26262c' },
      sjaal: null,
      das: { soort: weeg(toeval, mens.lijf.vorm > 0.5 ? { sjaaltje: 7, stropdas: 3 } : { stropdas: 1 }), kleur: NS_GEEL },
      koptelefoon: false,
      koffer: null,
      stok: false,
      inHand: 'niets',
      handschoenen: null,
      gereedschap: 'geen',
    },
  };
}

/** Zoveel verschillende conducteurs zijn er. */
export const CONDUCTEURS = 4;
/** Altijd dezelfde conducteur bij hetzelfde nummer: zo herken je op het perron wie er in de trein bij je langskwam. */
export const conducteurVan = (nummer: number): Uiterlijk => conducteurUiterlijk(maakToeval((nummer % CONDUCTEURS) + 1));
