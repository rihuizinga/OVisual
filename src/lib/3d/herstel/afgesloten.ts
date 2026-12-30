/** Staat er alleen zolang je in de 3D-wereld bent en de pagina in beeld is. */
const SLEUTEL = 'ovisual.wereld.open';
/** Zo vaak schrijven we op hoe lang je er al bent. */
const BIJWERKEN_MS = 10_000;

function schrijf(open: boolean, seconden = 0) {
  try {
    if (open) localStorage.setItem(SLEUTEL, String(seconden));
    else localStorage.removeItem(SLEUTEL);
  } catch {
    // Zonder opslag weten we het niet, en begint alles gewoon.
  }
}

/** Sloot de telefoon de pagina de vorige keer midden in de wereld af? Dat merkt de pagina zelf niet; het briefje ligt er dan nog. */
export function isAfgesloten(): boolean {
  try {
    return localStorage.getItem(SLEUTEL) !== null;
  } catch {
    return false;
  }
}

/** Hoeveel seconden de wereld toen ongeveer open was. */
export function afgeslotenNa(): number {
  try {
    return Number(localStorage.getItem(SLEUTEL)) || 0;
  } catch {
    return 0;
  }
}

/** Legt het briefje neer. Wie zelf weggaat of een andere app opent, ruimt het op. Geeft terug hoe je stopt. */
export function meldOpen(): () => void {
  const sinds = Date.now();
  const kijk = () => schrijf(!document.hidden, Math.round((Date.now() - sinds) / 1000));
  const weg = () => schrijf(false);
  document.addEventListener('visibilitychange', kijk);
  window.addEventListener('pagehide', weg);
  window.addEventListener('pageshow', kijk);
  const klok = setInterval(kijk, BIJWERKEN_MS);
  kijk();
  return () => {
    clearInterval(klok);
    document.removeEventListener('visibilitychange', kijk);
    window.removeEventListener('pagehide', weg);
    window.removeEventListener('pageshow', kijk);
    weg();
  };
}
