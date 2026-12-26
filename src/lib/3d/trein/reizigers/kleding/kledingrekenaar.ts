import { bewaarOnderdeel, isGemaakt } from '../../../personage/onderdelen';
import { pakUit, type Vormpakket } from './vormpakket';

function startWerker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    return new Worker(new URL('./werker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
}

/**
 * Maakt kleding op de achtergrond, zodat het beeld niet stokt; één stuk kost anders tot bijna een tiende seconde. Wat klaar is, ligt
 * meteen voor iedereen in de voorraad van `onderdeel`. Geeft false als het niet lukte: maak de rest dan zelf, stuk voor stuk.
 */
export async function bereidKleding(namen: readonly string[], start: () => Worker | null = startWerker): Promise<boolean> {
  const nodig = namen.filter((naam) => !isGemaakt(naam));
  if (nodig.length === 0) return true;
  const werker = start();
  if (!werker) return false;
  return new Promise<boolean>((klaar) => {
    werker.onmessage = ({ data }: MessageEvent<Vormpakket | null>) => (data ? bewaarOnderdeel(data.naam, pakUit(data)) : klaar(true));
    werker.onerror = werker.onmessageerror = () => klaar(false);
    werker.postMessage(nodig);
  }).finally(() => werker.terminate());
}
