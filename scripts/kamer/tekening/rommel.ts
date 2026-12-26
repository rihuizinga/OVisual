import { aantalVan } from '../logica/inkorten.ts';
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

function vloerplek(indeling: Indeling, { bestand, id }: Probleem): Plek {
  const toeval = maakToeval([...id].reduce((som, teken) => (som * 31 + teken.charCodeAt(0)) % 100_003, 7) + 1);
  toeval(0, 1);
  const laatje = LAATJES.findIndex(({ naam }) => naam === laatjeVan(bestand));
  const { x, y, b, h } = indeling.rommel;
  const midden = laatje < 0 ? x + b / 2 : laatjePlek(indeling, laatje).x + indeling.kast.breed / 2;
  return { x: Math.min(x + b, Math.max(x, midden + toeval(-120, 120))), y: y + toeval(0, h) };
}

/** `maat`: hoe groot de rommel is; het getal blijft altijd leesbaar. */
function maakStapel(groep: string, leden: Probleem[], plek: Plek, maat = 1): Hoop {
  const { soort } = leden[0]!;
  const aantal = aantalVan(leden);
  const breed = 22 + String(aantal).length * 16;
  const stuk = (n: number, x: number, y: number) => plaats(rommelstuk(soort, n), x * maat, y * maat, 0, maat);
  return {
    sleutel: groep,
    plek,
    problemen: leden,
    label: `Stapel van ${aantal} dezelfde dingen om op te ruimen`,
    tekening: `${stuk(1, -14, 0)}${stuk(2, 14, 2)}${stuk(3, 0, -18)}
      <rect x="${-breed / 2}" y="${-30 * maat - 20}" width="${breed}" height="36" rx="18" fill="#b3260a" stroke="#fff" stroke-width="3"/>
      <text y="${-30 * maat + 7}" font-size="26" font-weight="700" fill="#fff" text-anchor="middle">${aantal}</text>`,
  };
}

const enkel = (probleem: Probleem, plek: Plek, nummer: number, maat = 1): Hoop => ({
  sleutel: probleem.id,
  plek,
  problemen: [probleem],
  tekening: plaats(rommelstuk(probleem.soort, nummer), 0, 0, 0, maat),
  label: `${probleem.titel}, in ${probleem.bestand}`,
});

/** Rommel van een agent ligt naast diens bureau: per soort één stapeltje. */
function naastBureau({ bureaus, bureaubreedte, vorm }: Indeling, rol: string, soorten: [string, Probleem[]][]): Hoop[] {
  const { x, y } = bureaus[rol]!;
  const [kolommen, stapX, stapY, maat] = vorm === 'staand' ? [2, 84, 84, 0.78] : [1, 0, 66, 0.62];
  return soorten.map(([groep, leden], i) => {
    const plek = {
      x: x + bureaubreedte / 2 + (vorm === 'staand' ? 58 : 44) + (i % kolommen) * stapX,
      y: y + 4 + (i % kolommen) - Math.floor(i / kolommen) * stapY,
    };
    return aantalVan(leden) === 1 ? enkel(leden[0]!, plek, i, maat) : maakStapel(groep, leden, plek, maat);
  });
}

/** Elk object op de vloer hoort bij een echt gemeten probleem. Wat in de hoofdversie zit, ligt voor de kast. */
export function maakHopen(indeling: Indeling, problemen: Probleem[]): Hoop[] {
  const opVloer = problemen.filter(({ soort }) => OP_DE_VLOER.includes(soort));
  return [...Map.groupBy(opVloer, ({ rol }) => rol)].flatMap(([rol, eigen]) => {
    const soorten = [...Map.groupBy(eigen, ({ soort }) => `${soort}|${rol}`)];
    if (indeling.bureaus[rol]) return naastBureau(indeling, rol, soorten);
    return soorten.flatMap(([groep, leden]) => {
      const enkele = leden.filter(({ aantal }) => !aantal);
      const los = aantalVan(leden) > MAX_LOS ? enkele.slice(0, MAX_LOS - 1) : leden;
      const rest = leden.filter((probleem) => !los.includes(probleem));
      const hopen = los.map((probleem, i) => enkel(probleem, vloerplek(indeling, probleem), i));
      return rest.length ? [...hopen, maakStapel(groep, rest, vloerplek(indeling, rest[0]!))] : hopen;
    });
  });
}
