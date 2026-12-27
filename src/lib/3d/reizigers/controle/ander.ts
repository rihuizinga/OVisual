import type { Toeval } from '@/lib/rekenen/toeval';
import type { Passagier } from '../../trein/reizigers/passagier';
import type { Dienstpraat } from '../praat/dienst';
import { NIET_INGECHECKT } from './zinnen';

/** Zoveel op de honderd reizigers vergaten in te checken; een schatting. */
const VAN_DE_HONDERD = 4;

/** Dezelfde reiziger is altijd wel of altijd niet ingecheckt. */
export const isIngecheckt = ({ nummer }: Passagier) => (nummer * 37 + 11) % 100 >= VAN_DE_HONDERD;

/** Een ander heeft niet ingecheckt: de conducteur en die reiziger praten daar rustig over. */
export function maakAnderpraat(praat: Dienstpraat, toeval: Toeval) {
  let regels: (() => number)[] = [];
  let nog = 0;
  return {
    begin(conducteur: Passagier, reiziger: Passagier) {
      const [vraagt, antwoord, slot] = NIET_INGECHECKT[Math.floor(toeval() * NIET_INGECHECKT.length)]!;
      regels = [
        () => praat.zeg(conducteur, vraagt, false), () => praat.zeg(reiziger, antwoord, false), () => praat.zeg(conducteur, slot, false),
      ];
      nog = 0;
    },
    bezig: () => regels.length > 0 || nog > 0,
    stop: () => void ([regels, nog] = [[], 0]),
    ververs(sec: number) {
      nog -= sec;
      if (nog <= 0 && regels.length > 0) nog = regels.shift()!();
    },
  };
}
