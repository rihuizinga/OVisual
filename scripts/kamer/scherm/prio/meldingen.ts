import type { Melding } from './opslag.ts';
import { knop, maak } from './regel.ts';

function zin(stand: Melding, naam: string): string {
  if (stand === 'bezig') return 'Bezig met opslaan…';
  if (stand === 'bewaard') return `Opgeslagen, ${naam} ziet dit bij de volgende stap.`;
  return stand === 'mislukt' ? 'Niet opgeslagen, probeer opnieuw.' : '';
}

/** De regel onder de lijst: is het bewaard, en kan iets nog terug? Zegt alleen wat echt gebeurd is. */
export function maakMelding(naam: string, zetTerug: () => void, opnieuw: () => void) {
  const vak = maak('p', 'melding');
  vak.setAttribute('role', 'status');
  let getoond = '';

  function teken(stand: Melding, weggehaald: string | undefined): void {
    const soort = `${stand}|${weggehaald}`;
    if (soort === getoond) return;
    getoond = soort;
    const hadAandacht = vak.contains(document.activeElement);
    vak.classList.toggle('mis', stand === 'mislukt');
    const tekst = `${weggehaald ? `"${weggehaald}" is weg. ` : ''}${zin(stand, naam)}`;
    vak.replaceChildren(...(tekst ? [tekst] : []));
    if (weggehaald) vak.append(' ', knop('', 'Zet terug', 'Zet de wens terug', zetTerug));
    if (stand === 'mislukt') vak.append(' ', knop('', 'Probeer opnieuw', 'Probeer opnieuw op te slaan', opnieuw));
    if (hadAandacht) vak.querySelector('button')?.focus({ preventScroll: true });
  }
  return { vak, teken, richt: () => vak.querySelector('button')?.focus({ preventScroll: true }) };
}
