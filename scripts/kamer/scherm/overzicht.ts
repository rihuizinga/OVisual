import { geleden } from '../logica/klok.ts';
import { naambord } from '../tekening/rollen.ts';
import type { Eigenaarswens, Overzicht, Wensenlijst, Wensstand } from '../typen.ts';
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

const WENSWOORD: Record<Wensstand, string> = {
  bezig: 'Bezig',
  getest: 'Klaar, wordt getest',
  samenvoegen: 'Klaar, wacht op samenvoegen',
  gepland: 'Gepland',
  online: 'Staat op de website',
};
const VOLGORDE = Object.keys(WENSWOORD) as Wensstand[];

const wensregel = ({ tekst, stand, rollen, uitleg }: Eigenaarswens) =>
  `<li><b>${veilig(tekst)}</b> <span class="status">${WENSWOORD[stand]}</span>
    ${uitleg ? `<br>${veilig(uitleg)}` : ''}<br>
      <small>${rollen.map((rol) => veilig(naambord(rol))).join(' en ') || 'Nog niemand'}</small></li>`;

/** Wat de eigenaar vroeg en hoe ver het is. Met `rol` alleen wat bij die agent hoort. */
export function wensenBlok(lijst: Wensenlijst | undefined, moment: number, gelezen: number, rol?: string): string {
  if (!lijst || Date.parse(lijst.tijd) > moment) return rol ? '' : '<p class="leeg">Nog niet bijgehouden.</p>';
  const wensen = lijst.wensen
    .filter(({ rollen }) => !rol || rollen.includes(rol))
    .sort((a, b) => VOLGORDE.indexOf(a.stand) - VOLGORDE.indexOf(b.stand));
  if (wensen.length === 0) return rol ? '' : '<p class="leeg">Geen wensen.</p>';
  const regels = `<ul>${wensen.map(wensregel).join('')}</ul>`;
  if (rol) return `<h3>Hier vroeg jij om</h3>${regels}`;
  return `${regels}<p class="leeg">Bijgewerkt op ${datum(lijst.tijd)}, ${geleden(lijst.tijd, gelezen)}.</p>`;
}
