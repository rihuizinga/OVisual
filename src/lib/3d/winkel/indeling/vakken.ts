import { PRODUCTEN, type Product, type Schapsoort } from '@/lib/winkel/producten';
import { DEUR_M } from './zetter';
import { inWinkel, staVoor } from './stelsel';
import type { Deurplek, Meubel, Vakplek } from './typen';

/** Hoe de planken in een meubel liggen, gemeten vanaf de vloer en vanaf de achterkant. */
interface Planken {
  hoogtes: readonly number[];
  /** Breedte van één stuk plank. */
  vak: number;
  /** Zo ver naar voren staat de voorste rij. */
  voor: number;
  /** Afstand tot waar je staat, vanaf de achterkant. */
  sta: number;
  /** Producten per stuk plank. */
  soorten: number;
  /** Elke hogere plank ligt zoveel verder naar achteren, als een trapje. */
  terug?: number;
  /** Wat er op elke plank ligt, van onder naar boven; anders verschilt het per stuk plank. */
  lagen?: readonly Schapsoort[];
  /** Onderkant van het dak, als dat er is: hoger past er niets op de bovenste plank. */
  dak?: number;
  /** Vanaf deze plank liggen er liefst rode en oranje verpakkingen, zodat het schap van ver al opvalt. */
  warm?: number;
}

const reeks = (van: number, tot: number, stap: number) =>
  Array.from({ length: Math.max(1, Math.floor((tot - van) / stap + 1.001)) }, (_, i) => van + i * stap);

export const LUIK_M = 0.3;

/** Verdeelt de breedte in gelijke stukken van ongeveer `m` meter. */
const stukken = (breed: number, m = 1) => breed / Math.max(1, Math.round(breed / m));

/** Lage dingen, zoals broodjes en fruit, liggen op planken die dichter op elkaar zitten. */
function plankafstand(inhoud: readonly Schapsoort[] = []): number {
  // Een tijdschrift staat rechtop.
  if (inhoud.includes('lezen')) return 0.325;
  if (inhoud.every((soort) => soort === 'brood' || soort === 'fruit' || soort === 'vers' || soort === 'sushi')) return 0.205;
  return inhoud.every((soort) => soort !== 'cadeau' && soort !== 'drinken') ? 0.245 : 0.29;
}

export function plankenVan({ soort, breed, diep, hoog, inhoud }: Meubel): Planken | null {
  switch (soort) {
    case 'koeling':
      return { hoogtes: reeks(0.3, 1.75, plankafstand(inhoud)), vak: DEUR_M, voor: diep - 0.17, sta: diep + 0.72, soorten: 2 };
    case 'koelwand':
      return {
        hoogtes: [0.46, 0.77, 1.08, 1.36, 1.63, 1.9], lagen: ['drinken', 'drinken', 'fruit', 'vers', 'vers', 'snack'], warm: 3,
        vak: stukken(breed), voor: diep - 0.14, sta: diep + 0.48, soorten: 3,
      };
    case 'schap':
      return {
        hoogtes: reeks(0.14, hoog - 0.22, plankafstand(inhoud)), vak: stukken(breed), voor: diep - 0.09, sta: diep + 0.48, soorten: 3,
        dak: hoog - 0.03,
      };
    case 'rek':
      return { hoogtes: [0.3, 0.78, 1.26], vak: stukken(breed), voor: 0.2, sta: diep + 0.48, soorten: 2 };
    case 'fruit':
      return { hoogtes: [0.7, 0.86], terug: 0.24, vak: stukken(breed, 0.6), voor: diep - 0.1, sta: diep + 0.45, soorten: 1 };
    case 'toonbank':
      return { hoogtes: [0.2, 0.46, 0.72], vak: stukken(breed), voor: diep + 0.02, sta: diep + 0.5, soorten: 3 };
    case 'vitrine':
      return { hoogtes: [0.62, 0.92], vak: stukken(breed, 0.7), voor: diep - 0.16, sta: diep + 0.45, soorten: 2 };
    case 'achterwand':
      return { hoogtes: reeks(1.1, hoog - 0.4, 0.36), vak: stukken(breed), voor: diep - 0.1, sta: diep + 0.45, soorten: 2 };
    case 'luikwand':
      return { hoogtes: reeks(0.95, 1.85, 0.3), vak: LUIK_M, voor: diep - 0.14, sta: diep + 0.55, soorten: 1 };
    default:
      return null;
  }
}

/** Om de beurt, zodat elke winkel elk product heeft voordat er iets dubbel ligt. */
export function maakVoorraadlijst(toeval: () => number) {
  const beurten = new Map<Schapsoort, Product[]>();
  return (soort: Schapsoort, past: (product: Product) => boolean): Product | null => {
    const rij = beurten.get(soort) ?? PRODUCTEN.filter(({ schap }) => schap === soort);
    // Een enkele keer iets eerder aan de beurt, dan is niet elke winkel gelijk.
    const van = rij.findIndex((product, i) => past(product) && (i > 2 || toeval() < 0.75));
    const welke = van >= 0 ? van : rij.findIndex(past);
    if (welke < 0) return null;
    const gekozen = rij[welke]!;
    beurten.set(soort, [...rij.filter((product) => product !== gekozen), gekozen]);
    return gekozen;
  };
}

const TUSSEN_M = 0.01;
const isKoel = ({ soort }: Meubel) => soort === 'koeling' || soort === 'koelwand';

interface Plankdeel {
  id: string;
  links: number;
  /** Zoveel naast elkaar. */
  los: number;
  breed: number;
  hoogte: number;
  laag: number;
  /** Vrije hoogte boven de plank. */
  ruimte: number;
}

/** Lage dingen liggen op elkaar: repen in een stapel, broodjes en fruit in twee lagen. */
function stapelhoogte({ soort }: Meubel, { maat: [, ph], vorm }: Product, ruimte: number): number {
  if (ph > 0.09 || soort === 'luikwand') return 1;
  const rond = vorm === 'bol' || vorm === 'broodje' || vorm === 'banaan';
  // Zacht gebak plet je niet: hooguit twee op elkaar.
  if (vorm === 'croissant' || vorm === 'donut' || vorm === 'flap') return Math.max(1, Math.min(2, Math.floor(ruimte / ph)));
  return Math.max(1, Math.min(rond ? 3 : 5, Math.floor(ruimte / ph)));
}

function maakVak(meubel: Meubel, planken: Planken, product: Product, deel: Plankdeel): Vakplek {
  const { maat: [pb, , pd] } = product;
  const { id, links, breed, hoogte, laag, los } = deel;
  const stap = Math.min(pb * 1.6, breed / los);
  const lagen = stapelhoogte(meubel, product, deel.ruimte);
  const midden = links + breed / 2;
  const voor = planken.voor - laag * (planken.terug ?? 0) - Math.max(0, pd / 2 - 0.05);
  const diepte = meubel.soort === 'luikwand' || pd < 0.02 ? 0.06 : Math.min(pd + 0.012, Math.max(0.05, voor - pd / 2 - 0.02));
  const plek = (rechts: number, naarVoren: number, y: number) => {
    const [x, z] = inWinkel(meubel, rechts, naarVoren);
    return [x, y, z] as const;
  };
  const [vx, , vz] = plek(0, voor, 0);
  const [ax, , az] = plek(0, voor - diepte, 0);
  const rand = planken.voor - laag * (planken.terug ?? 0) + 0.055;
  // Bij een koeling sta je voor het midden van de deur, ver genoeg om die open te laten zwaaien.
  const deurmidden = (Math.floor((midden + meubel.breed / 2) / DEUR_M) + 0.5) * DEUR_M - meubel.breed / 2;
  const sta = meubel.soort === 'koeling' ? deurmidden : midden;
  // De bovenste laag eerst, want daar pak je van. Ronde dingen liggen in de kuiltjes van de laag eronder.
  const voorste = Array.from({ length: lagen }, (_, k) => lagen - 1 - k).flatMap((op) => {
    const aantal = product.vorm === 'bol' && op > 0 ? Math.max(1, los - 1) : los;
    const hoger = op * product.maat[1] * (product.vorm === 'doos' ? 1 : 0.82);
    return Array.from({ length: aantal }, (_, i) => plek(midden + (i - (aantal - 1) / 2) * stap, voor, hoogte + hoger));
  });
  return {
    id, product: product.id, deur: null, ruimte: voorste.length * 2, hoek: meubel.hoek, koel: isKoel(meubel),
    voor: voorste,
    achter: [ax - vx, az - vz], kaartje: plek(midden, rand, hoogte - 0.022), sta: staVoor(meubel, sta, planken.sta),
    ...((meubel.soort === 'achterwand' || meubel.soort === 'vitrine') && { achterBalie: true }),
  };
}

interface Keuze {
  product: Product;
  los: number;
}

/** Kiest wat er naast elkaar op één stuk plank komt, en hoeveel van elk, tot de plank vol is. */
function vulPlank(breed: number, soorten: number, kies: (past: (product: Product) => boolean) => Product | null, ruimte: number) {
  const keuzes: Keuze[] = [];
  let over = breed;
  for (let i = 0; i < soorten && over > 0.07; i++) {
    const [deel, rest] = [over / (soorten - i), over];
    const product = kies(({ maat }) => maat[1] <= ruimte && maat[0] <= deel);
    if (!product) continue;
    const eigen = product.maat[0] + TUSSEN_M;
    const los = Math.max(1, Math.min(Math.round(deel / eigen), Math.floor((rest + TUSSEN_M) / eigen)));
    keuzes.push({ product, los });
    over -= los * eigen;
  }
  // Wat er overblijft verdelen we, zodat er geen kale stukken zijn.
  const rek = breed / Math.max(0.01, breed - over);
  return keuzes.map(({ product, los }) => ({ product, los, breed: los * (product.maat[0] + TUSSEN_M) * rek }));
}

/** Een verpakking van rood tot oranjegeel, niet te donker of te flets. */
function isWarm({ tint: [, etiket] }: Product): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(etiket.slice(i, i + 2), 16)) as [number, number, number];
  return r > 190 && r - b > 90 && r - g > 50;
}

/** Vult een meubel plank voor plank; stukken naast elkaar krijgen elk hun eigen soort. */
export function vulMeubel(meubel: Meubel, kies: ReturnType<typeof maakVoorraadlijst>): Vakplek[] {
  const planken = plankenVan(meubel);
  const { inhoud } = meubel;
  if (!planken || !inhoud) return [];
  const [aantal, vakken] = [Math.max(1, Math.floor(meubel.breed / planken.vak + 0.01)), [] as Vakplek[]];
  const links = -(aantal * planken.vak) / 2;
  for (let stuk = 0; stuk < aantal; stuk++) {
    planken.hoogtes.forEach((hoogte, laag) => {
      const soort = planken.lagen?.[laag] ?? inhoud[Math.floor((stuk * inhoud.length) / aantal)]!;
      const dak = Math.min(hoogte + 0.285, planken.dak ?? Infinity);
      const ruimte = laag + 1 < planken.hoogtes.length ? planken.hoogtes[laag + 1]! - hoogte - 0.035 : dak - hoogte;
      const marge = meubel.soort === 'luikwand' ? 0.02 : 0.03;
      const pakEen = (past: (product: Product) => boolean) =>
        (laag >= (planken.warm ?? Infinity) ? kies(soort, (product) => past(product) && isWarm(product)) : null)
        ?? kies(soort, past) ?? inhoud.map((ander) => kies(ander, past)).find(Boolean) ?? null;
      let x = links + stuk * planken.vak + marge;
      vulPlank(planken.vak - marge * 2, planken.soorten, pakEen, ruimte).forEach(({ product, los, breed }, i) => {
        const een = meubel.soort === 'luikwand' ? 1 : los;
        const id = `${meubel.id}-${stuk}-${laag}-${i}`;
        vakken.push(maakVak(meubel, planken, product, { id, links: x, breed, los: een, hoogte, laag, ruimte }));
        x += breed;
      });
    });
  }
  return vakken;
}

/** Glazen deuren voor een koeling, of luikjes in de muur; de vakken erachter horen erbij. */
export function hangDeuren(meubel: Meubel, vakken: readonly Vakplek[]): { vakken: Vakplek[]; deuren: Deurplek[] } {
  const { soort, breed, diep, id } = meubel;
  if (soort === 'luikwand') {
    const deuren = vakken.map((vak): Deurplek => {
      const [x, z] = [vak.kaartje[0], vak.kaartje[2]];
      const [dx, dz] = inWinkel({ x: 0, z: 0, hoek: meubel.hoek }, -LUIK_M / 2 + 0.02, 0.085);
      const maat = { breed: LUIK_M - 0.04, hoog: 0.24, kant: 1 } as const;
      return { id: `luik-${vak.id}`, x: x + dx, y: vak.voor[0]![1] - 0.02, z: z + dz, hoek: vak.hoek, sta: vak.sta, ...maat };
    });
    return { deuren, vakken: vakken.map((vak, i) => ({ ...vak, deur: deuren[i]!.id, luik: true })) };
  }
  if (soort !== 'koeling') return { vakken: [...vakken], deuren: [] };
  const aantal = Math.round(breed / DEUR_M);
  const deuren = Array.from({ length: aantal }, (_, i): Deurplek => {
    // Deuren openen per paar van elkaar af, zoals in een echte koelwand.
    const kant = i % 2 === 0 ? 1 : -1;
    const midden = -breed / 2 + (i + 0.5) * DEUR_M;
    const [x, z] = inWinkel(meubel, midden - (kant * DEUR_M) / 2, diep);
    const sta = staVoor(meubel, midden, diep + 0.72);
    return { id: `${id}-deur-${i}`, x, y: 0.2, z, hoek: meubel.hoek, breed: DEUR_M - 0.012, hoog: 1.82, kant, sta };
  });
  return { deuren, vakken: vakken.map((vak) => ({ ...vak, deur: deuren[Number(vak.id.slice(id.length + 1).split('-')[0])]!.id })) };
}
