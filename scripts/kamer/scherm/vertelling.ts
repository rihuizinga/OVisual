import { geleden } from '../logica/klok.ts';
import { isKeurmeester } from '../logica/status.ts';
import type { Stand, Verslag } from '../typen.ts';
import { datum, veilig } from './onderdelen.ts';

const OUD_NA = 30;

const blokje = (kop: string, tekst: string, stijl = '') => `<div class="${stijl}"><h3>${kop}</h3><p>${veilig(tekst)}</p></div>`;

function velden({ doe, gelukt, lastig, nodig, straks, rol, voor }: Verslag): string {
  const delen: [string, string, string?][] = [
    ['Wat ik nu doe', doe],
    [isKeurmeester(rol) ? 'Wat ik vond' : 'Wat is gelukt', gelukt],
    ['Waar ik tegenaan loop', lastig || 'Op dit moment loop ik nergens tegenaan.', lastig ? 'let-op' : ''],
    voor === 'eigenaar' ? ['Vraag aan jou', nodig, 'let-op'] : ['Wil graag', nodig],
    ['Wat ik hierna doe', straks],
  ];
  return delen
    .filter(([, tekst]) => tekst)
    .map(([kop, tekst, stijl]) => blokje(kop, tekst, stijl))
    .join('');
}

/** Het laatste oordeel van een keurmeester, uit diens eigen verslag. */
function uitslag(nieuwsteEerst: Verslag[], gelezen: number): string {
  const laatste = nieuwsteEerst.find(({ gelukt }) => gelukt);
  if (!laatste) return blokje('Wat ik het laatst vond', 'Nog geen uitslag verteld.');
  return `${blokje('Wat ik het laatst vond', laatste.gelukt)}<p class="leeg">${geleden(laatste.tijd, gelezen)}</p>`;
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
  const keurt = isKeurmeester(rol);
  const overig = { ...laatste, doe: '', ...(keurt && { gelukt: '' }) };
  const lijst = eerder.slice(0, 20).map((verslag) => `<li><time>${datum(verslag.tijd)}</time>${velden(verslag)}</li>`);
  return {
    nu: `<div class="vertelt">${blokje('Wat ik nu doe', laatste.doe || 'Dat heb ik niet verteld.')}
      <p class="leeg">Verteld: ${geleden(laatste.tijd, gelezen)}.${oud ? ' <b>Dit kan verouderd zijn.</b>' : ''}</p></div>`,
    rest: `<div class="vertelt">${keurt ? uitslag(eigen, gelezen) : ''}${velden(overig)}</div>
      ${lijst.length ? `<details><summary>Eerder (${eerder.length})</summary><ul>${lijst.join('')}</ul></details>` : ''}`,
  };
}
