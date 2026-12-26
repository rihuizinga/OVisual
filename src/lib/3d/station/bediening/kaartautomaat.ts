import type { Handeling } from '../../wereld/typen';
import type { Stationsgebeurtenis } from '../typen';
import { doos } from '../basis/vormen';
import type { Beeld } from './beeldschermen';
import { doe, type Opstelling, type Voorwerp } from './opstelling';

type Stand = 'rust' | 'kies' | 'betaal' | 'drukt' | 'klaar';

const KLANK: Partial<Record<Stand, Stationsgebeurtenis>> = { kies: 'knop', betaal: 'knop', drukt: 'kaartpiep', klaar: 'kaartje' };
const DRUK_S = 2.4;
/** Loopt iemand weg, dan begint de automaat na een tijdje opnieuw. */
const VERGEET_S = 40;

/** Kaartje kopen in echte stappen: kiezen, betalen, wachten en pakken. */
export function maakKaartautomaat({ id, groep, schermen, deel, plek, sta, klink }: Opstelling): Voorwerp {
  let stand: Stand = 'rust';
  let tijd = 0;
  const { scherm, zet } = schermen(0.42, 0.3);
  scherm.position.set(-0.1, 1.41, 0.249);
  groep.add(scherm);
  const kaartje = deel(doos([0.09, 0.006, 0.12], [-0.1, 0.77, 0.27], { kleur: '#fff4c2', ruw: 0.7 }, { draai: [24, 0, 0] }));

  const ga = (naar: Stand) => {
    const klank = KLANK[naar];
    if (klank) klink(klank);
    [stand, tijd] = [naar, 0];
    zet(naar === 'rust' ? null : (naar satisfies Beeld));
    kaartje.visible = naar === 'klaar';
  };
  const stop = doe('stop', 'Stoppen', 'drukken', () => ga('rust'));
  const stappen: Record<Stand, readonly Handeling[]> = {
    rust: [doe('begin', 'Kaartje kopen', 'drukken', () => ga('kies'))],
    kies: [
      doe('enkel', 'Enkele reis', 'drukken', () => ga('betaal')),
      doe('retour', 'Retour', 'drukken', () => ga('betaal')),
      stop,
    ],
    betaal: [doe('betaal', 'Betalen met je pas', 'pakken', () => ga('drukt')), stop],
    drukt: [],
    klaar: [doe('pak', 'Kaartje pakken', 'pakken', () => ga('rust'))],
  };
  return {
    bedienbaar: {
      id,
      naam: 'Kaartautomaat',
      plek: () => plek([-0.1, 1.41, 0.25]),
      sta: () => sta(0.85),
      bereik: 1.4,
      handelingen: () => stappen[stand],
      reden: () => (stand === 'drukt' ? 'Je kaartje wordt gemaakt' : null),
    },
    ververs(sec) {
      if (stand === 'rust') return;
      tijd += sec;
      if (stand === 'drukt' && tijd > DRUK_S) ga('klaar');
      else if (tijd > VERGEET_S) ga('rust');
    },
  };
}
