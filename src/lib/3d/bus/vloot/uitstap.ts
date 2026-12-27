import type { Navigatie, Plaats, Stand } from '../../wereld/typen';
import { hoekIn, naarBus, naarWereld, type Rijstand } from '../binnen/ligging';

/** Zo ver loop je door na het uitstappen: dan staat de camera achter je op de stoep, in plaats van tegen de bus. */
const DOOR_M = [3.2, 2.5, 1.8];
/** En zoveel verder van de bus af. Staat er iets in de weg, dan proberen we de volgende. */
const OPZIJ_M = [1.2, 0.5, 2, -0.3];
/** Stapjes waarmee we nagaan of je er recht heen kunt lopen. */
const STAPJE_M = 0.25;
const STRAAL_M = 0.3;
/** Een stoep ligt vlak; de rijbaan ligt lager. */
const VLAK_M = 0.04;

type Kaart = Pick<Navigatie, 'vloerBij' | 'stap'>;

const isStoep = (id: string) => !/^(rijbaan|oversteek|tramoversteek|busoversteek|spoor)/.test(id);

/** Kun je hier recht heen lopen, over de stoep en zonder ergens tegenaan te komen? */
function kanRecht(kaart: Kaart, van: Plaats, naar: Plaats): boolean {
  const [dx, dz] = [naar.x - van.x, naar.z - van.z];
  const stappen = Math.ceil(Math.hypot(dx, dz) / STAPJE_M);
  let hier = van;
  for (let i = 0; i < stappen; i++) {
    hier = kaart.stap(hier, dx / stappen, dz / stappen, STRAAL_M);
    const vloer = kaart.vloerBij(hier);
    if (!vloer || !isStoep(vloer.id) || Math.abs(vloer.hoogte(hier.x, hier.z) - van.y) > VLAK_M) return false;
  }
  return Math.hypot(hier.x - naar.x, hier.z - naar.z) < 0.1;
}

/**
 * Waar je na het uitstappen heen loopt: een paar stappen van de deur af, met je blik langs de stoep. Het liefst dezelfde kant op als de
 * bus, dan zie je hem wegrijden. Is er nergens plek, dan blijf je bij de deur (`buiten`).
 */
export function doorlopen(bus: Rijstand, buiten: Stand, kaart: Kaart): Stand {
  const { x, y, z } = naarBus(bus, buiten);
  const kant = Math.sign(x);
  for (const kop of [-1, 1]) for (const door of DOOR_M) for (const opzij of OPZIJ_M) {
    const plek = { ...naarWereld(bus, { x: x + kant * opzij, y, z: z + kop * door }), y: buiten.y };
    if (kanRecht(kaart, buiten, plek)) return { ...plek, hoek: hoekIn(bus, z) + (kop > 0 ? Math.PI : 0) };
  }
  return buiten;
}
