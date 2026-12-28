import type { RustigeNavigatie, Straatstuk } from '../../navigatie';
import type { Plaats } from '../typen';

/** Zo ver om je heen ligt er altijd straat, en pas verder dan `WEG_M` ruimen we hem op: zo blijft het geheugen klein. */
export const [ROND_M, WEG_M] = [150, 190];
/** Na zoveel meter lopen kijken we opnieuw wat er nodig is. */
const SCHUIF_M = 12;

const verVan = ({ kader: [x1, x2, z1, z2] }: Straatstuk, x: number, z: number) =>
  Math.hypot(Math.max(x1 - x, 0, x - x2), Math.max(z1 - z, 0, z - z2));

/** Legt de straat ver van het station neer als je eraan komt, en haalt hem weer weg als je voorbij bent. */
export function maakOmstraat(navigatie: Pick<RustigeNavigatie, 'voegToe'>, stukken: readonly Straatstuk[]) {
  const ligt = new Map<Straatstuk, () => void>();
  let midden: Pick<Plaats, 'x' | 'z'> | null = null;
  /** Dit was het laatste stuk toen we kozen; komt of gaat er een stuk stad, dan kiezen we opnieuw, ook als je stilstaat. */
  let gezien: Straatstuk | undefined;
  let hoortErbij: ReadonlySet<Straatstuk> = new Set();
  let [erbij, eraf]: [Straatstuk[], Straatstuk[]] = [[], []];

  function kies({ x, z }: Plaats) {
    const gelijk = gezien === stukken.at(-1);
    if (midden && gelijk && Math.hypot(x - midden.x, z - midden.z) < SCHUIF_M) return;
    [midden, gezien] = [{ x, z }, stukken.at(-1)];
    const dichtbij = stukken.map((stuk) => ({ stuk, ver: verVan(stuk, x, z) })).filter(({ stuk, ver }) => ver < ROND_M && !ligt.has(stuk));
    // Het dichtstbijzijnde stuk komt achteraan, want daar halen we ze vanaf.
    erbij = dichtbij.sort((a, b) => b.ver - a.ver).map(({ stuk }) => stuk);
    if (!gelijk) hoortErbij = new Set(stukken);
    // Wat niet meer bij de stad hoort, is vervangen: dat gaat weg zodra het nieuwe er ligt.
    eraf = [...ligt.keys()].filter((stuk) => verVan(stuk, x, z) > WEG_M || !hoortErbij.has(stuk));
  }

  return {
    /** Elk beeld een klein stukje: roep dit niet aan terwijl er een weg gezocht wordt. */
    werk(ik: Plaats, ms: number) {
      kies(ik);
      const tot = performance.now() + ms;
      while (erbij.length + eraf.length > 0 && performance.now() < tot) {
        const [nieuw, oud] = [erbij.pop(), erbij.length > 0 ? undefined : eraf.pop()];
        if (nieuw) ligt.set(nieuw, navigatie.voegToe({ vloeren: nieuw.maak() }));
        if (!oud) continue;
        ligt.get(oud)?.();
        ligt.delete(oud);
      }
    },
    /** Ligt alles er, zover je vanaf hier kunt kijken? */
    klaar: () => midden !== null && erbij.length === 0,
    /** Hoe ver deze plek van het midden van de gelegde straat is. */
    ver: ({ x, z }: Pick<Plaats, 'x' | 'z'>) => (midden ? Math.hypot(x - midden.x, z - midden.z) : Infinity),
    aantal: () => ligt.size,
  };
}

export type Omstraat = ReturnType<typeof maakOmstraat>;
