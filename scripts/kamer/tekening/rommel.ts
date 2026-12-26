import { laatjeVan, LAATJES } from '../laatjes.ts';
import { type Indeling, laatjePlek, type Plek } from '../logica/indeling.ts';
import type { Probleem, Rommelsoort } from '../typen.ts';
import { KLEREN, plaats, prop, STOFFEN } from './figuren.ts';
import { maakToeval } from './toeval.ts';

/** Meer dan dit per soort en plek wordt één stapel met een getal; anders zie je de vloer niet meer. */
const MAX_LOS = 4;
const RAND = 'stroke="#2a211a" stroke-opacity="0.3" stroke-width="2.5"';

const kledingstuk = (nummer: number) => plaats(KLEREN[nummer % KLEREN.length]!(STOFFEN[nummer % STOFFEN.length]!), 0, 0, 0, 0.62);

/** Hoe een soort probleem eruitziet. */
const STUKKEN: Record<Rommelsoort, string> = {
  functie: '',
  regel: plaats(prop, 0, 0, 0, 1.25),
  kring: `<path d="M-46 6 q18-34 34-6 t30-4 t30 4" fill="none" stroke="#20242e" stroke-width="7" stroke-linecap="round"/>
    <rect x="44" y="-6" width="20" height="14" rx="3" fill="#e4572e"/>`,
  type: `<g ${RAND}><rect x="-46" y="-2" width="60" height="16" rx="3" fill="#e4572e"/>
    <rect x="-20" y="-20" width="60" height="16" rx="3" fill="#3f7fd6" transform="rotate(-24)"/>
    <rect x="6" y="-4" width="50" height="16" rx="3" fill="#4fa678" transform="rotate(16)"/></g>`,
  dubbel: `<g ${RAND}><path d="M-34-22 h36 v44 h-36Z M-6-14 h36 v44 h-36Z" fill="#b55fa8"/></g>
    <path d="M2-2 h20 M2 8 h14" stroke="#fff" stroke-width="3"/>`,
  lint: `<path d="M-30 4 q-8-22 16-18 q10-14 26-4 q24 0 16 18 q-6 14-28 9 q-22 8-30-5Z" fill="#8c95a8" opacity="0.8"/>
    <path d="M-12-1 h24 M-7 6 h16" stroke="#fff" stroke-width="3"/>`,
  todo: `<rect x="-20" y="-20" width="40" height="40" fill="#fff27a" stroke="#d6c640" stroke-width="2.5"/>
    <path d="M-12-8 h24 M-12 2 h16" stroke="#8a7d1a" stroke-width="4"/>`,
  ongebruikt: '<g fill="#b3a894"><circle cx="-14" cy="4" r="13"/><circle cx="4" cy="-4" r="16"/><circle cx="20" cy="5" r="11"/></g>',
  toets: `<circle cy="-4" r="17" fill="#6d7688"/><rect x="-8" y="10" width="16" height="12" rx="3" fill="#3d4654"/>
    <path d="M-6-12 l6 8 -5 3 7 9" fill="none" stroke="#fff" stroke-width="3"/>`,
  botsing: '<path d="M-34-8 L34 8 M-34 10 L34-10" stroke="#c08a55" stroke-width="12"/>',
  map: `<rect x="-26" y="-2" width="52" height="24" rx="4" fill="#a97a4c"/>
    <path d="M-20-2 v-16 h10 v16 M-6-2 v-22 h10 v22 M8-2 v-14 h10 v14" fill="#e4572e"/>`,
};
export const rommelstuk = (soort: Rommelsoort, nummer = 0) => (soort === 'functie' ? kledingstuk(nummer) : STUKKEN[soort]);

export interface Hoop {
  sleutel: string;
  plek: Plek;
  problemen: Probleem[];
  tekening: string;
  label: string;
}

/** Deze soorten liggen op de vloer. De rest zie je in de lamp, de deur of de kast. */
const OP_DE_VLOER: Rommelsoort[] = ['type', 'functie', 'kring', 'dubbel', 'lint', 'regel'];

function vloerplek(indeling: Indeling, { rol, bestand, id }: Probleem, nummer: number): Plek {
  const toeval = maakToeval([...id].reduce((som, teken) => (som * 31 + teken.charCodeAt(0)) % 100_003, 7) + 1);
  toeval(0, 1);
  const bureau = indeling.bureaus[rol];
  if (bureau) return { x: bureau.x - 100 + (nummer % 5) * 50 + toeval(-8, 8), y: bureau.y + toeval(4, 18) };
  const laatje = LAATJES.findIndex(({ naam }) => naam === laatjeVan(bestand));
  const { x, y, b, h } = indeling.rommel;
  const midden = laatje < 0 ? x + b / 2 : laatjePlek(indeling, laatje).x + indeling.kast.breed / 2;
  return { x: Math.min(x + b, Math.max(x, midden + toeval(-120, 120))), y: y + toeval(0, h) };
}

function maakStapel(indeling: Indeling, groep: string, leden: Probleem[], nummer: number): Hoop {
  const eerste = leden[0]!;
  const stuk = (n: number, x: number, y: number) => plaats(rommelstuk(eerste.soort, n), x, y);
  return {
    sleutel: groep,
    plek: vloerplek(indeling, eerste, nummer),
    problemen: leden,
    label: `Stapel: nog ${leden.length} van dezelfde soort`,
    tekening: `${stuk(1, -16, 0)}${stuk(2, 16, 2)}${stuk(3, 0, -18)}
      <circle cx="34" cy="-26" r="25" fill="#b3260a" stroke="#fff" stroke-width="4"/>
      <text x="34" y="-15" font-size="31" font-weight="700" fill="#fff" text-anchor="middle">${leden.length}</text>`,
  };
}

/** Elk object op de vloer hoort bij een echt gemeten probleem. Wat van een agent is, ligt bij diens bureau. */
export function maakHopen(indeling: Indeling, problemen: Probleem[]): Hoop[] {
  const groepen = Map.groupBy(
    problemen.filter(({ soort }) => OP_DE_VLOER.includes(soort)),
    ({ soort, rol }) => `${soort}|${rol}`,
  );
  return [...groepen].flatMap(([groep, leden]) => {
    const los = leden.length > MAX_LOS ? leden.slice(0, MAX_LOS - 1) : leden;
    const hopen = los.map((probleem, i): Hoop => ({
      sleutel: probleem.id,
      plek: vloerplek(indeling, probleem, i),
      problemen: [probleem],
      tekening: rommelstuk(probleem.soort, i),
      label: `${probleem.titel}, in ${probleem.bestand}`,
    }));
    const rest = leden.slice(los.length);
    return rest.length ? [...hopen, maakStapel(indeling, groep, rest, los.length)] : hopen;
  });
}
