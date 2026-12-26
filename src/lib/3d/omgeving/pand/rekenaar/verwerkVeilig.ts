import { maakKaal } from './kaal';
import type { Buurt, Tegeluitkomst, Tegelvorm } from '../typen';
import { verwerkTegel } from '../verwerkTegel';

/** Eén vreemde tegel mag de rest niet tegenhouden: die krijgt dan kale gebouwen. */
export function verwerkVeilig(tegel: Tegelvorm, buurt: Buurt): Tegeluitkomst {
  try {
    return verwerkTegel(tegel, buurt);
  } catch {
    return maakKaal(tegel);
  }
}
