import { type Hoofdcontrole, ONBEKEND, type Probleem, type Stand } from '../typen.ts';
import { aantalVan } from './inkorten.ts';
import { type Bordstatus, klokTijd, type Werkstand } from './status.ts';

/** Bovenaan wie iets van de eigenaar wil, dan wie werkt, dan wie stil is, dan wie klaar is, en wat uit staat onderaan. */
const RANG: Record<Bordstatus, number> = {
  'Vraag aan jou': 0,
  'Aan het werk': 1,
  'Op eigen computer': 1,
  'Werkt, lang geen verslag': 1,
  'Begint net': 1,
  'Wacht op aansluiting': 1,
  'Even stil': 2,
  Onbekend: 2,
  Klaar: 3,
  Beschikbaar: 3,
  Uit: 4,
};

export const opBordvolgorde = (standen: Werkstand[]): Werkstand[] =>
  standen.toSorted((a, b) => RANG[a.bord] - RANG[b.bord] || Date.parse(b.laatst) - Date.parse(a.laatst));

const dag = (moment: number) => new Date(moment).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });

/** Een kale tijd leest als vandaag. Is het van een andere dag, dan staat er dus de dag. */
export function tijdOpBord(tijd: string, moment: number): string {
  const toen = Date.parse(tijd);
  if (dag(toen) === dag(moment)) return klokTijd(tijd);
  const dagen = Math.round((Date.parse(dag(moment)) - Date.parse(dag(toen))) / 86_400_000);
  if (dagen === 1) return 'gisteren';
  return new Date(toen).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' }).replace('.', '');
}

const telling = (aantal: number, een: string, meer: string) => `${aantal} ${aantal === 1 ? een : meer}`;

function hoofdzin(kapot: number, github: Hoofdcontrole | null | undefined, moment: number): string {
  if (kapot > 0) return `Hoofdversie: ${telling(kapot, 'ding', 'dingen')} kapot`;
  if (!github || Date.parse(github.tijd) > moment) return 'Hoofdversie: geen verse controle';
  if (github.uitslag === 'loopt') return 'Hoofdversie: wordt nu nagekeken';
  const tijd = tijdOpBord(github.tijd, moment);
  return `Hoofdversie: ${github.uitslag === 'goed' ? 'goedgekeurd' : 'afgekeurd'} ${tijd.includes(':') ? `om ${tijd}` : tijd}`;
}

/** Twee zinnen: of de hoofdversie goed is volgens de laatste controle, en wat er nog op te ruimen valt. */
export function oordeel(problemen: Probleem[], github: Stand['github'], moment: number): [string, string] {
  const zeker = problemen.filter(({ ernst }) => ernst !== 'mogelijk');
  const hoofd = zeker.filter(({ rol }) => rol === ONBEKEND);
  const kapot = aantalVan(hoofd.filter(({ ernst }) => ernst === 'kritiek' || ernst === 'functioneel'));
  const [alles, vast] = [aantalVan(zeker), aantalVan(hoofd)];
  const lopend = alles - vast;
  const tweede = alles === 0 ? 'niets' : `${telling(alles, 'ding', 'dingen')}${lopend ? `, ${lopend} in lopend werk` : ''}`;
  return [hoofdzin(kapot, github, moment), `Op te ruimen: ${tweede}`];
}
