/** Staat er alleen zolang je in de 3D-wereld bent en de pagina in beeld is. */
const SLEUTEL = 'ovisual.wereld.open';

function schrijf(open: boolean) {
  try {
    if (open) localStorage.setItem(SLEUTEL, '1');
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

/** Legt het briefje neer. Wie zelf weggaat of een andere app opent, ruimt het op. Geeft terug hoe je stopt. */
export function meldOpen(): () => void {
  const kijk = () => schrijf(!document.hidden);
  const weg = () => schrijf(false);
  document.addEventListener('visibilitychange', kijk);
  window.addEventListener('pagehide', weg);
  window.addEventListener('pageshow', kijk);
  kijk();
  return () => {
    document.removeEventListener('visibilitychange', kijk);
    window.removeEventListener('pagehide', weg);
    window.removeEventListener('pageshow', kijk);
    weg();
  };
}
