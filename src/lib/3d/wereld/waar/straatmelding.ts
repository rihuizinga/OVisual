import type { Houding } from '../typen';

export const STRATEN_LADEN = 'De straten laden nog. Even geduld.';
export const STADSGRENS = 'Hier houdt Delft op. Draai je om, of vlieg naar een andere plek.';
export const KAART_OP = 'Verder is de stad nog niet af. Draai je om, of vlieg naar een andere plek.';
/** Zo lang loop je ergens tegenaan voordat we het zeggen, en zo lang zwijgen we daarna. */
const [NA_S, STIL_S] = [0.4, 8];
const STIL_MS = 0.5;

/** Kom je op straat niet verder omdat de kaart daar ophoudt, dan zeggen we waarom; `reden` geeft die, of null. */
export function maakStraatmelding(reden: (houding: Houding) => string | null, bijBericht: (tekst: string) => void) {
  let [tegenaan, wacht] = [0, 0];
  return (sec: number, houding: Houding, stuurt: boolean) => {
    wacht -= sec;
    const tekst = stuurt && houding.snelheid < STIL_MS ? reden(houding) : null;
    tegenaan = tekst ? tegenaan + sec : 0;
    if (!tekst || tegenaan < NA_S || wacht > 0) return;
    wacht = STIL_S;
    bijBericht(tekst);
  };
}
