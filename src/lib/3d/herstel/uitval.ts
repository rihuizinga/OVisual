/** Zo vaak bouwen we de wereld vanzelf weer op. Valt hij vaker weg, dan kan dit toestel het nu niet aan. */
const [HOOGSTENS, BINNEN_MS] = [3, 3 * 60_000];
/** Zo lang krijgt het toestel om het oude geheugen echt vrij te geven. */
const ADEM_MS = 600;

/** Telt hoe vaak het beeld wegvalt, en zegt of we het nog een keer vanzelf proberen. */
export function maakUitvalteller() {
  let keren: number[] = [];
  return (nu: number): boolean => {
    keren = [...keren.filter((keer) => nu - keer < BINNEN_MS), nu];
    return keren.length <= HOOGSTENS;
  };
}

/** Begint pas als de pagina in beeld is: op de achtergrond pakt een telefoon het geheugen meteen weer af. Geeft terug hoe je het afzegt. */
export function wachtOpAdem(begin: () => void): () => void {
  let klok: ReturnType<typeof setTimeout> | undefined;
  const kijk = () => {
    clearTimeout(klok);
    if (!document.hidden) klok = setTimeout(klaar, ADEM_MS);
  };
  const stop = () => {
    clearTimeout(klok);
    document.removeEventListener('visibilitychange', kijk);
  };
  const klaar = () => {
    stop();
    begin();
  };
  document.addEventListener('visibilitychange', kijk);
  kijk();
  return stop;
}
