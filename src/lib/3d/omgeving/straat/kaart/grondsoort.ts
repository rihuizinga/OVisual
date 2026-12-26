import type { Vloersteen } from '../../../materiaal/soorten';
import type { Peil } from '../typen';

/** Kenmerken zoals de kaart ze noemt; wat ontbreekt is onbekend. */
export interface Kaartkenmerken {
  groep: 'weg' | 'eiland' | 'groen' | 'terrein' | 'water' | 'oever' | 'pand' | 'muur';
  functie?: string | null;
  voorkomen?: string | null;
  verfijnd?: string | null;
  /** Vierkante meters. */
  oppervlak: number;
}

const LAGE_WEG = /^(rijbaan|parkeervlak|fietspad|OV-baan|spoorbaan|overweg|baan voor)/;
const RIJDEN = /^(rijbaan|parkeervlak|OV-baan|woonerf)/;

/** Wat de kaart precies weet, per bestrating: eerst voor de rijbaan, dan voor de stoep. */
const BESTRATING: Record<string, [rijbaan: Vloersteen, stoep: Vloersteen]> = {
  'asfalt': ['asfalt', 'asfalt'],
  'cementbeton': ['stoeprand', 'stoeprand'],
  'beton element': ['stoeprand', 'stoeprand'],
  'gebakken klinkers': ['klinkerKeper', 'klinkerHalfsteens'],
  'betonstraatstenen': ['betonKeper', 'betonsteen'],
  'sierbestrating': ['klinkerBlok', 'natuursteen'],
  'tegels': ['stoeptegel', 'stoeptegel'],
  'grasklinkers': ['betonsteen', 'betonsteen'],
  'boomschors': ['beplanting', 'beplanting'],
  'grind': ['grind', 'grind'],
  'gravel': ['grind', 'grind'],
  'schelpen': ['grind', 'grind'],
  'puin': ['grind', 'grind'],
  'zand': ['zand', 'zand'],
  'kunststof': ['asfalt', 'asfalt'],
};

/** Weet de kaart alleen hoe hard het is, dan kiezen we wat daar het gewoonst is. */
function gewoon(voorkomen: string | null | undefined, rijdt: boolean): Vloersteen {
  if (voorkomen === 'gesloten verharding') return 'asfalt';
  if (voorkomen === 'half verhard') return 'grind';
  if (voorkomen === 'onverhard') return 'zand';
  return rijdt ? 'betonKeper' : 'stoeptegel';
}

function verharding({ functie, voorkomen, verfijnd }: Kaartkenmerken): Vloersteen {
  if (functie === 'spoorbaan') return 'ballast';
  if (functie === 'fietspad') {
    if (verfijnd === 'tegels') return 'fietstegel';
    if (verfijnd === 'asfalt' || (!verfijnd && voorkomen === 'gesloten verharding')) return 'fietspad';
  }
  const rijdt = RIJDEN.test(functie ?? '');
  const bekend = verfijnd ? BESTRATING[verfijnd] : undefined;
  return bekend ? bekend[rijdt ? 0 : 1] : gewoon(voorkomen, rijdt);
}

const KLEIN_PERK_M2 = 25;

function groen({ verfijnd, oppervlak }: Kaartkenmerken): Vloersteen {
  if (verfijnd?.startsWith('gras')) return 'gras';
  if (verfijnd) return 'beplanting';
  return oppervlak < KLEIN_PERK_M2 ? 'beplanting' : 'gras';
}

/** Welke vloer hoort bij dit stuk kaart, en ligt het hoog of laag? */
export function grondsoort(kenmerken: Kaartkenmerken): { soort: Vloersteen; peil: Peil } {
  const { groep, functie, voorkomen, verfijnd } = kenmerken;
  if (groep === 'pand') return { soort: 'stoeptegel', peil: 'voet' };
  if (groep === 'muur') return { soort: 'stoeprand', peil: 'hoog' };
  if (functie?.startsWith('greppel')) return { soort: 'gras', peil: 'hoog' };
  if (groep === 'water') return { soort: 'water', peil: 'water' };
  if (groep === 'oever') return { soort: 'gras', peil: 'hoog' };
  if (groep === 'groen' || voorkomen === 'groenvoorziening' || verfijnd === 'heesters') return { soort: groen(kenmerken), peil: 'hoog' };
  const laag = groep === 'weg' && LAGE_WEG.test(functie ?? '');
  return { soort: verharding(kenmerken), peil: laag ? 'laag' : 'hoog' };
}
