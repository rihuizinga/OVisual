import './computers.css';
import type { Computer } from '../../typen.ts';
import type { Computervak } from '../../logica/computers.ts';
import { type Drukte, DRUKTEWOORD, SAMEN } from '../../logica/drukte.ts';
import { geleden } from '../../logica/klok.ts';
import { rolnaam } from '../../tekening/rollen.ts';
import { blok, datum, lijst, veilig } from '../onderdelen.ts';
import type { Paneel } from '../panelen.ts';
import { uurlijn } from './uurlijn.ts';

const GB = 1024 ** 3;
const gb = (waarde: number) => (waarde / GB).toLocaleString('nl-NL', { maximumFractionDigits: waarde < 10 * GB ? 1 : 0 });

const UITLEG: Record<Drukte, string> = {
  rustig: 'Er is plek genoeg.',
  druk: 'Bijna alles is in gebruik.',
  overvol: 'Er is meer werk dan de computer aankan. Alles duurt daardoor langer.',
  stil: 'We weten nu niet hoe druk het is.',
  uit: 'Hij staat uit, of meldt zich al zo lang niet meer dat we dat denken.',
  leeg: '',
};

const balk = (deel: number) =>
  `<span class="meter" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, deel * 100)).toFixed(1)}%"></i></span>`;

/** Gebruikt van totaal, in woorden en als balk. */
const ruimte = ({ gebruikt, totaal }: Computer['geheugen']) =>
  `<p>${gb(gebruikt)} van ${gb(totaal)} GB in gebruik</p>${balk(totaal ? gebruikt / totaal : 0)}`;

function rekenkracht({ kernen, belasting }: Computer): string {
  const aantal = Math.round(belasting);
  return `<p>Deze computer heeft ${kernen} kernen: hij kan ${kernen} dingen echt tegelijk doen. In de laatste minuut wilden
    gemiddeld <b>${aantal} ${aantal === 1 ? 'programma' : 'programma’s'}</b> tegelijk rekenen.</p>`;
}

const NIET_GEMETEN = '<p class="leeg">Niet gemeten op deze computer.</p>';

function waarmee({ soorten }: Computer): string {
  // Een lege lijst betekent dat er niets te onderscheiden was, niet dat de computer niets deed.
  if (!soorten?.length) return NIET_GEMETEN;
  const vrij = Math.max(0, 1 - soorten.reduce((som, { deel }) => som + deel, 0));
  const regels = [...soorten, { naam: 'vrij', deel: vrij }].map(
    ({ naam, deel }) => `<span class="soort"><span>${veilig(naam)}</span><b>${Math.round(deel * 100)}%</b></span>${balk(deel)}`,
  );
  return `<p class="leeg">Deel van alle rekenkracht, op het moment van meten.</p>${lijst(regels, '')}`;
}

function wachtrij(rij: number | undefined): string {
  if (rij === undefined) return NIET_GEMETEN;
  if (rij === 0) return '<p>Niets, alles is aan de beurt.</p>';
  return `<p>${rij === 1 ? '1 controle wacht' : `${rij} controles wachten`} op de beurt.</p>`;
}

/** Alles in dit paneel is gemeten. Is er geen meting, dan staat dat er. */
export function computerPaneel({ naam, soort }: Computervak, computer: Computer | undefined, wie: string[], nu: number): Paneel {
  const kop = naam === SAMEN ? 'Gezamenlijke computer' : `Computer van ${rolnaam(naam)}`;
  const mensen = blok('Wie werkt hierop', `<p>${wie.map(veilig).join(', ') || 'Nu niemand.'}</p>`);
  if (!computer) return { kop, inhoud: `<p>Van deze computer is nog geen meting binnen.</p>${mensen}` };
  const stil =
    soort === 'stil' || soort === 'uit'
      ? `<p class="let-op">Niets gehoord sinds ${datum(computer.tijd)}. Hieronder staat de laatste meting.</p>`
      : '';
  return {
    kop,
    inhoud: `${stil}<p><b>${DRUKTEWOORD[soort]}.</b> ${UITLEG[soort]}</p>
      <p class="leeg">Gemeten op ${datum(computer.tijd)}, ${geleden(computer.tijd, nu)}.</p>${mensen}
      ${blok('Rekenkracht', rekenkracht(computer))}${blok('Waarmee', waarmee(computer))}
      ${blok('In de wachtrij', wachtrij(computer.rij))}
      ${blok('Het laatste uur', uurlijn(computer.uur ?? [], computer.kernen, nu))}
      ${blok('Geheugen', ruimte(computer.geheugen))}${blok('Schijf', ruimte(computer.schijf))}`,
  };
}
