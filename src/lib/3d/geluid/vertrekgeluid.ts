import type { Plaats } from '../wereld/typen';
import { fluitNu, vertrekstand } from '../wereld/vertrek';
import { plekVan } from './motor/doorlopend';
import type { Kortsoort, Plek } from './typen';

/** Verder weg gaan er ook deuren dicht, maar die hoor je niet los van elkaar. */
const DEUREN_TEGELIJK = 2;

export interface Vertrekkende {
  /** Seconden tot vertrek, zoals in `vertrekstand`; null als de trein niet stil aan het perron staat. */
  nog: () => number | null;
  /** Elke deur aan de perronkant, zonder die van de conducteur. */
  deuren: () => readonly Plaats[];
  /** Zonder conducteur is er geen fluitje en geen eigen deur. */
  conducteur?: { plek: Plek; deur: Plek };
}

/** Wat hier nodig is van `maakGeluid`. */
interface Klinker {
  speel: (soort: Kortsoort, plek?: Plek) => void;
}

/**
 * Fluitje, piep en deuren van één trein, uit dezelfde tijdlijn als het beeld. Roep elk beeld `ververs` aan.
 * Alleen de deuren het dichtst bij jou klinken, elk op hun eigen plek.
 */
export function maakVertrekgeluid(geluid: Klinker, { nog, deuren, conducteur }: Vertrekkende) {
  let vorige: number | null | undefined;

  const dichtst = ({ x, y, z }: Plaats) => [...deuren()]
    .sort((a, b) => Math.hypot(a.x - x, a.y - y, a.z - z) - Math.hypot(b.x - x, b.y - y, b.z - z))
    .slice(0, DEUREN_TEGELIJK);

  return {
    ververs(ik: Plaats) {
      const [was, is] = [vorige, nog()];
      vorige = is;
      // Het eerste beeld is geen gebeurtenis: je kunt aankomen terwijl hij er al staat.
      if (was === undefined || is === null) return;
      const [eerst, nu] = [was === null ? null : vertrekstand(was), vertrekstand(is)];
      const bijDeuren = (soort: Kortsoort) => dichtst(ik).forEach((deur) => geluid.speel(soort, deur));
      if (eerst?.deuren !== 'open' && nu.deuren === 'open') bijDeuren('deurOpen');
      if (was === null || !eerst) return;
      if (conducteur && fluitNu(was, is)) geluid.speel('fluitje', plekVan(conducteur.plek));
      // De conducteur stapt in: het teken dat de deuren gaan sluiten.
      const stapteIn = (stand: typeof nu) => stand.conducteur.plek === 'deuropening';
      if (!stapteIn(eerst) && stapteIn(nu)) dichtst(ik).slice(0, 1).forEach((deur) => geluid.speel('deurpiep', deur));
      if (eerst.deuren === 'open' && nu.deuren === 'dicht') bijDeuren('deurDicht');
      if (conducteur && eerst.eigenDeur === 'open' && nu.eigenDeur === 'dicht') geluid.speel('deurDicht', plekVan(conducteur.deur));
    },
  };
}
