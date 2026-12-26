import { klokTijd } from '../logica/status.ts';
import type { Gebeurtenis } from '../typen.ts';
import { veilig, wie } from './onderdelen.ts';

const MAX_REGELS = 40;
const zin = ({ omschrijving }: Gebeurtenis) => omschrijving.split(':')[0]!;

/** De laatste handelingen, nieuwste boven. Dezelfde handeling achter elkaar wordt één regel met een aantal. */
export function dagboekregels(gebeurtenissen: Gebeurtenis[]): string {
  const groepen: Gebeurtenis[][] = [];
  for (let i = gebeurtenissen.length - 1; i >= 0 && groepen.length <= MAX_REGELS; i--) {
    const deze = gebeurtenissen[i]!;
    const vorige = groepen.at(-1)?.[0];
    if (vorige && vorige.rol === deze.rol && vorige.soort !== 'commit' && zin(vorige) === zin(deze)) groepen.at(-1)!.push(deze);
    else groepen.push([deze]);
  }
  return groepen
    .slice(0, MAX_REGELS)
    .map((groep) => {
      const [eerste] = groep;
      const fouten = groep.filter(({ status }) => status === 'fout').length;
      const tekst = groep.length === 1 ? eerste!.omschrijving : `${zin(eerste!)}, ${groep.length} keer`;
      const fout = fouten ? ' <em>gaf een fout</em>' : '';
      return `<li><time>${klokTijd(eerste!.tijd)}</time> <b>${veilig(wie(eerste!.rol))}</b> ${veilig(tekst)}${fout}</li>`;
    })
    .join('');
}

/** Code als tekst, nooit als opmaak. Bij een verschil krijgen nieuwe en oude regels ook een teken, niet alleen een kleur. */
export function codeblok(code: string, isVerschil: boolean): string {
  const soort = (regel: string) => (regel.startsWith('+') ? 'nieuw' : regel.startsWith('-') ? 'oud' : '');
  const regels = code
    .split('\n')
    .slice(0, 1500)
    .map((regel) => `<span class="${isVerschil ? soort(regel) : ''}">${veilig(regel) || ' '}</span>`);
  return `<pre tabindex="0">${regels.join('')}</pre>`;
}
