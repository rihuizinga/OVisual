import type { Bedienbaar } from '../../../wereld/typen';
import { blader, type Delft } from './delfthulp';

export const AH = 'winkel-AH to go';
const druk = (ding: Bedienbaar, knop: string) => blader(ding, knop)?.doe();

export const winkel = (delft: Delft, naam: string) => delft.winkels.winkels.find((een) => een.naam === naam)!;

/** Een vak met iets uit de koeling, en de deur ervoor. */
export function broodje(delft: Delft) {
  const deuren = delft.winkels.bedienbaar().filter(({ id }) => id.includes('-deur-'));
  for (const deur of deuren) {
    // Een klant kan de deur al open hebben; dan is de eerste knop geen 'open' maar 'pakken'.
    druk(deur, 'open');
    const keuze = blader(deur, 'Broodje');
    druk(deur, 'dicht');
    if (keuze) return { deur: deur.id, vak: `${AH}-${keuze.id}` };
  }
  throw new Error('geen broodje in de koeling');
}

export function koopBroodje(delft: Delft, metBon = true): string[] {
  const { deur, vak } = broodje(delft);
  const kassa = delft.winkels.bedienbaar().find(({ naam }) => naam === 'Zelfscankassa')!.id;
  return [
    delft.doe(deur, 'open'), delft.doe(vak, 'pak'),
    delft.doe(kassa, 'begin', 'scan', 'verder', 'tas-nee', 'pas'), delft.wacht(8) ? '' : null, metBon ? delft.pakBon() : null,
  ].filter((fout) => fout !== null);
}
