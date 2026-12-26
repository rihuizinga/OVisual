import type { Stand, Verslag } from '../typen.ts';
import { datum, veilig } from './onderdelen.ts';

const OUD_NA = 30;

export function geleden(tijd: string, moment: number): string {
  const minuten = Math.max(0, Math.round((moment - Date.parse(tijd)) / 60_000));
  if (minuten < 1) return 'net';
  if (minuten < 60) return `${minuten} ${minuten === 1 ? 'minuut' : 'minuten'} geleden`;
  const uren = Math.round(minuten / 60);
  return uren < 24 ? `${uren} uur geleden` : `op ${datum(tijd)}`;
}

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
    .map(([kop, tekst, stijl = '']) => `<div class="${stijl}"><h3>${kop}</h3><p>${veilig(tekst)}</p></div>`)
    .join('');
}

/** De agent aan het woord, letterlijk. Vertelde die niets, dan staat dat er. */
export function vertelling({ verslagen }: Stand, rol: string, moment: number): string {
  const eigen = verslagen.filter((verslag) => verslag.rol === rol && Date.parse(verslag.tijd) <= moment).reverse();
  const [laatste, ...eerder] = eigen;
  if (!laatste) return '<div class="vertelt"><p>Heeft nog niets verteld.</p></div>';
  const oud = moment - Date.parse(laatste.tijd) > OUD_NA * 60_000;
  const lijst = eerder.slice(0, 20).map((verslag) => `<li><time>${datum(verslag.tijd)}</time>${velden(verslag)}</li>`);
  return `<div class="vertelt">${velden(laatste)}
    <p class="leeg">Verteld: ${geleden(laatste.tijd, moment)}.${oud ? ' <b>Dit kan verouderd zijn.</b>' : ''}</p></div>
    ${lijst.length ? `<details><summary>Eerder (${eerder.length})</summary><ul>${lijst.join('')}</ul></details>` : ''}`;
}
