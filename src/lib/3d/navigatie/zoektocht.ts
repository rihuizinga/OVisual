import type { Vloerdeel } from './cellen';
import type { Looppunt, Looppunten } from './looppunten';
import { maakRij } from './rij';

const TRAP_FACTOR = 1.6;
const ROLTRAP_FACTOR = 1.2;
const RAND_FACTOR = 3;

export type Plekvraag = (x: number, z: number) => boolean;
/** Meters die nog te gaan zijn, of Infinity als je hier niet mag komen. */
export type Schatting = (punt: Looppunt) => number;

export const vloerfactor = ({ vloer: { soort } }: Vloerdeel) => (soort === 'trap' ? TRAP_FACTOR : soort === 'roltrap' ? ROLTRAP_FACTOR : 1);
const factor = ({ deel, krap }: Looppunt) => (krap ? RAND_FACTOR : vloerfactor(deel));

/** Tegen een roltrap in lopen kan niet. */
const tegenStroom = (van: Looppunt, { deel, x, z }: Looppunt) => {
  const stroom = deel.vloer.stroom;
  return stroom !== undefined && deel === van.deel && (x - van.x) * stroom[0] + (z - van.z) * stroom[1] < -1e-6;
};

export const isOpen = ({ deur }: Looppunt) => deur === null || deur.vloer.open === undefined || deur.vloer.open();

export function maakZoektocht(punten: Looppunten) {
  let beurt = 0;

  /** A*: kortste weg over de looppunten. `schat` geeft de meters tot het doel, of Infinity als je daar niet mag komen. */
  return (begin: Looppunt, eind: Looppunt, krapMag: Plekvraag, schat: Schatting): boolean => {
    beurt++;
    const rij = maakRij<Looppunt>();
    const zet = (punt: Looppunt, kosten: number, via: Looppunt | null) => {
      const tot = schat(punt);
      if (tot === Infinity) return;
      Object.assign(punt, { beurt, kosten, via, klaar: false });
      rij.voegToe(punt, kosten + tot);
    };
    zet(begin, 0, null);
    while (!rij.leeg()) {
      const punt = rij.neem();
      if (punt.klaar) continue;
      punt.klaar = true;
      if (punt === eind) return true;
      for (const { naar, meters, extra } of punten.buren(punt)) {
        if (naar.beurt === beurt && naar.klaar) continue;
        const kosten = punt.kosten + meters * factor(naar) + extra;
        if (naar.beurt === beurt && naar.kosten <= kosten) continue;
        if (!isOpen(naar) || tegenStroom(punt, naar) || (naar.krap && !krapMag(naar.x, naar.z))) continue;
        zet(naar, kosten, punt);
      }
    }
    return false;
  };
}
