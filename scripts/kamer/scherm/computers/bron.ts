import { COMPUTERS, computerSleutel, SAMEN } from '../../logica/drukte.ts';
import { keurComputer } from '../../logica/keuring.ts';
import type { Computer, Stand } from '../../typen.ts';
import type { Database } from '../live/meelezen.ts';

/** Bewaart van elke computer de nieuwste meting. De gezamenlijke zit in de stand; de andere melden zich zelf. */
export function maakComputers(bijNieuws: () => void) {
  const metingen = new Map<string, Computer>();

  function zet(naam: string, meting: Computer | undefined): boolean {
    if (!meting || meting.tijd <= (metingen.get(naam)?.tijd ?? '')) return false;
    metingen.set(naam, meting);
    return true;
  }
  return {
    lees({ computer }: Stand): Map<string, Computer> {
      zet(SAMEN, computer);
      return metingen;
    },
    luister(db: Database): void {
      for (const naam of COMPUTERS.filter((deze) => deze !== SAMEN)) {
        try {
          db.doc(`kamer/${computerSleutel(naam)}`).onSnapshot(
            (opname) => {
              if (opname.exists && zet(naam, keurComputer(opname.data(), Date.now()))) bijNieuws();
            },
            () => undefined,
          );
        } catch {
          // Geen verbinding: deze computer houdt de laatste meting, of "Geen info".
        }
      }
    },
  };
}
