import type { Bouwplaats } from '../basis/bouwplaats';

/** Straatmeubilair vlak voor de gevels, buiten de looproutes naar de deuren. */
export function bouwVoorplein(plaats: Bouwplaats) {
  plaats.laag = 'boven';
  for (const u of [-9.2, -1.4, 7.6]) plaats.plaats('plantenbak', 25.6, 0, u + 0.6, 90);
  for (const v of [-4.5, 1, 6.5]) plaats.plaats('fietsenrek', v, 0, 17.6, 180);
  for (const v of [-10, 10.8]) plaats.plaats('lantaarn', v, 0, 20.4, 180);
  for (const u of [-13.5, 0.2, 11.5]) plaats.plaats('lantaarn', 27.4, 0, u, 90);
  for (let i = 0; i < 7; i++) plaats.plaats('paaltje', 12.6 + i * 1.5, 0, 24.5, 0);
  plaats.plaats('steenbank', 25.4, 0, 0.2, 90);
  plaats.plaats('afvalbak', 25.4, 0, 2, 90);
}
