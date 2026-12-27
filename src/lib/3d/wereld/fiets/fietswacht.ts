import type { Fietswacht } from '@/lib/3d/reizigers';
import type { Doek } from '../bouw/doek';
import type { Meefietsen } from './meefietsen';

/** Wat de politie van een gestolen fiets weet. */
export const maakFietswacht = (fiets: () => Meefietsen, kijker: Doek['kijker'], bijBericht: (tekst: string) => void): Fietswacht => ({
  gestolen: () => fiets().diefstal.bezig(), heeft: () => fiets().heeft(), teruggeven: () => fiets().diefstal.teruggeven(),
  kijkt: () => kijker.kijk.hoek, bijBericht,
});
