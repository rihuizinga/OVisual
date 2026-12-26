import type { Meting, Stand } from '../typen.ts';
import { datum } from './onderdelen.ts';

const [B, H, LINKS, RECHTS, BOVEN, ONDER] = [640, 220, 34, 14, 16, 28];

/** Stof telt niet mee: dat is alleen een vermoeden. */
const open = ({ aantallen }: Meting) =>
  Object.entries(aantallen).reduce((som, [soort, aantal]) => som + (soort === 'ongebruikt' || soort === 'botsing' ? 0 : aantal), 0);

function mooieTop(hoogste: number): number {
  return [4, 8, 12, 20, 40, 60, 100, 200, 400].find((top) => top >= hoogste) ?? Math.ceil(hoogste / 100) * 100;
}

const tests = ({ toetsen }: Meting) => (toetsen ? `${toetsen.geslaagd} geslaagd, ${toetsen.mislukt} mislukt` : 'onbekend');

function tekening(metingen: Meting[]): string {
  const top = mooieTop(Math.max(...metingen.map(open)));
  const x = (i: number) => LINKS + (i / Math.max(1, metingen.length - 1)) * (B - LINKS - RECHTS);
  const y = (waarde: number) => H - ONDER - (waarde / top) * (H - BOVEN - ONDER);
  const lijn = metingen.map((meting, i) => `${i ? `H${x(i).toFixed(1)} V` : `M${x(0)} `}${y(open(meting)).toFixed(1)}`).join(' ');
  const laatste = metingen.at(-1)!;
  const rasters = [0, top / 2, top]
    .map(
      (waarde) => `<path d="M${LINKS} ${y(waarde)} H${B - RECHTS}" stroke="#e4d6bd"/>
    <text x="${LINKS - 8}" y="${y(waarde) + 5}" text-anchor="end">${waarde}</text>`,
    )
    .join('');
  return `<svg viewBox="0 0 ${B} ${H}" tabindex="0" role="img" aria-label="Aantal open punten in de hoofdversie: nu ${open(laatste)}.">
    ${rasters}<path d="${lijn}" fill="none" stroke="#003082" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="${x(metingen.length - 1)}" cy="${y(open(laatste))}" r="5" fill="#003082" stroke="#fffaf0" stroke-width="2"/>
    <text x="${LINKS}" y="${H - 6}">${datum(metingen[0]!.tijd)}</text>
    <text x="${B - RECHTS}" y="${H - 6}" text-anchor="end">${datum(laatste.tijd)}</text>
    <g class="wijs" hidden><path stroke="#56607c" stroke-dasharray="3 3"/>
      <circle r="5" fill="#ffc917" stroke="#003082" stroke-width="2"/></g></svg>`;
}

/** Eén lijn: hoeveel er op te ruimen is in de hoofdversie. Elke stap is een echte meting. */
export function maakGrafiek(vak: HTMLElement) {
  let getekend = '';

  function wijs(metingen: Meting[], i: number): void {
    const meting = metingen[i]!;
    const svg = vak.querySelector('svg')!;
    const top = mooieTop(Math.max(...metingen.map(open)));
    const x = LINKS + (i / Math.max(1, metingen.length - 1)) * (B - LINKS - RECHTS);
    const groep = svg.querySelector('.wijs')!;
    groep.removeAttribute('hidden');
    groep.querySelector('path')!.setAttribute('d', `M${x} ${BOVEN} V${H - ONDER}`);
    groep.querySelector('circle')!.setAttribute('cx', String(x));
    groep.querySelector('circle')!.setAttribute('cy', String(H - ONDER - (open(meting) / top) * (H - BOVEN - ONDER)));
    vak.querySelector('output')!.textContent =
      `${datum(meting.tijd)}: ${open(meting)} op te ruimen. Tests: ${tests(meting)}.${meting.versie ? ' Achteraf nagemeten.' : ''}`;
  }

  return ({ geschiedenis, problemen }: Stand): void => {
    const metingen = geschiedenis.slice(-200);
    const kern = JSON.stringify([metingen.length, metingen.at(-1)]);
    if (kern === getekend || metingen.length === 0) return;
    getekend = kern;
    const rijen = metingen
      .slice(-40)
      .reverse()
      .map(
        (m) =>
          `<tr><td>${datum(m.tijd)}</td><td>${open(m)}</td><td>${m.versie ? 'niet gemeten' : m.bijAgents}</td><td>${tests(m)}</td></tr>`,
      );
    const opgelost = problemen.filter(({ opgelostOp, soort }) => opgelostOp && soort !== 'botsing').length;
    vak.innerHTML = `<p>Aantal dingen om op te ruimen in de hoofdversie, per meting. Lager is beter.
      ${opgelost} keer is een probleem aantoonbaar opgelost sinds deze kamer meet.</p>
      ${tekening(metingen)}<output></output>
      <details><summary>Bekijk als tabel</summary><div class="rol"><table>
        <thead><tr><th>Meting</th><th>Hoofdversie</th><th>Bij agents</th><th>Tests</th></tr>
      </thead><tbody>${rijen.join('')}</tbody></table></div></details>`;
    const svg = vak.querySelector('svg')!;
    let nu = metingen.length - 1;
    svg.addEventListener('pointermove', ({ clientX }) => {
      const { left, width } = svg.getBoundingClientRect();
      const deel = (((clientX - left) / width) * B - LINKS) / (B - LINKS - RECHTS);
      nu = Math.round(Math.min(1, Math.max(0, deel)) * (metingen.length - 1));
      wijs(metingen, nu);
    });
    svg.addEventListener('keydown', ({ key }) => {
      if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
      nu = Math.min(metingen.length - 1, Math.max(0, nu + (key === 'ArrowLeft' ? -1 : 1)));
      wijs(metingen, nu);
    });
  };
}
