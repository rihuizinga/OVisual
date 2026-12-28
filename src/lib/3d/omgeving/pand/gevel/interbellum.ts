import type { Pandstijl } from '../typen';
import { deurvak } from './tijdvak';
import { effen, type Wand } from './wand';

/** Tot dit jaar kreeg een rijtjeshuis een brede goot en een luifel boven de deur. */
export const INTERBELLUM_TOT = 1946;
const WIT = [222, 219, 208] as const;
/** Onderkant van de goot onder de dakrand, en hoe ver hij voor de muur uitsteekt. */
const [GOOT_HOOG_M, GOOT_UIT_M] = [0.24, 0.42];
/** De luifel hangt net boven de deur van 2,35 meter; zie `kiesOpening` in `glsl/gevel.ts`. */
const LUIFEL = { onder: 2.52, dik: 0.13, uit: 0.62, breed: 1.5 } as const;
/** Zoveel verdiepinghoogte is er nodig voor een luifel onder de ramen erboven. */
const LUIFEL_VANAF_M = 2.9;

interface Opzet {
  wand: Wand;
  gebouw: number;
  goot: number;
  stijl: Pick<Pandstijl, 'plint' | 'deur'>;
  /** Vakken naast elkaar, en of hier de voordeur zit. */
  ramen: number;
  eerste: boolean;
}

/** Wat er bij een huis uit 1920 tot 1945 voor de gevel uitsteekt: de witte goot en een luifel. Samen 20 driehoeken. */
export function zetInterbellum({ wand, gebouw, goot, stijl, ramen, eerste }: Opzet) {
  const verf = effen(gebouw, WIT, 'stuc');
  wand.blok([0, goot - GOOT_HOOG_M, 0], [wand.breed, goot + 0.03, GOOT_UIT_M], verf, true);
  const vak = deurvak(stijl.deur, ramen);
  if (!eerste || stijl.plint !== 'voordeur' || vak < 0 || goot < LUIFEL_VANAF_M) return;
  const maat = wand.breed / ramen;
  const [midden, half] = [(vak + 0.5) * maat, Math.min(LUIFEL.breed, maat) / 2];
  wand.blok([midden - half, LUIFEL.onder, 0], [midden + half, LUIFEL.onder + LUIFEL.dik, LUIFEL.uit], verf, true);
}
