import { createServer } from 'vite';
import { EERSTE_SET, OM_EN_OM, ROEP, ROEPGESPREK, STEMMEN, type Bank } from '../../src/lib/3d/geluid/stem/bezetting.ts';
import { losseZin } from '../../src/lib/3d/geluid/stem/pak.ts';
import { OPNAMES } from '../../src/lib/3d/geluid/omroep/zinsdelen.ts';
import type { Gezicht } from '../../src/lib/3d/wereld/typen.ts';

export interface Tekst {
  tekst: string;
  gezicht: Gezicht;
}

/** Een zin met de stem die hem zegt. */
export interface Regel extends Tekst {
  bank: Bank;
  /** Wat de stem leest, als dat anders is dan hoe de zin heet. */
  zeg?: string;
}

/** Alleen wat hier nodig is van de types in `src/lib/gesprek`. */
interface Knoop {
  zegt: readonly string[];
  gezicht: Gezicht;
  keuzes: readonly { naar: string; reactie?: string }[];
  weerzien?: string;
}
interface Gesprek {
  id: string;
  knopen: Readonly<Record<string, Knoop>>;
}

/** Per bestand welke zinnen erin komen. */
export type Teksten = Map<string, Regel[]>;

interface Grapje {
  opzet: string;
  clou?: string;
}

/** Van een grapje spreken we opzet en clou los in, zodat het ertussen precies lang genoeg stil is. */
const uitGrapje = ({ opzet, clou }: Grapje): Regel[] =>
  [opzet, ...(clou ? [clou] : [])].map((tekst) => ({ ...neutraal(tekst), bank: 'laag' }));

interface Inhoud {
  laadOmroepgrapjes: () => Promise<readonly Grapje[]>;
  laadGesprekken: () => Promise<Gesprek[]>;
  laadUitwisselingen: () => Promise<readonly { id: string; regels: readonly string[] }[]>;
  laadLosseZinnen: () => Promise<readonly { tekst: string }[]>;
}

/** Zinnen met een invulplek veranderen steeds; die blijven tekst met babbelklanken. */
const vast = ({ tekst }: Tekst) => !tekst.includes('{');
const inStem = (bank: Bank) => (regel: Tekst): Regel => ({ ...regel, bank });
const neutraal = (tekst: string): Tekst => ({ tekst, gezicht: 'neutraal' });

export function uitGesprek({ knopen }: Gesprek): Tekst[] {
  const alles = Object.values(knopen).flatMap(({ zegt, gezicht, keuzes, weerzien }) => [
    ...zegt.map((tekst) => ({ tekst, gezicht })),
    // Een reactie klinkt terwijl het gezicht al bij de volgende knoop hoort.
    ...keuzes.flatMap(({ reactie, naar }) => (reactie ? [{ tekst: reactie, gezicht: knopen[naar]?.gezicht ?? gezicht }] : [])),
    ...(weerzien ? [neutraal(weerzien)] : []),
  ]);
  return [...new Map(alles.filter(vast).map((regel) => [regel.tekst, regel])).values()];
}

/** Wie een losse zin zegt, weten we niet vooraf; die zijn er dus in allebei de stemmen. */
const alsLosseZin = (tekst: string) =>
  [losseZin(tekst), (['laag', 'hoog'] as const).map((bank) => ({ ...neutraal(tekst), bank }))] as const;

/**
 * Alleen de gesprekken uit `EERSTE_SET`, alles tussen twee voorbijgangers, en losse zinnen.
 * Leest de gesprekken zoals de app dat doet, dus met dezelfde bestanden en verwijzingen. */
export async function laadTeksten(): Promise<Teksten> {
  const vite = await createServer({ server: { middlewareMode: true, watch: null, hmr: false, ws: false }, logLevel: 'error' });
  try {
    const bron = await vite.ssrLoadModule('/src/gesprekken/index.ts') as unknown as Inhoud;
    const { grapbestand } = await vite.ssrLoadModule('/src/lib/3d/geluid/omroep/grapjes.ts') as { grapbestand: (grapje: Grapje) => string };
    const zinnen = await vite.ssrLoadModule('/src/lib/gesprek/zinnen.ts');
    const vasteZinnen = [
      ...['WEIGERT', 'AFSCHEID', 'TREIN_KOMT'].flatMap((naam) => Object.values(zinnen[naam] as Record<string, readonly string[]>).flat()),
      ...['VERDER', 'WEERZIEN', 'WEERZIEN_ZONDER'].flatMap((naam) => zinnen[naam] as readonly string[]),
    ];
    return new Map([
      ['omroep', OPNAMES.map(({ naam, zeg }) => ({ ...neutraal(naam), bank: 'laag' as const, zeg }))] as const,
      ...(await bron.laadOmroepgrapjes()).map((grapje) => [grapbestand(grapje), uitGrapje(grapje)] as const),
      [ROEPGESPREK, [{ tekst: ROEP, gezicht: 'boos' as const, bank: 'laag' as const }]] as const,
      ...(await bron.laadGesprekken()).flatMap((deel) => {
        const stem = EERSTE_SET[deel.id];
        return stem ? [[deel.id, uitGesprek(deel).map(inStem(STEMMEN[stem].bank))] as const] : [];
      }),
      ...(await bron.laadUitwisselingen()).map(({ id, regels }) => [`samen-${id}`, regels.map((tekst, nr) => (
        { ...neutraal(tekst), bank: STEMMEN[OM_EN_OM[nr % 2]!].bank })).filter(vast)] as const),
      ...[...(await bron.laadLosseZinnen()).map(({ tekst }) => tekst), ...vasteZinnen]
        .filter((tekst) => vast(neutraal(tekst))).map(alsLosseZin),
    ]);
  } finally {
    await vite.close();
  }
}
