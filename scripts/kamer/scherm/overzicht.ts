import { geleden } from '../logica/klok.ts';
import type { Overzicht } from '../typen.ts';
import { datum, veilig } from './onderdelen.ts';

function regel(tekst: string): string {
  const kop = /^#{1,4}\s+(.+)$/.exec(tekst);
  if (kop) return `<h3>${veilig(kop[1]!)}</h3>`;
  const punt = /^(?:[-•]|\d+[.)])\s+(.+)$/.exec(tekst);
  return `<p${punt ? ' class="punt"' : ''}>${veilig(punt?.[1] ?? tekst)}</p>`;
}

/** Wat de scrummaster over het geheel zegt, met de tijd erbij. Op een ouder moment was dit er nog niet. */
export function overzichtBlok(overzicht: Overzicht | undefined, moment: number, gelezen: number): string {
  if (!overzicht || Date.parse(overzicht.tijd) > moment) return '';
  return `<div class="vertelt"><h3>De stand volgens de scrummaster</h3>${overzicht.regels.map(regel).join('')}
    <p class="leeg">Bijgewerkt op ${datum(overzicht.tijd)}, ${geleden(overzicht.tijd, gelezen)}.</p></div>`;
}
