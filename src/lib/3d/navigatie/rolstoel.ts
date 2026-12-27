import type { Vloer } from '../wereld/typen';
import type { Cellen } from './cellen';
import type { Buur, Looppunt } from './looppunten';
import type { Deuren, Ondergrond, Staan } from './staan';
import { vakVan } from './vakken';
import { poortmaat } from './vloeren/poort';

/** Hoogteverschil waar iemand een rolstoel nog overheen duwt, zoals een lage stoeprand. */
export const MAX_DREMPEL_M = 0.1;
/** Steiler dan dit kom je met een rolstoel niet veilig omhoog of omlaag: ruim één meter omhoog over acht meter. */
export const MAX_HELLING = 0.12;
/** Een doorgang van 0,9 meter, met een centimeter speling aan elke kant. */
export const STOELSTRAAL_M = 0.44;
/** Zo vaak kijken we of het breed genoeg is. */
const KIJKSTAP_M = 0.1;
/** Een route loopt niet altijd precies door het midden. Zo ver ernaast telt een brede plek ook. */
const OPZIJ_M = [0, 0.08, -0.08, 0.16, -0.16, 0.24, -0.24, 0.32, -0.32];
/** Over dit stuk meten we hoe steil het is; korter dan dit is een oneffenheid. */
const HELLING_OVER_M = 0.5;

/** Een gewoon poortje is 0,8 meter breed; daar past een rolstoel niet door. */
export const isSmalPoortje = (vloer: Vloer): boolean => vloer.poort !== undefined && poortmaat(vloer).breed < STOELSTRAAL_M;

/** Kan een rolstoel in een rechte lijn van het ene naar het andere punt? */
export type Rijvraag = (van: Looppunt, naar: Looppunt, deuren?: Deuren) => boolean;

export interface Rolstoel {
  langs: Rijvraag;
  /** Hetzelfde voor twee punten naast elkaar; dat onthouden we. */
  kan: (punt: Looppunt, buur: Buur) => boolean;
  bekend: (buur: Buur) => boolean;
}

/** Weet waar het breed en vlak genoeg is voor een rolstoel. */
export function maakRolstoel(cellen: Cellen<Looppunt>, { ondergrond, wijd }: Staan): Rolstoel {
  const gemeten = new WeakMap<Buur, boolean>();

  /** `dx` en `dz`: de looprichting, één meter lang. Opzij kijken we dwars daarop. */
  function breedGenoeg(x: number, z: number, dx: number, dz: number, grond: Ondergrond, deuren: Deuren): boolean {
    const cel = cellen.bij(vakVan(x), vakVan(z));
    if (cel && cellen.isRuim(cel)) return true;
    return OPZIJ_M.some((opzij) => wijd(x - dz * opzij, z + dx * opzij, grond, STOELSTRAAL_M, deuren));
  }

  const langs: Rijvraag = (van, naar, deuren = 'alles') => {
    const [dx, dz] = [naar.x - van.x, naar.z - van.z];
    const ver = Math.hypot(dx, dz);
    if (ver < 0.01) return true;
    const delen = Math.max(1, Math.ceil(ver / KIJKSTAP_M));
    const terug = Math.max(1, Math.round((HELLING_OVER_M * delen) / ver));
    const hoogtes = [van.y];
    let vorige: Ondergrond = van;
    for (let i = 1; i <= delen; i++) {
      const [x, z] = [van.x + (dx * i) / delen, van.z + (dz * i) / delen];
      const grond = ondergrond(x, z, vorige.y, vorige.deel, deuren);
      if (!grond || Math.abs(grond.y - vorige.y) > MAX_DREMPEL_M) return false;
      // Een drempel is geen helling: die telt niet mee in hoe steil het is.
      if (grond.deel !== vorige.deel) hoogtes.length = 0;
      hoogtes.push(grond.y);
      const eerder = hoogtes.at(-1 - terug);
      if (eerder !== undefined && Math.abs(grond.y - eerder) > (MAX_HELLING * ver * terug) / delen) return false;
      if (!breedGenoeg(x, z, dx / ver, dz / ver, grond, deuren)) return false;
      vorige = grond;
    }
    return true;
  };

  return {
    langs,
    bekend: (buur) => gemeten.has(buur),
    kan(punt, buur) {
      // Met de lift ga je recht omhoog of omlaag; daar valt niets te meten.
      const lift = punt.deel !== buur.naar.deel && punt.deel.vloer.soort === 'lift' && buur.naar.deel.vloer.soort === 'lift';
      const kan = gemeten.get(buur) ?? (lift || langs(punt, buur.naar));
      gemeten.set(buur, kan);
      return kan;
    },
  };
}
