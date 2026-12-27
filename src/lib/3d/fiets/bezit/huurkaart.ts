import type { Handeling } from '../../wereld/typen';
import type { Fietsgeheugen } from './opslag';

/** Check je in en neem je geen fiets, dan vervalt dat na een tijdje. */
const INGECHECKT_MS = 60_000;
/** Zo lang blijft staan hoe lang je de fiets had. */
const GROET_MS = 6_000;
const MINUUT_MS = 60_000;

const aantal = (hoeveel: number, een: string, meer: string) => `${hoeveel} ${hoeveel === 1 ? een : meer}`;

/** Hoe lang je de fiets had, in gewone woorden. */
export function huurduur(ms: number): string {
  const minuten = Math.floor(ms / MINUUT_MS);
  if (!(minuten >= 1)) return 'korter dan een minuut';
  const [dagen, uren, rest] = [Math.floor(minuten / 1440), Math.floor(minuten / 60) % 24, minuten % 60];
  if (dagen > 0) return [aantal(dagen, 'dag', 'dagen'), uren > 0 && `${uren} uur`].filter(Boolean).join(' en ');
  return [uren > 0 && `${uren} uur`, rest > 0 && aantal(rest, 'minuut', 'minuten')].filter(Boolean).join(' en ');
}

/** Je hebt één huurfiets tegelijk: staat hij nog bij een ander station, dan zeggen we waar. */
export function huurtElders(fiets: Fietsgeheugen | null): string | null {
  if (!fiets) return null;
  const waar = fiets.huur ? `station ${fiets.huur.waar}` : 'een ander station';
  return `Je huurt al een fiets bij ${waar}. Breng die eerst terug`;
}

/** Eerst inchecken, dan pas een fiets. Dit is alsof: er hoort geen echte kaart bij, en het staat los van het inchecken voor de trein. */
export function maakHuurkaart(klink: (soort: 'incheck' | 'uitcheck' | 'slot') => void) {
  let [inTot, groetTot, groet] = [0, 0, ''];
  const inchecken: Handeling = {
    id: 'incheck', naam: 'Inchecken', gebaar: 'pakken',
    doe() {
      inTot = Date.now() + INGECHECKT_MS;
      klink('incheck');
      klink('slot');
    },
  };
  return {
    inchecken,
    isIn: () => Date.now() < inTot,
    neemFiets: () => void (inTot = 0),
    checkUit(sinds: number | undefined) {
      groet = sinds === undefined ? 'Je fiets is ingeleverd' : `Ingeleverd. Je had de fiets ${huurduur(Date.now() - sinds)}`;
      groetTot = Date.now() + GROET_MS;
      klink('uitcheck');
    },
    /** Net ingeleverd: dan staat dit er even in plaats van een knop. */
    groet: () => (Date.now() < groetTot ? groet : null),
  };
}
