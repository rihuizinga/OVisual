import { product } from './producten';

const DUUR = {
  malen: 2.5, zetten: 5, water: 4, melk: 4, opwarmen: 5, snijden: 5, frituren: 5, bakken: 5, beleggen: 3, koken: 5, opscheppen: 2.5,
  inpakken: 2.5, deksel: 1.5,
};
export type Bereidstap = keyof typeof DUUR;
export const STAPTEKST: Record<Bereidstap, string> = {
  malen: 'Bonen malen', zetten: 'Koffie zetten', water: 'Heet water', melk: 'Melk opschuimen',
  opwarmen: 'Opwarmen', snijden: 'Vlees snijden', frituren: 'Frituren',
  bakken: 'Bakken', beleggen: 'Beleggen', koken: 'Koken', opscheppen: 'Opscheppen', inpakken: 'Inpakken', deksel: 'Deksel erop',
};

const RECEPT: Record<string, Bereidstap[]> = {
  koffie: ['malen', 'zetten', 'deksel'], espresso: ['malen', 'zetten'], thee: ['water', 'deksel'],
  cappuccino: ['malen', 'zetten', 'melk', 'deksel'], latte: ['malen', 'melk', 'zetten', 'deksel'], warmechoco: ['melk', 'deksel'],
  'broodje-doner': ['snijden', 'inpakken'], durum: ['snijden', 'inpakken'], kapsalon: ['frituren', 'snijden', 'inpakken'],
  'broodje-falafel': ['frituren', 'inpakken'], friet: ['frituren', 'inpakken'],
  'burger-rund': ['bakken', 'beleggen', 'inpakken'], 'burger-kaas': ['bakken', 'beleggen', 'inpakken'],
  'burger-kip': ['frituren', 'beleggen', 'inpakken'], 'burger-plant': ['bakken', 'beleggen', 'inpakken'],
  'friet-burger': ['frituren', 'inpakken'], uienringen: ['frituren', 'inpakken'],
  ramen: ['koken', 'opscheppen', 'inpakken'], 'rijst-kip': ['frituren', 'opscheppen', 'inpakken'], 'rijst-zalm': ['opscheppen', 'inpakken'],
  gyoza: ['bakken', 'inpakken'], edamame: ['koken', 'inpakken'], misosoep: ['water', 'deksel'],
  'broodje-rookworst': ['opwarmen', 'beleggen', 'inpakken'], focaccia: ['beleggen', 'opwarmen', 'inpakken'],
};

/** Kaas of een appel hoeft alleen in papier; koffie en friet worden echt gemaakt. */
export const zegBezig = (producten: readonly string[]) =>
  `Je bestelling wordt ${producten.every((id) => stappenVan(id).every((stap) => stap === 'inpakken')) ? 'ingepakt' : 'gemaakt'}`;

/** Wat er te zien is terwijl je wacht. */
export function stappenVan(id: string): readonly Bereidstap[] {
  if (id.startsWith('pasta-')) return ['koken', 'opscheppen', 'inpakken'];
  return RECEPT[id] ?? (product(id).naam.startsWith('warm') ? ['opwarmen', 'inpakken'] : ['inpakken']);
}

export interface Bestelling {
  id: number;
  wie: string;
  product: string;
  /** Waar het gemaakt wordt: aan de balie of in de automaat. */
  van: string;
  /** Seconden bezig. */
  bezig: number;
}

/** Koffieapparaat of keuken: maakt bestellingen één voor één en zet ze klaar. */
export function maakBereiding() {
  let [wachtrij, klaar]: [Bestelling[], Bestelling[]] = [[], []];
  let volgend = 1;

  const duur = (id: string) => stappenVan(id).reduce((som, stap) => som + DUUR[stap], 0);

  return {
    bestel(wie: string, id: string, van = 'balie'): number {
      wachtrij = [...wachtrij, { id: volgend, wie, product: id, van, bezig: 0 }];
      return volgend++;
    },
    /** Waar het apparaat nu mee bezig is, en hoe ver die stap is, van 0 tot 1. */
    nu(): { bestelling: Bestelling; stap: Bereidstap; deel: number } | null {
      const bestelling = wachtrij[0];
      if (!bestelling) return null;
      let over = bestelling.bezig;
      for (const stap of stappenVan(bestelling.product)) {
        if (over < DUUR[stap]) return { bestelling, stap, deel: over / DUUR[stap] };
        over -= DUUR[stap];
      }
      return { bestelling, stap: stappenVan(bestelling.product).at(-1)!, deel: 1 };
    },
    klaar: () => klaar,
    voor: (wie: string) => klaar.filter((bestelling) => bestelling.wie === wie),
    /** Wat iemand nog krijgt, klaar of niet. */
    van: (wie: string) => [...klaar, ...wachtrij].filter((een) => een.wie === wie).map((een) => een.product),
    wacht: (wie: string) => wachtrij.some((bestelling) => bestelling.wie === wie),
    aantal: (wie: string, van: string) => [...klaar, ...wachtrij].filter((een) => een.wie === wie && een.van === van).length,
    /** Neemt een klare bestelling mee; geeft het product terug. */
    haalOp(id: number, wie: string): string | null {
      const bestelling = klaar.find((een) => een.id === id && een.wie === wie);
      if (!bestelling) return null;
      klaar = klaar.filter((een) => een !== bestelling);
      return bestelling.product;
    },
    /** Haalt alles van deze plek op, klaar of niet. */
    neemMee(wie: string, van: string): string[] {
      const mijn = (bestelling: Bestelling) => bestelling.wie === wie && bestelling.van === van;
      const mee = [...klaar, ...wachtrij].filter(mijn).map((bestelling) => bestelling.product);
      [klaar, wachtrij] = [klaar.filter((een) => !mijn(een)), wachtrij.filter((een) => !mijn(een))];
      return mee;
    },
    /** Iemand is weg: niet afmaken en opruimen. */
    vergeet(wie: string) {
      wachtrij = wachtrij.filter((bestelling) => bestelling.wie !== wie);
      klaar = klaar.filter((bestelling) => bestelling.wie !== wie);
    },
    tik(sec: number): boolean {
      const eerste = wachtrij[0];
      if (!eerste) return false;
      eerste.bezig += sec;
      if (eerste.bezig >= duur(eerste.product)) {
        wachtrij = wachtrij.slice(1);
        klaar = [...klaar, eerste];
      }
      return true;
    },
  };
}

export type Bereiding = ReturnType<typeof maakBereiding>;
