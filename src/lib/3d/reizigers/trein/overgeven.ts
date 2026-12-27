import type { Passagier } from '../../trein/reizigers/passagier';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';
import { isOpen } from './meerijden';

interface Opzet {
  /** Iedereen die nu met een trein bezig is. */
  ritten: () => readonly Reiziger[];
  ik: () => Plaats;
  /** Mag dat nu? Wie net wordt aangesproken, wacht even. */
  kan: (r: Reiziger) => boolean;
  /** Vanaf dit beeld hoort iemand bij de trein. */
  bijOver: (r: Reiziger, passagier: Passagier) => void;
}

/** Rijdt de speler mee, dan neemt de trein ook de anderen over: zij zoeken daar een stoel en blijven tot het volgende station bestaan. */
export function maakOvergeven({ ritten, ik, kan, bijOver }: Opzet) {
  const gaatMee = ({ rit }: Reiziger) =>
    rit?.mee && rit.halte.ikBinnen && !isOpen(rit.halte) && (rit.halte.fase === 'weg' || rit.wil === 'erin');

  function geefOver(r: Reiziger, anderen: readonly Reiziger[], altijd: boolean): boolean {
    const { halte, mee } = r.rit!;
    const stoelen = anderen.flatMap(({ rit, zit }) => (rit!.halte === halte && rit!.mee?.stoel && zit > 0 ? [rit!.mee.stoel] : []));
    const { wie, uiterlijk, zit } = r;
    const passagier = halte.trein.neemMee({ wie, uiterlijk, zit, ...mee! }, ik(), stoelen, altijd);
    if (passagier) bijOver(r, passagier);
    return passagier !== null;
  }

  return {
    /** Elk beeld: hooguit één tegelijk, zodat het beeld niet stokt. */
    ververs() {
      const mee = ritten().filter(gaatMee);
      mee.some((r) => kan(r) && geefOver(r, mee.filter((ander) => ander !== r), false));
    },
    /** De trein is het station uit: wie er nog bij het station hoort, gaat nu mee. */
    laatsten() {
      const mee = ritten().filter(gaatMee);
      mee.forEach((r, i) => geefOver(r, mee.slice(i + 1), true));
    },
  };
}
