import { globSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { ESLint } from 'eslint';

export const MAX_FUNCTIE = 60;
export const MAX_BREEDTE = 140;
/** Zoveel bestanden in één map is nog overzichtelijk. */
export const LAATJE_VOL = 15;

export interface Laatje {
  naam: string;
  bestanden: number;
}

export interface Kamer {
  laatjes: Laatje[];
  /** Functies die te lang zijn: kleren op de vloer. */
  functies: { naam: string; regels: number }[];
  /** Regels die te breed zijn: proppen op de vloer. */
  breedteRegels: number;
}

const LAATJES: [string, string][] = [
  ['Zoeken', 'src/features/zoeken'],
  ['Reisadvies', 'src/features/reisadvies'],
  ['Reisdetails', 'src/features/reisdetails'],
  ['Instaphulp', 'src/features/instaphulp'],
  ['Vliegen', 'src/features/vliegen'],
  ['Wijzer', 'src/features/wijzer'],
  ['Livekaart', 'src/features/livekaart'],
  ['Plattegrond', 'src/features/plattegrond'],
  ['3D-station', 'src/features/station3d'],
  ['Meerijden', 'src/features/meerijden'],
  ['3D-delen', 'src/lib/3d'],
  ['Onderdelen', 'src/components'],
  ['Hulpjes', 'src/lib'],
  ['Server', 'server'],
];

const codeIn = (map: string) =>
  globSync(`${map}/**/*.{ts,tsx}`).filter((bestand) => !bestand.includes('.test.'));

/** Telt de volste map; netjes gesorteerde submappen maken een laatje dus niet voller. */
function volsteMap(map: string): number {
  const perMap = new Map<string, number>();
  for (const bestand of codeIn(map)) {
    if (map === 'src/lib' && bestand.startsWith('src/lib/3d')) continue;
    perMap.set(dirname(bestand), (perMap.get(dirname(bestand)) ?? 0) + 1);
  }
  return Math.max(0, ...perMap.values());
}

async function langeFuncties(): Promise<Kamer['functies']> {
  const eslint = new ESLint({
    overrideConfig: {
      rules: { 'max-lines-per-function': ['warn', { max: MAX_FUNCTIE, skipBlankLines: true, skipComments: true }] },
    },
  });
  const uitslag = await eslint.lintFiles(['src', 'server', 'scripts']);
  return uitslag
    .flatMap(({ messages }) => messages)
    .filter(({ ruleId }) => ruleId === 'max-lines-per-function')
    .map(({ message }) => ({
      naam: /'(.+?)'/.exec(message)?.[1] ?? 'functie',
      regels: Number(/\((\d+)\)/.exec(message)?.[1] ?? MAX_FUNCTIE),
    }))
    .sort((a, b) => b.regels - a.regels);
}

export async function meetKamer(): Promise<Kamer> {
  const regels = globSync('{src,server,scripts}/**/*.{ts,tsx}').flatMap((bestand) => readFileSync(bestand, 'utf8').split('\n'));
  return {
    laatjes: LAATJES.map(([naam, map]) => ({ naam, bestanden: volsteMap(map) })),
    functies: await langeFuncties(),
    breedteRegels: regels.filter((regel) => regel.length > MAX_BREEDTE).length,
  };
}
