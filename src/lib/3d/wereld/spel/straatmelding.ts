import type { Houding } from '../typen';

export const STRATEN_LADEN = 'De straten laden nog. Even geduld.';
/** Zo lang loop je ergens tegenaan voordat we het zeggen, en zo lang zwijgen we daarna. */
const [NA_S, STIL_S] = [0.4, 8];
const STIL_MS = 0.5;

/** Buiten kun je pas overal lopen als de straten er zijn. Loop je eerder tegen die rand aan, dan zeggen we waarom. */
export function maakStraatmelding(wachtOpStraat: (houding: Houding) => boolean, bijBericht: (tekst: string) => void) {
  let [tegenaan, wacht] = [0, 0];
  return (sec: number, houding: Houding, stuurt: boolean) => {
    wacht -= sec;
    tegenaan = stuurt && houding.snelheid < STIL_MS && wachtOpStraat(houding) ? tegenaan + sec : 0;
    if (tegenaan < NA_S || wacht > 0) return;
    wacht = STIL_S;
    bijBericht(STRATEN_LADEN);
  };
}
