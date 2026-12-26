import type { Plaats } from '../wereld/typen';
import { fluitNu, vertrekstand } from '../wereld/vertrek';
import { plekVan } from './motor/doorlopend';
import type { Kortsoort, Plek } from './typen';

/** Verder weg gaan er ook deuren dicht, maar die hoor je niet los van elkaar. */
const DEUREN_TEGELIJK = 2;

/** De deuren zoals `maakDeurdienst` van de trein ze beweegt. */
export interface Deurbeweging {
  /** Van 0 (dicht) tot 1 (open). */
  readonly stand: number;
  bezig: () => boolean;
}

export interface Vertrekkende {
  /** Seconden tot vertrek, zoals in `vertrekstand`; null als de trein niet stil aan het perron staat. */
  nog: () => number | null;
  /** Elke deur aan de perronkant, zonder die van de conducteur. */
  deuren: () => readonly Plaats[];
  /**
   * De deuren in beeld. Dan volgen piep en schuiven precies wat je ziet: piep zolang het licht knippert, schuiven zolang ze bewegen.
   * Zonder dit volgen ze de tijdlijn van het vertrek.
   */
  beweging?: Deurbeweging;
  /** Zonder conducteur is er geen fluitje en geen eigen deur. */
  conducteur?: { plek: Plek; deur: Plek };
}

/** Wat hier nodig is van `maakGeluid`. */
interface Klinker {
  speel: (soort: Kortsoort, plek?: Plek) => void;
}

type Deurnieuws = 'deurOpen' | 'deurpiep' | 'deurDicht' | null;

/** Meldt elke gebeurtenis één keer, uit wat de deuren echt doen. */
export function maakDeurwacht(deuren: Deurbeweging) {
  let [stand, waarschuwt] = [deuren.stand, false];
  /** Welke kant ze op bewegen; 0 is stil. */
  let kant = 0;
  return (): Deurnieuws => {
    const verschil = Math.sign(deuren.stand - stand);
    stand = deuren.stand;
    const [vorigeKant, waarschuwde] = [kant, waarschuwt];
    kant = verschil;
    waarschuwt = deuren.bezig() && stand === 1;
    if (kant !== 0 && kant !== vorigeKant) return kant > 0 ? 'deurOpen' : 'deurDicht';
    return waarschuwt && !waarschuwde && kant === 0 ? 'deurpiep' : null;
  };
}

/** Hetzelfde nieuws, maar uit de tijdlijn. */
function deurnieuws(was: number | null, is: number): Deurnieuws {
  const [eerst, nu] = [was === null ? null : vertrekstand(was), vertrekstand(is)];
  if (eerst?.deuren !== 'open' && nu.deuren === 'open') return 'deurOpen';
  if (!eerst) return null;
  if (eerst.deuren === 'open' && nu.deuren === 'dicht') return 'deurDicht';
  // De conducteur stapt in: het teken dat de deuren gaan sluiten.
  return eerst.conducteur.plek !== 'deuropening' && nu.conducteur.plek === 'deuropening' ? 'deurpiep' : null;
}

/**
 * Fluitje, piep en deuren van één trein, uit dezelfde bron als het beeld. Roep elk beeld `ververs` aan.
 * Alleen de deuren het dichtst bij jou klinken, elk op hun eigen plek.
 */
export function maakVertrekgeluid(geluid: Klinker, { nog, deuren, beweging, conducteur }: Vertrekkende) {
  const wacht = beweging && maakDeurwacht(beweging);
  let vorige: number | null | undefined;

  function meldDeuren(nieuws: Deurnieuws, { x, y, z }: Plaats) {
    if (!nieuws) return;
    const afstand = (deur: Plaats) => Math.hypot(deur.x - x, deur.y - y, deur.z - z);
    [...deuren()].sort((a, b) => afstand(a) - afstand(b)).slice(0, nieuws === 'deurpiep' ? 1 : DEUREN_TEGELIJK)
      .forEach((deur) => geluid.speel(nieuws, deur));
  }

  return {
    ververs(ik: Plaats) {
      const [was, is] = [vorige, nog()];
      vorige = is;
      if (wacht) meldDeuren(wacht(), ik);
      // Het eerste beeld is geen gebeurtenis: je kunt aankomen terwijl hij er al staat.
      if (was === undefined || is === null) return;
      if (conducteur && was !== null && fluitNu(was, is)) geluid.speel('fluitje', plekVan(conducteur.plek));
      if (!wacht) meldDeuren(deurnieuws(was, is), ik);
      const sloot = was !== null && vertrekstand(was).eigenDeur === 'open' && vertrekstand(is).eigenDeur === 'dicht';
      if (conducteur && sloot) geluid.speel('deurDicht', plekVan(conducteur.deur));
    },
  };
}
