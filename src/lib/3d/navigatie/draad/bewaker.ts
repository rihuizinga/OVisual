/** Zo vaak kijken we, en na zoveel keer stilte geven we het op. */
const [TIK_MS, STIL] = [1000, 10];

/**
 * Let op of de rekendraad nog leeft zolang er een vraag openstaat. Een telefoon met te weinig geheugen sluit hem soms af zonder
 * foutmelding, en dan komt er nooit een antwoord. We tellen tikken en geen kloktijd: lag de app even stil, dan telt dat niet mee.
 */
export function maakBewaker(erWacht: () => boolean, stil: () => void) {
  let tikken = 0;
  let klok: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(klok);
    klok = undefined;
  };
  return {
    stop,
    leeft: () => void (tikken = 0),
    let() {
      if (klok !== undefined) return;
      tikken = 0;
      klok = setInterval(() => {
        if (!erWacht()) return stop();
        if (++tikken < STIL) return;
        stop();
        stil();
      }, TIK_MS);
    },
  };
}
