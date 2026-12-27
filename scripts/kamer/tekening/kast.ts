import { aantalCode, aantalVan } from '../logica/inkorten.ts';
import { LAATJE_VOL, laatjeVan } from '../laatjes.ts';
import { type Indeling, laatjePlek } from '../logica/indeling.ts';
import { type Laatje, ONBEKEND, type Probleem } from '../typen.ts';
import { KLEREN, plaats, STOFFEN } from './figuren.ts';
import { reeks, tekst } from './maten.ts';
import { maakToeval } from './toeval.ts';

const RAND = 18;

export interface Kastinhoud {
  laatjes: Laatje[];
  rommel: Probleem[];
  /** Bestanden waar op dit moment aan gewerkt wordt, met de kleur van de agent. */
  open: Map<string, string>;
  letter: number;
}

/** Elk codebestand is een boekje. Boeken waar nu aan gewerkt wordt, steken omhoog in de kleur van de agent. */
function boekjes({ boeken, volste }: Laatje, breed: number, opening: number, open: Map<string, string>): string {
  const code = boeken.filter(({ soort }) => soort === 'code');
  const stuk = Math.min(16, (breed - RAND * 2) / Math.max(1, code.length));
  // In een overvol laatje worden de boekjes heel dun, maar nooit dunner dan niets.
  const dik = Math.max(stuk - 1.5, stuk * 0.6);
  const toeval = maakToeval(code.length + 7);
  const rij = code.map(({ pad, regels }, i) => {
    const kleur = open.get(pad);
    const hoog = Math.min(opening - 6, 20 + Math.min(regels, 300) / 13 + toeval(0, 4)) + (kleur ? 12 : 0);
    const stijl = kleur ? ' class="gloeit" stroke="#fff" stroke-width="2.5"' : '';
    return `<rect x="${(RAND + i * stuk).toFixed(1)}" y="${(opening - hoog).toFixed(1)}" width="${dik.toFixed(1)}"
      height="${(hoog + 6).toFixed(1)}" rx="2.5" fill="${kleur ?? STOFFEN[i % STOFFEN.length]}"${stijl}/>`;
  });
  const nieuw = [...open]
    .filter(([pad]) => !boeken.some((boek) => boek.pad === pad))
    .slice(0, 8)
    .map(
      ([, kleur], i) =>
        `<rect class="gloeit" x="${breed - RAND - 14 - i * 17}" y="${opening - 46}" width="14" height="48" rx="2.5" fill="${kleur}"
      stroke="#fff" stroke-width="2.5"/>`,
    );
  const teveel = Array.from({ length: Math.max(0, volste - LAATJE_VOL) }, (_, i) =>
    plaats(
      KLEREN[i % KLEREN.length]!(STOFFEN[(i * 3) % STOFFEN.length]!),
      48 + ((i * 47) % (breed - 80)),
      opening - 26,
      toeval(-50, 50),
      0.4,
    ),
  );
  return rij.join('') + nieuw.join('') + teveel.join('');
}

const stof = (breed: number, y: number, aantal: number) =>
  `<g fill="#b3a894" opacity="0.8">${reeks(
    Math.min(aantal * 4, 14),
    (i) => `<ellipse cx="${26 + ((i * 53) % (breed - 50))}" cy="${y + ((i * 7) % 9)}" rx="${9 + (i % 3) * 4}" ry="4.5"/>`,
  )}</g>`;
const briefje = (x: number, y: number) => `<g transform="translate(${x} ${y}) rotate(6)">
  <rect width="30" height="30" fill="#fff27a" stroke="#d6c640" stroke-width="2"/>
      <path d="M6 10 h18 M6 18 h12" stroke="#8a7d1a" stroke-width="3"/></g>`;

function tekenLaatje(laatje: Laatje, inhoud: Kastinhoud, breed: number, hoog: number): string {
  const eigen = inhoud.rommel.filter(({ bestand, rol }) => rol === ONBEKEND && laatjeVan(bestand) === laatje.naam);
  const open = new Map([...inhoud.open].filter(([pad]) => laatjeVan(pad) === laatje.naam));
  const opening = hoog * 0.47;
  const vol = laatje.volste > LAATJE_VOL;
  const code = aantalCode(laatje);
  const aantal = code === 0 ? (open.size ? `+${open.size}` : 'leeg') : `${code}`;
  const label = [
    `Laatje ${laatje.naam}: ${code} bestanden`,
    open.size && `${open.size} in bewerking`,
    eigen.length && `${aantalVan(eigen)} aandachtspunten`,
  ]
    .filter(Boolean)
    .join(', ');
  const stofjes = eigen.filter(({ soort }) => soort === 'ongebruikt').length;
  // De naam wordt iets kleiner als hij anders tegen het aantal botst.
  const past = (breed - 30 - aantal.length * inhoud.letter * 0.58) / (laatje.naam.length * 0.62);
  const letter = Math.min(inhoud.letter, past);
  const basislijn = opening + (hoog - opening) / 2 + letter * 0.3;
  const stand = `text-anchor="end" fill="${vol ? '#b3260a' : '#56607c'}" font-weight="${vol ? 700 : 500}"`;
  return `<g class="laatje" data-laatje="${laatje.naam}" role="button" tabindex="0" aria-label="${label}">
    <rect x="4" y="5" width="${breed - 8}" height="${opening}" fill="#5a3d25"/>${boekjes(laatje, breed, opening, open)}
    <rect class="front" x="3" y="${opening}" width="${breed - 6}" height="${hoog - opening - 5}" rx="7"
      fill="${open.size ? '#fff6d1' : '#f8efe2'}" stroke="${open.size ? '#ffc917' : '#c7a67e'}" stroke-width="${open.size ? 5 : 3}"/>
    ${stofjes ? stof(breed, opening - 1, stofjes) : ''}
    ${eigen.some(({ soort }) => soort === 'todo') ? briefje(breed - 44, opening - 16) : ''}
    ${tekst(laatje.naam, 12, basislijn, letter, 'font-weight="700"')}
    ${tekst(aantal, breed - 12, basislijn, inhoud.letter * 0.9, stand)}</g>`;
}

export function tekenKast(indeling: Indeling, inhoud: Kastinhoud): string {
  const { x, y, kolommen, rijen, breed, hoog } = indeling.kast;
  const [b, h] = [kolommen * breed + 20, rijen * hoog + 20];
  const delen = inhoud.laatjes.map((laatje, i) => {
    const plek = laatjePlek(indeling, i);
    return `<g transform="translate(${plek.x} ${plek.y})">${tekenLaatje(laatje, inhoud, breed, hoog)}</g>`;
  });
  return `<path d="M${x + 40} ${y + h - 6} v44 M${x + b - 40} ${y + h - 6} v44" stroke="#7a5433" stroke-width="30"/>
    <rect x="${x}" y="${y}" width="${b}" height="${h}" rx="12" fill="#a97a4c"/>
    <rect x="${x - 8}" y="${y - 12}" width="${b + 16}" height="16" rx="6" fill="#8a5d38"/>${delen.join('')}`;
}
