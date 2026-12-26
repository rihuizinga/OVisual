import type { Gebaar, Gezicht } from '@/lib/3d/wereld/typen';
import type { Geheugen } from './geheugen';
import { kiesUit, passend, type Aanbod, type Toeval } from './kies';
import { slotsVan, vulIn, type Omgeving } from './omgeving';
import type { Gesprek, Keuze, Persoon, Slots } from './typen';
import { AFSCHEID, IETS_ANDERS, NIETS_ANDERS, SPELER, TREIN_KOMT } from './zinnen';

export interface Regel {
  wie: 'speler' | 'ander';
  tekst: string;
}

/** Hoe het gesprek ervoor staat. Verandert nooit zelf: elke stap geeft een nieuwe stand. */
export interface Stand {
  gesprek: Gesprek;
  persoon: Persoon;
  slots: Slots;
  knoop: string;
  /** Wat de ander nu zegt, ballon voor ballon. */
  bellen: readonly string[];
  gezicht: Gezicht;
  gebaar: Gebaar;
  /** Leeg als het gesprek klaar is. */
  keuzes: readonly Keuze[];
  klaar: 'einde' | 'gestopt' | 'onderbroken' | null;
  /** Alles wat er gezegd is, om terug te lezen. */
  log: readonly Regel[];
  /** Eigen antwoorden in dit gesprek. */
  gezegd: readonly string[];
}

type Vorige = Pick<Stand, 'gesprek' | 'persoon' | 'slots' | 'log' | 'gezegd'>;

const regels = (wie: Regel['wie'], teksten: readonly string[]): Regel[] => teksten.map((tekst) => ({ wie, tekst }));

function naarKnoop(vorige: Vorige, knoop: string, inleiding: readonly string[] = []): Stand {
  const { zegt, gezicht, gebaar = 'praten', keuzes } = vorige.gesprek.knopen[knoop]!;
  const { gesprek, persoon, slots, gezegd } = vorige;
  const bellen = [...inleiding, ...zegt].map((tekst) => vulIn(tekst, slots)).filter((tekst) => tekst !== null);
  const kan = keuzes.flatMap((keuze) => {
    const tekst = vulIn(keuze.tekst, slots);
    return tekst === null ? [] : [{ ...keuze, tekst }];
  });
  return {
    gesprek, persoon, slots, gezegd, knoop, bellen, gezicht, gebaar, keuzes: kan,
    klaar: kan.length === 0 ? 'einde' : null,
    log: [...vorige.log, ...regels('ander', bellen)],
  };
}

/** Sluit af zonder de plek in het gesprek te verliezen, zodat je later verder kunt. */
function sluit(stand: Stand, klaar: 'gestopt' | 'onderbroken', zegt: string, speler?: string): Stand {
  const log = [...stand.log, ...regels('speler', speler ? [speler] : []), ...regels('ander', [zegt])];
  return { ...stand, bellen: [zegt], keuzes: [], klaar, gezicht: 'neutraal', gebaar: 'zwaaien', log };
}

export function begin(aanbod: Extract<Aanbod, { soort: 'gesprek' }>, nu: Omgeving, persoon: Persoon): Stand {
  const { gesprek, vanaf, inleiding } = aanbod;
  return naarKnoop({ gesprek, persoon, slots: slotsVan(nu), log: [], gezegd: [] }, vanaf, inleiding);
}

/** Kies antwoord `nummer` uit `stand.keuzes`. Een onbekend nummer of een afgelopen gesprek verandert niets. */
export function antwoord(stand: Stand, nummer: number): Stand {
  const keuze = stand.keuzes[nummer];
  if (stand.klaar || !keuze) return stand;
  const log = [...stand.log, ...regels('speler', [keuze.tekst])];
  return naarKnoop({ ...stand, log, gezegd: [...stand.gezegd, keuze.tekst] }, keuze.naar, keuze.reactie ? [keuze.reactie] : []);
}

/** De speler gaat netjes weg; kan altijd. */
export function stop(stand: Stand, toeval: Toeval = Math.random): Stand {
  return stand.klaar ? stand : sluit(stand, 'gestopt', kiesUit(AFSCHEID[stand.persoon.aard], toeval), SPELER.stop);
}

/** De trein van de ander komt. */
export function onderbreek(stand: Stand, toeval: Toeval = Math.random): Stand {
  return stand.klaar ? stand : sluit(stand, 'onderbroken', kiesUit(TREIN_KOMT[stand.persoon.aard], toeval));
}

/** Een ander onderwerp met dezelfde persoon. Is er niets meer, dan rondt de ander het gesprek af. */
export function ietsAnders(
  stand: Stand, lijst: readonly Gesprek[], nu: Omgeving, geheugen: Geheugen, toeval: Toeval = Math.random,
): Stand {
  if (stand.klaar) return stand;
  const { persoon, gesprek, log, gezegd } = stand;
  const kan = passend(lijst.filter(({ los, rol, over }) => (los || rol) && over !== gesprek.over), nu, persoon, geheugen)
    .filter(({ id }) => id !== gesprek.id);
  if (kan.length === 0) return sluit(stand, 'gestopt', NIETS_ANDERS, SPELER.anders);
  const vorige = { persoon, gezegd, slots: slotsVan(nu), log: [...log, ...regels('speler', [SPELER.anders])] };
  return naarKnoop({ ...vorige, gesprek: kiesUit(kan, toeval) }, 'begin', [kiesUit(IETS_ANDERS, toeval)]);
}
