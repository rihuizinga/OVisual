import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander } from '../../navigatie';
import type { Loopwereld } from '../gang/lopen';
import { ver } from '../plek/meten';
import type { Medewerker } from './medewerker';
import { plekVoorJe, type Vraagplek } from './toelopen';

/** Stevig doorlopen, en een drafje als je ver weg bent. */
const [STEVIG_MS, DRAF_MS, VER_M] = [2, 2.9, 9];
/** Zo dichtbij spreekt iemand je aan, en zo dichtbij kun je iemand horen roepen. */
const [ERBIJ_M, HOOR_M] = [1.8, 9];
const [ROEP_OM_S, LOOPT_WEG_MS] = [6, 1.3];
/** Zo lang loopt iemand in totaal achter je aan, en verder dan dit niet. */
const [VOLGT_S, UIT_ZICHT_M] = [40, 34];
/** Gaat iemand voor je neus staan niet, dan is naast je ook goed. */
const PRECIES_S = 5;

interface Opzet {
  wie: Medewerker;
  wereld: Loopwereld;
  speler: Omstander;
  /** De kant die jij op kijkt: daar komt iemand staan. */
  kijkt: () => number;
  /** Weinig beweging: niemand loopt achter je aan. */
  rustig: boolean;
  roept: readonly string[];
  toeval: Toeval;
  /** Waar iemand komt staan; anders recht voor je. */
  plek?: Vraagplek;
}

export const loopJeDoor = ({ vx, vz }: Omstander) => Math.hypot(vx, vz) >= LOOPT_WEG_MS;

/** Komt naar je toe, ook als je doorloopt, en geeft het na een tijdje op. Loopt je nooit voor de voeten. */
export function maakVolger({ wie: { r, loper, roep }, wereld, speler, kijkt, rustig, roept, toeval, plek }: Opzet) {
  let [volgt, stil, dichtbij] = [0, 0, 0];
  const voorJou = () => plekVoorJe(speler.plek, kijkt(), wereld, plek);

  function loop(sec: number, afstand: number): boolean {
    if (rustig) return true;
    r.tempo = afstand > VER_M ? DRAF_MS : STEVIG_MS;
    const doel = voorJou();
    const klaar = loper.ververs(sec, doel) === 'klaar' || ver(r.loper.plek, doel) < 0.5;
    dichtbij = afstand < ERBIJ_M ? dichtbij + sec : 0;
    return klaar || dichtbij > PRECIES_S;
  }

  return {
    voorJou,
    begin: () => void ([volgt, stil, dichtbij] = [0, 0, 0]),
    ververs(sec: number): 'onderweg' | 'erbij' | 'geeft op' {
      const afstand = ver(r.loper.plek, speler.plek);
      volgt += sec;
      stil -= sec;
      if (volgt > VOLGT_S || afstand > UIT_ZICHT_M) {
        loper.stop();
        return 'geeft op';
      }
      if (loopJeDoor(speler) && afstand < HOOR_M && stil <= 0) {
        roep(roept[Math.floor(toeval() * roept.length)]!);
        stil = ROEP_OM_S;
      }
      const staatGoed = loop(sec, afstand);
      if (!staatGoed || afstand > ERBIJ_M || loopJeDoor(speler)) return 'onderweg';
      loper.stop();
      return 'erbij';
    },
  };
}
