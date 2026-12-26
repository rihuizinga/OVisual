import { geleden } from '../logica/klok.ts';
import type { Stand, Verslag } from '../typen.ts';
import { datum, veilig } from './onderdelen.ts';

const OUD_NA = 30;

const blokje = (kop: string, tekst: string, stijl = '') => `<div class="${stijl}"><h3>${kop}</h3><p>${veilig(tekst)}</p></div>`;

function velden({ doe, gelukt, lastig, nodig, straks }: Verslag): string {
  const delen: [string, string, string?][] = [
    ['Wat ik nu doe', doe],
    ['Wat is gelukt', gelukt],
    ['Waar ik tegenaan loop', lastig || 'Op dit moment loop ik nergens tegenaan.', lastig ? 'let-op' : ''],
    ['Wat ik nodig heb', nodig, 'let-op'],
    ['Wat ik hierna doe', straks],
  ];
  return delen
    .filter(([, tekst]) => tekst)
    .map(([kop, tekst, stijl]) => blokje(kop, tekst, stijl))
    .join('');
}

/**
 * De agent aan het woord, letterlijk, in twee delen: wat die nu doet en de rest. Daartussen staan de prioriteiten.
 * Vertelde de agent niets, dan staat dat er. `gelezen` is het moment waarop de kijker leest: een oude foto geeft
 * ook een oud verhaal.
 */
export function vertelling({ verslagen }: Stand, rol: string, moment: number, gelezen: number): { nu: string; rest: string } {
  const eigen = verslagen.filter((verslag) => verslag.rol === rol && Date.parse(verslag.tijd) <= moment).reverse();
  const [laatste, ...eerder] = eigen;
  if (!laatste) return { nu: '<div class="vertelt"><p>Heeft nog niets verteld.</p></div>', rest: '' };
  const oud = gelezen - Date.parse(laatste.tijd) > OUD_NA * 60_000;
  const lijst = eerder.slice(0, 20).map((verslag) => `<li><time>${datum(verslag.tijd)}</time>${velden(verslag)}</li>`);
  return {
    nu: `<div class="vertelt">${blokje('Wat ik nu doe', laatste.doe || 'Dat heb ik niet verteld.')}
      <p class="leeg">Verteld: ${geleden(laatste.tijd, gelezen)}.${oud ? ' <b>Dit kan verouderd zijn.</b>' : ''}</p></div>`,
    rest: `<div class="vertelt">${velden({ ...laatste, doe: '' })}</div>
      ${lijst.length ? `<details><summary>Eerder (${eerder.length})</summary><ul>${lijst.join('')}</ul></details>` : ''}`,
  };
}
