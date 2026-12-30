import { zoekEtappe } from '@/lib/3d/rit/zoekEtappe';
import type { Wereldbron } from '@/lib/3d/wereld/bouw/luisteraars';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { zoekkaart } from '@/services/omgeving/zoekkaart';
import { ovService } from '@/services/ov/ovService';

/** De kaart van een station en welke zaken er zitten; null als er geen kaart is. */
export async function haalStation(code: string, naam: string, signal?: AbortSignal): Promise<Stationsgegevens | null> {
  const [plattegrond, voorzieningen] = await Promise.all([
    ovService.plattegrond(code, signal),
    // Zonder winkels kun je nog steeds rondlopen.
    ovService.voorzieningen(code, signal).catch(() => []),
  ]);
  return plattegrond && { code, naam, plattegrond, voorzieningen };
}

/** Wat de wereld zelf ophaalt als er een trein komt, en als je ermee meerijdt. */
export const WERELDBRON: Wereldbron = {
  haalTrein: (code, { rit, gepland }) => ovService.treinOpPerron(rit, code, gepland),
  etappe: (code, vertrek) => zoekEtappe(ovService, { id: code }, vertrek),
  lijn: (stops) => ovService.ritlijn(stops.map(({ halteId, spoor }) => ({ station: halteId, spoor }))),
  haalStation: (code, naam) => haalStation(code, naam),
  wegen: zoekkaart.wegen,
};
