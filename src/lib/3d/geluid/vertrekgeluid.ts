import type { Plaats } from '../wereld/typen';
import { fluitNu, vertrekstand } from '../wereld/vertrek';
import { plekVan } from './motor/doorlopend';
import type { Kortsoort, Plek } from './typen';

/** Verder weg gaan er ook deuren dicht, maar die hoor je niet los van elkaar. */
const DEUREN_TEGELIJK = 2;

/** De deuren zoals `maakDeurdienst` van de trein ze beweegt: elke deur apart. */
export interface Deurbewegingen {
  bij: (nummer: number) => { stand: number; beweging: 'opent' | 'sluit' | 'stil'; knippert: boolean };
}

export interface Vertrekkende {
  /** Seconden tot vertrek, zoals in `vertrekstand`; null als de trein niet stil aan het perron staat. */
  nog: () => number | null;
  /** Elke deur aan de perronkant. Zonder `beweging` niet die van de conducteur, met `beweging` alle deuren in dezelfde volgorde. */
  deuren: () => readonly Plaats[];
  /**
   * De deuren in beeld. Dan volgen piep en schuiven precies wat je ziet: piep zolang het licht knippert, schuiven zolang ze bewegen.
   * Zonder dit volgen ze de tijdlijn van het vertrek.
   */
  beweging?: Deurbewegingen;
  /** Zonder conducteur is er geen fluitje en geen eigen deur. */
  conducteur?: { plek: Plek; deur: Plek };
}

/** Wat hier nodig is van `maakGeluid`. */
interface Klinker {
  speel: (soort: Kortsoort, plek?: Plek) => void;
}

type Deurnieuws = 'deurOpen' | 'deurpiep' | 'deurDicht' | null;

/** Meldt elke gebeurtenis van één deur één keer, uit wat hij echt doet. */
export function maakDeurwacht({ bij }: Deurbewegingen, nummer: number) {
  let vorige = bij(nummer).beweging;
  let gewaarschuwd = false;
  return (): Deurnieuws => {
    const { stand, beweging, knippert } = bij(nummer);
    const was = vorige;
    vorige = beweging;
    if (beweging !== 'stil') {
      gewaarschuwd = false;
      return beweging === was ? null : beweging === 'opent' ? 'deurOpen' : 'deurDicht';
    }
    // Het lampje knippert; dat is één waarschuwing.
    if (!knippert || stand < 1 || gewaarschuwd) return null;
    gewaarschuwd = true;
    return 'deurpiep';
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
  const wachten: ReturnType<typeof maakDeurwacht>[] = [];
  let vorige: number | null | undefined;

  function meldDeuren(nieuws: Deurnieuws, plekken: readonly Plaats[], { x, y, z }: Plaats) {
    if (!nieuws) return;
    const afstand = (deur: Plaats) => Math.hypot(deur.x - x, deur.y - y, deur.z - z);
    [...plekken].sort((a, b) => afstand(a) - afstand(b)).slice(0, nieuws === 'deurpiep' ? 1 : DEUREN_TEGELIJK)
      .forEach((deur) => geluid.speel(nieuws, deur));
  }

  /** Elke deur beweegt voor zich, bijvoorbeeld als iemand op de knop drukt. */
  function volgDeuren(bewegingen: Deurbewegingen, ik: Plaats) {
    const alle = deuren().map((plek, nr) => ({ plek, nieuws: (wachten[nr] ??= maakDeurwacht(bewegingen, nr))() }));
    for (const soort of ['deurOpen', 'deurpiep', 'deurDicht'] as const) {
      meldDeuren(soort, alle.filter(({ nieuws }) => nieuws === soort).map(({ plek }) => plek), ik);
    }
  }

  return {
    ververs(ik: Plaats) {
      const [was, is] = [vorige, nog()];
      vorige = is;
      if (beweging) volgDeuren(beweging, ik);
      // Het eerste beeld is geen gebeurtenis: je kunt aankomen terwijl hij er al staat.
      if (was === undefined || is === null) return;
      if (conducteur && was !== null && fluitNu(was, is)) geluid.speel('fluitje', plekVan(conducteur.plek));
      if (beweging) return;
      meldDeuren(deurnieuws(was, is), deuren(), ik);
      const sloot = was !== null && vertrekstand(was).eigenDeur === 'open' && vertrekstand(is).eigenDeur === 'dicht';
      if (conducteur && sloot) geluid.speel('deurDicht', plekVan(conducteur.deur));
    },
  };
}
