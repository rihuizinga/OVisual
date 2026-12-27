import { magBewegen } from '@/lib/beweging';
import { maakVoetgangers, type Voetgangers } from '@/lib/3d/voetgangers';
import { maakStadszicht } from '@/lib/3d/omgeving/bijzonder/markt/inZicht';
import type { Stadsleven } from '@/lib/3d/reizigers/typen';
import type { Coordinaat } from '@/services/ov/types';
import type { Ruimte } from '../plaats/ruimte';
import type { Stationsplaats } from '../plaats/stationsplaats';
import { STADSDOELEN, stadsplek } from '../waar/stadsdoelen';
import type { Doek } from './doek';
import type { Opruimlijst } from './opruimlijst';

/** Zo ver rond een bekende plek in de stad is het overdag druk. */
const DRUK_M = 110;

/** Mensen op straat, bij stations waar we de binnenstad kennen. */
export function zetVoetgangers(
  { toneel, aarde }: Pick<Doek, 'toneel' | 'aarde'>, { code, midden, navigatie, grond, straat }: Stationsplaats, { dicht }: Ruimte,
  bewaar: Opruimlijst['bewaar'],
): Voetgangers | null {
  if (!STADSDOELEN[code]) return null;
  const plek = stadsplek(midden, code, DRUK_M);
  return bewaar(maakVoetgangers({
    navigatie, grond, ligt: straat.ligt, dicht, camera: toneel.camera, isDruk: (ik) => plek(ik) !== null, zitplekken: aarde.zitplekken,
    rustig: !magBewegen(),
  }));
}

/** Iedereen die er nu op straat loopt; niemand bij een station zonder voetgangers. */
export const opStraat = (voetgangers: Voetgangers | null) => voetgangers?.mensen() ?? [];

/** Voor een gesprek: wie er op straat loopt, en wat je daar ziet. */
export const maakStadsleven = (midden: Coordinaat, mensen: Stadsleven['mensen']): Stadsleven => ({ mensen, bij: maakStadszicht(midden) });
