import { zetVerderNaHerladen } from './openReis';

const SLEUTEL = 'ovisual.herladenVoor';

/** Naam van het hoofdbestand; die verandert bij elke uitgave. */
const versieVan = (pagina: ParentNode) => pagina.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null;

/** Zonder cache, zodat het antwoord echt van het internet komt. Null zonder verbinding. */
async function haalVersie(): Promise<string | null> {
  try {
    const antwoord = await fetch(location.href, { cache: 'no-store' });
    return antwoord.ok ? versieVan(new DOMParser().parseFromString(await antwoord.text(), 'text/html')) : null;
  } catch {
    return null;
  }
}

export type Uitkomst = 'geen verbinding' | 'zelfde versie' | 'herlaadt';

/** Alle versies waarvoor we in dit tabblad al herlaadden. Direct na een uitgave geeft internet om de beurt de oude en de nieuwe. */
const gehad = () => (sessionStorage.getItem(SLEUTEL) ?? '').split('\n').filter(Boolean);

/**
 * Na een nieuwe uitgave bestaan de bestanden van de open pagina niet meer. Dan herladen we,
 * met reis en scherm. Per versie hooguit één keer, zodat het nooit blijft herhalen.
 */
export async function herlaadBijNieuweVersie(herlaad = () => location.reload()): Promise<Uitkomst> {
  const online = await haalVersie();
  if (online === null) return 'geen verbinding';
  try {
    const [hier, eerder] = [versieVan(document), gehad()];
    if (online === hier || eerder.includes(online)) return 'zelfde versie';
    sessionStorage.setItem(SLEUTEL, [...eerder, ...(hier ? [hier] : []), online].join('\n'));
  } catch {
    // Zonder opslag weten we straks niet dat we al herladen hebben. Dan liever niet vanzelf.
    return 'zelfde versie';
  }
  zetVerderNaHerladen();
  herlaad();
  return 'herlaadt';
}
