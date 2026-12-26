import { KLEREN, plaats, STOFFEN } from './figuren.ts';
import { KAST_BOVEN, tekst } from './maten.ts';
import { LAATJE_VOL, type Laatje } from './meet.ts';
import type { Toeval } from './toeval.ts';

const KAST = { x: 50, y: KAST_BOVEN, kolommen: 3, laatjeBreed: 320, laatjeHoog: 142 };
const OPENING = 58;
const SPEELRUIMTE = 24;

/** Elk bestand is een opgevouwen stapeltje; wat niet past, puilt eruit. */
function inhoudVan({ bestanden }: Laatje, breed: number, toeval: Toeval): { binnen: string; eruit: string } {
  const stuk = (breed - SPEELRUIMTE * 2) / LAATJE_VOL;
  const extra = Math.max(0, bestanden - LAATJE_VOL);
  const stapel = Array.from({ length: Math.min(bestanden, LAATJE_VOL) }, (_, i) => {
    const hoog = toeval(30, 44);
    const kleur = STOFFEN[i % STOFFEN.length];
    return `<rect x="${SPEELRUIMTE + i * stuk}" y="${OPENING - hoog}" width="${stuk - 2}" height="${hoog + 6}" rx="5" fill="${kleur}"/>`;
  });
  const teveel = Array.from({ length: extra }, (_, i) => {
    const kleren = KLEREN[i % KLEREN.length]!(STOFFEN[(i * 3) % STOFFEN.length]!);
    const x = SPEELRUIMTE + 24 + ((breed - SPEELRUIMTE * 2 - 48) * i) / Math.max(1, extra - 1);
    return plaats(kleren, x, OPENING - toeval(24, 40), toeval(-50, 50), 0.55);
  });
  return { binnen: stapel.join(''), eruit: teveel.join('') };
}

export function tekenKast(laatjes: Laatje[], toeval: Toeval): string {
  const { x, y, kolommen, laatjeBreed, laatjeHoog } = KAST;
  const rijen = Math.ceil(laatjes.length / kolommen);
  const [breed, hoog] = [kolommen * laatjeBreed + 20, rijen * laatjeHoog + 20];
  const delen = laatjes.map((laatje, i) => {
    const plek = `translate(${x + 10 + (i % kolommen) * laatjeBreed} ${y + 10 + Math.floor(i / kolommen) * laatjeHoog})`;
    const { binnen, eruit } = inhoudVan(laatje, laatjeBreed, toeval);
    const vol = laatje.bestanden > LAATJE_VOL;
    const stand = laatje.bestanden === 0 ? 'leeg' : `${laatje.bestanden}/${LAATJE_VOL}`;
    const standStijl = `text-anchor="end" fill="${vol ? '#c22f10' : '#5d6782'}" font-weight="${vol ? 700 : 500}"`;
    const front = `
      <rect x="6" y="6" width="${laatjeBreed - 12}" height="${OPENING}" fill="#5a3d25"/>${binnen}
      <rect x="4" y="${OPENING}" width="${laatjeBreed - 8}" height="${laatjeHoog - OPENING - 6}"
        rx="8" fill="#f8efe2" stroke="#c7a67e" stroke-width="3"/>
      ${tekst(laatje.naam, 22, OPENING + 48, 33, 'font-weight="700"')}
      ${tekst(stand, laatjeBreed - 20, OPENING + 47, 25, standStijl)}`;
    return { front: `<g transform="${plek}">${front}</g>`, eruit: `<g transform="${plek}">${eruit}</g>` };
  });
  return `
    <rect x="${x + 24}" y="${y + hoog - 6}" width="30" height="40" fill="#7a5433"/>
    <rect x="${x + breed - 54}" y="${y + hoog - 6}" width="30" height="40" fill="#7a5433"/>
    <rect x="${x}" y="${y}" width="${breed}" height="${hoog}" rx="12" fill="#a97a4c"/>
    ${delen.map(({ front }) => front).join('')}${delen.map(({ eruit }) => eruit).join('')}`;
}
