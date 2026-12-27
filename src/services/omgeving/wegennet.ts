import type { Wegennet } from '../../lib/wegen/wegennet';

const ADRESSEN = import.meta.glob<string>('./wegennet/*.json', { query: '?url', import: 'default', eager: true });

/** De rijstroken rond een station; `null` als we die niet kennen of als het laden niet lukt. Dan rijdt er geen verkeer. */
export async function wegennetBij(station: string): Promise<Wegennet | null> {
  const adres = ADRESSEN[`./wegennet/${station.toUpperCase()}.json`];
  if (!adres) return null;
  try {
    const antwoord = await fetch(adres);
    return antwoord.ok ? ((await antwoord.json()) as Wegennet) : null;
  } catch {
    return null;
  }
}
