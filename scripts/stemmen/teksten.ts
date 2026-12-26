import { createServer } from 'vite';
import type { Gezicht } from '../../src/lib/3d/wereld/typen.ts';

export interface Tekst {
  tekst: string;
  gezicht: Gezicht;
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

/** Per gesprek wat de ander zegt. */
export type Teksten = Map<string, Tekst[]>;

interface Inhoud {
  laadGesprekken: () => Promise<Gesprek[]>;
  laadUitwisselingen: () => Promise<readonly { id: string; regels: readonly string[] }[]>;
  laadLosseZinnen: () => Promise<readonly { tekst: string }[]>;
}

/** Zinnen met een invulplek veranderen steeds; die blijven tekst met babbelklanken. */
const vast = ({ tekst }: Tekst) => !tekst.includes('{');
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

/** Leest de gesprekken zoals de app dat doet, dus met dezelfde bestanden en verwijzingen. */
export async function laadTeksten(): Promise<Teksten> {
  const vite = await createServer({ server: { middlewareMode: true, watch: null, hmr: false, ws: false }, logLevel: 'error' });
  try {
    const bron = await vite.ssrLoadModule('/src/gesprekken/index.ts') as unknown as Inhoud;
    const zinnen = await vite.ssrLoadModule('/src/lib/gesprek/zinnen.ts');
    const vasteZinnen = [
      ...['WEIGERT', 'AFSCHEID', 'TREIN_KOMT'].flatMap((naam) => Object.values(zinnen[naam] as Record<string, readonly string[]>).flat()),
      ...['VERDER', 'WEERZIEN', 'WEERZIEN_ZONDER', 'IETS_ANDERS'].flatMap((naam) => zinnen[naam] as readonly string[]),
      zinnen.NIETS_ANDERS as string,
    ];
    return new Map([
      ...(await bron.laadGesprekken()).map((deel) => [deel.id, uitGesprek(deel)] as const),
      ...(await bron.laadUitwisselingen()).map(({ id, regels }) => [`samen-${id}`, regels.map(neutraal).filter(vast)] as const),
      ['los', (await bron.laadLosseZinnen()).map(({ tekst }) => neutraal(tekst)).filter(vast)],
      ['vast', vasteZinnen.map(neutraal).filter(vast)],
    ]);
  } finally {
    await vite.close();
  }
}
