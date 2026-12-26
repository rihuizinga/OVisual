import { klokTijd } from '../logica/status.ts';
import { veilig } from '../tekening/maten.ts';
import { ONBEKEND, type Probleem, type Rommelsoort } from '../typen.ts';

export { veilig };

export const datum = (tijd: string) => {
  const dag = new Date(tijd).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' });
  return `${dag}, ${klokTijd(tijd)}`;
};
export const datumKort = (tijd: string) => {
  const dag = new Date(tijd).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' });
  return `${dag} ${klokTijd(tijd)}`;
};
export const lijst = (regels: string[], leeg: string) =>
  regels.length ? `<ul>${regels.map((regel) => `<li>${regel}</li>`).join('')}</ul>` : `<p class="leeg">${leeg}</p>`;
export const blok = (kop: string, inhoud: string) => `<section><h3>${kop}</h3>${inhoud}</section>`;
export const feiten = (paren: [string, string][]) =>
  `<dl>${paren.map(([naam, waarde]) => `<div><dt>${naam}</dt><dd>${veilig(waarde)}</dd></div>`).join('')}</dl>`;
export const pad = (bestand: string) => `<code>${veilig(bestand).replace(/\//g, '/<wbr>')}</code>`;
export const meer = (aantal: number, getoond: number) => (aantal > getoond ? `<p class="leeg">En nog ${aantal - getoond}.</p>` : '');
export const wie = (rol: string) => (rol === ONBEKEND ? 'Onbekend' : rol);

export const ROMMELNAAM: Record<Rommelsoort, string> = {
  functie: 'Kledingstuk: een te lange functie',
  regel: 'Prop papier: een te lange regel',
  map: 'Te vol laatje',
  toets: 'Kapotte lamp: een mislukte test',
  kring: 'Losse kabel: bestanden in een rondje',
  ongebruikt: 'Stof: misschien ongebruikt',
  type: 'Omgevallen boeken: een typefout',
  lint: 'Vlek: een afspraak niet gevolgd',
  todo: 'Plakbriefje: nog te doen',
  botsing: 'Geblokkeerde deur: samen in één bestand',
  dubbel: 'Dubbel boek: dezelfde code twee keer',
};

export const probleemKort = ({ titel, bestand, regel, ernst }: Probleem) =>
  `<b>${veilig(titel)}</b><br>${pad(bestand)}${regel ? `, regel ${regel}` : ''} <span class="ernst ${ernst.split(' ')[0]}">${ernst}
      </span>`;
