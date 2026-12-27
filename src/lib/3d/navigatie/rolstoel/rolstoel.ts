import type { Vloer } from '../../wereld/typen';
import type { Cellen } from '../cellen';
import type { Buur, Looppunt } from '../looppunten';
import type { Deuren, Ondergrond, Staan } from '../staan';
import { vakVan } from '../vakken';
import { poortmaat } from '../vloeren/poort';

/**
 * De maten voor hoogte volgen het Besluit bouwwerken leefomgeving: hoe hoger een helling gaat, hoe flauwer hij moet zijn (artikel
 * 4.30). De 2 centimeter is onze keuze: artikel 4.182 gaat over gebouwen, en wij gebruiken die maat ook op straat en perron.
 * We kenden beide artikelen alleen uit zoekresultaten; de wettekst zelf konden we niet openen. https://wetten.overheid.nl/BWBR0041297
 */
export const MAX_DREMPEL_M = 0.02;
const HELLINGEN = [[0.05, 1 / 6], [0.1, 1 / 10], [0.25, 1 / 12], [0.5, 1 / 16], [Infinity, 1 / 20]] as const;
/** Zoveel mag onze eigen bouw ernaast zitten door afronden. */
export const AFRONDEN = 0.005;
/** Hoe steil een helling mag zijn die in totaal zo hoog gaat. */
export const steilstMag = (hoog: number): number => HELLINGEN.find(([tot]) => hoog <= tot + AFRONDEN)![1];
/** Schatten we de hoogte zelf, dan weten we alleen dat er geen treden zijn. Nog steiler, en het is vast toch een trap. */
export const MAX_GESCHAT = 0.3;
/** Een doorgang van 0,9 meter, met een centimeter speling aan elke kant. */
export const STOELSTRAAL_M = 0.44;
/** Schatten we de breedte zelf, dan moet in elk geval de stoel passen: die is 0,68 meter breed. */
const STRAAL_GESCHAT_M = 0.36;
/** Zo vaak kijken we naar hoogte en helling. De breedte meten we om de keer: de stoel is veel breder dan twee stappen. */
const KIJKSTAP_M = 0.1;
/** Een route loopt niet altijd precies door het midden. Zo ver ernaast telt een brede plek ook. */
const OPZIJ_M = [0, 0.08, -0.08, 0.16, -0.16, 0.24, -0.24, 0.32, -0.32];
/** Zo ver aan weerskanten meten we hoe steil het is. */
const HELLING_M = 0.25;

/** Een gewoon poortje is 0,8 meter breed; daar past een rolstoel niet door. */
export const isSmalPoortje = (vloer: Vloer): boolean => vloer.poort !== undefined && poortmaat(vloer).breed < STOELSTRAAL_M;

/** Een stuk met een geschatte hoogte sluit soms niet precies aan. Een trede is dat niet. */
const teHoog = (van: Ondergrond, naar: Ondergrond) =>
  Math.abs(naar.y - van.y) > MAX_DREMPEL_M + AFRONDEN && !van.deel.vloer.geschat && !naar.deel.vloer.geschat;

/** Hoeveel een vloer in totaal omhoog gaat. */
const hoogtes = new WeakMap<Vloer, number>();
function hoogteverschil(vloer: Vloer): number {
  const bekend = hoogtes.get(vloer);
  if (bekend !== undefined) return bekend;
  const alle = vloer.vlak.map(([x, z]) => vloer.hoogte(x, z));
  const hoog = Math.max(...alle) - Math.min(...alle);
  hoogtes.set(vloer, hoog);
  return hoog;
}

/** Hoe steil de vloer zelf is, dus ook als je er schuin overheen gaat. */
export function isTeSteil(vloer: Vloer, x: number, z: number): boolean {
  const over = (dx: number, dz: number) => (vloer.hoogte(x + dx, z + dz) - vloer.hoogte(x - dx, z - dz)) / (2 * HELLING_M);
  return Math.hypot(over(HELLING_M, 0), over(0, HELLING_M)) > (vloer.geschat ? MAX_GESCHAT : steilstMag(hoogteverschil(vloer)) + AFRONDEN);
}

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
  /** Waar het net breed genoeg was, is het dat een stap verder meestal weer: daar kijken we eerst. */
  let laatst = 0;

  /** `dx` en `dz`: de looprichting, één meter lang. Opzij kijken we dwars daarop. */
  function breedGenoeg(x: number, z: number, dx: number, dz: number, grond: Ondergrond, deuren: Deuren): boolean {
    const cel = cellen.bij(vakVan(x), vakVan(z));
    if (cel && cellen.isRuim(cel)) return true;
    const straal = grond.deel.vloer.geschat ? STRAAL_GESCHAT_M : STOELSTRAAL_M;
    const past = (opzij: number) => wijd(x - dz * opzij, z + dx * opzij, grond, straal, deuren);
    if (past(laatst)) return true;
    const goed = OPZIJ_M.find((opzij) => opzij !== laatst && past(opzij));
    laatst = goed ?? laatst;
    return goed !== undefined;
  }

  const langs: Rijvraag = (van, naar, deuren = 'alles') => {
    const [dx, dz] = [naar.x - van.x, naar.z - van.z];
    const ver = Math.hypot(dx, dz);
    if (ver < 0.01) return true;
    const delen = Math.max(1, Math.ceil(ver / KIJKSTAP_M));
    let vorige: Ondergrond = van;
    for (let i = 1; i <= delen; i++) {
      const [x, z] = [van.x + (dx * i) / delen, van.z + (dz * i) / delen];
      const grond = ondergrond(x, z, vorige.y, vorige.deel, deuren);
      if (!grond || teHoog(vorige, grond) || isTeSteil(grond.deel.vloer, x, z)) return false;
      if ((i % 2 === 0 || i === delen) && !breedGenoeg(x, z, dx / ver, dz / ver, grond, deuren)) return false;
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
