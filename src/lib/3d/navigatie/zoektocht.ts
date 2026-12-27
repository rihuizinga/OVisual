import type { Vloersoort } from '../wereld/typen';
import type { Vloerdeel } from './cellen';
import type { Buur, Looppunt, Looppunten } from './looppunten';
import { maakRij } from './rij';
import { isOpenGrond } from './vloeren/open';
import { tegenPoort } from './vloeren/poort';
import type { Werk } from './werk';

const TRAP_FACTOR = 1.6;
const ROLTRAP_FACTOR = 1.2;
const RAND_FACTOR = 3;

export type Plekvraag = (x: number, z: number) => boolean;
/** Meters die nog te gaan zijn, of Infinity als je hier niet mag komen. */
export type Schatting = (punt: Looppunt) => number;

/** Zo begint de naam van een vloer waar auto's of fietsen rijden: daar loopt een route alleen als het niet anders kan. */
export const RIJBAAN = 'rijbaan:';
const RIJBAAN_FACTOR = 6;
/** Over gras of een erf ga je om een flink stuk korter uit te zijn, maar je steekt er geen hoekje mee af. */
const OPEN_FACTOR = 4;
/** Een draaideur loopt met je mee; wie geen trap kan nemen, gaat liever door de gewone deur ernaast. */
export const isDraaideur = ({ vloer: { id } }: Vloerdeel): boolean => id.startsWith('draaideur:');
export const isRijbaan = ({ vloer: { id } }: Vloerdeel): boolean => id.startsWith(RIJBAAN);

const FACTOREN: Partial<Record<Vloersoort, number>> = { trap: TRAP_FACTOR, roltrap: ROLTRAP_FACTOR };
export const vloerfactor = (deel: Vloerdeel) =>
  FACTOREN[deel.vloer.soort] ?? (isRijbaan(deel) ? RIJBAAN_FACTOR : isOpenGrond(deel) ? OPEN_FACTOR : 1);
const factor = ({ deel, krap }: Looppunt) => (krap ? RAND_FACTOR : vloerfactor(deel));

/** Tegen een roltrap in lopen kan niet. In een draaideur gaat het om het midden, net als bij een poortje. */
const tegenStroom = (van: Looppunt, { deel, x, z }: Looppunt) => {
  const stroom = deel.vloer.stroom;
  return stroom !== undefined && !deel.isDeur && deel === van.deel && (x - van.x) * stroom[0] + (z - van.z) * stroom[1] < -1e-6;
};

/** Zoveel meter loop je om, om niet van opzij een trap op of af te stappen. */
export const OPZIJ_EXTRA_M = 8;

/** Mag je langs deze deur? */
export type Deurvraag = (deur: Vloerdeel) => boolean;
export const isOpen = ({ deur }: Pick<Looppunt, 'deur'>, magDeur: Deurvraag) => deur === null || magDeur(deur);

/** Wie bij een poortje over het midden stapt, moet de goede kant op gaan. */
const tegenKruis = (van: Looppunt, { naar, deur }: Buur) =>
  tegenPoort(van.deel.vloer, van, naar) || tegenPoort(naar.deel.vloer, van, naar) || tegenPoort(deur?.vloer, van, naar);

/**
 * Van vak naar vak is een weg tot 8 procent langer dan hemelsbreed. Tellen we dat mee, dan zoeken we vooral vooruit
 * in plaats van de hele hal af.
 */
const SCHATTING = 1.1;

/** Na zoveel punten mag een rustige zoektocht even pauzeren. */
const HAP = 24;
export type Zoekwijze = 'direct' | 'rustig';

/** Kan deze loper van het ene punt naar het punt ernaast? Voor wie meer ruimte nodig heeft dan een voetganger. */
export type Stapvraag = (punt: Looppunt, buur: Buur) => boolean;

export function maakZoektocht(punten: Looppunten) {
  let beurt = 0;

  /** A*: kortste weg over de looppunten; loop terug via `via`. */
  return function* zoek(
    begin: Looppunt, eind: Looppunt, krapMag: Plekvraag, schat: Schatting, magDeur: Deurvraag, wijze: Zoekwijze,
    past: Stapvraag | null = null,
  ): Werk<boolean> {
    const dit = ++beurt;
    const rij = maakRij<Looppunt>();
    const zet = (punt: Looppunt, kosten: number, via: Looppunt | null) => {
      const tot = schat(punt) * SCHATTING;
      if (tot === Infinity) return;
      punt[wijze] = { beurt: dit, kosten, via, klaar: false };
      rij.voegToe(punt, kosten + tot);
    };
    zet(begin, 0, null);
    for (let gedaan = 1; !rij.leeg(); gedaan++) {
      const punt = rij.neem();
      const hier = punt[wijze]!;
      if (hier.klaar) continue;
      if (gedaan % HAP === 0) yield;
      hier.klaar = true;
      if (punt === eind) return true;
      for (const buur of punten.buren(punt)) {
        const { naar, meters, extra } = buur;
        // Meestal doet open grond niet mee, en langs elke stoep ligt er wel wat: dan ook niets meten.
        if (isOpenGrond(naar.deel) && !magDeur(naar.deel)) continue;
        const daar = naar[wijze];
        const kosten = hier.kosten + meters * factor(naar) + extra;
        if (daar?.beurt === dit && (daar.klaar || daar.kosten <= kosten)) continue;
        if (!isOpen(naar, magDeur) || tegenStroom(punt, naar) || (naar.krap && !krapMag(naar.x, naar.z))) continue;
        // Meten is het echte werk; wat al bekend is gaat in een zucht.
        if (buur.kan === null) yield;
        if (!punten.kan(punt, buur) || !isOpen(buur, magDeur) || tegenKruis(punt, buur)) continue;
        if (past && !past(punt, buur)) continue;
        const samen = kosten + (buur.opzij ? OPZIJ_EXTRA_M : 0);
        if (daar?.beurt !== dit || daar.kosten > samen) zet(naar, samen, punt);
      }
    }
    return false;
  };
}
