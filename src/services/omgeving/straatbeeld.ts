import type { Straatbeeld } from '../../lib/3d/omgeving/straatbeeld/typen';

const ADRESSEN = import.meta.glob<string>('./straatbeeld/*.json', { query: '?url', import: 'default', eager: true });

/**
 * De verkeersborden rond een station, gemaakt met `scripts/omgeving/verkeersborden.ts`. `null` als die er niet zijn of het niet lukt:
 * dan staan er gewoon geen borden.
 */
export async function straatbeeldBij(station: string, signal?: AbortSignal): Promise<Straatbeeld | null> {
  const adres = ADRESSEN[`./straatbeeld/${station.toUpperCase()}.json`];
  if (!adres) return null;
  try {
    const antwoord = await fetch(adres, { signal });
    return antwoord.ok ? ((await antwoord.json()) as Straatbeeld) : null;
  } catch {
    return null;
  }
}
