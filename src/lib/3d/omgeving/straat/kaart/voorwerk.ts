import type { Coordinaat } from '@/services/ov/types';
import type { Werk } from '../../../navigatie/werk';
import type { Gronddeel } from '../typen';
import { werkBrugranden, type Brugrand } from './brugranden';
import { werkLeesKaart, type Kaartstuk } from './leesKaart';
import { werkZoeker, type Zoeker } from './zoekGrond';

/** Alles wat je van een stuk kaart moet weten voordat je er straat van maakt. */
export interface Voorwerk {
  delen: readonly Gronddeel[];
  zoek: Zoeker;
  brugranden: readonly Brugrand[];
}

/** Zoekt dat in kleine hapjes uit: voor een hele wijk in één keer stond het beeld meer dan een tiende seconde stil. */
export function* werkVoorwerk(kaart: readonly Kaartstuk[] | readonly Gronddeel[], midden?: Coordinaat): Werk<Voorwerk> {
  const delen = midden ? yield* werkLeesKaart(kaart as readonly Kaartstuk[], midden) : (kaart as readonly Gronddeel[]);
  const zoek = yield* werkZoeker(delen.filter(({ ringen }) => ringen[0]));
  return { delen, zoek, brugranden: yield* werkBrugranden(delen, zoek) };
}
