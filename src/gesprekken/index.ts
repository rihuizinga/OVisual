import type { Aard, Dienstzinnen, Gesprek, LosseZin, Marktkraam, Omroepgrapje, Uitwisseling } from '@/lib/gesprek';

/** Inhoud van de gesprekken. Elk bestand in `verhalen/` is een eigen pakketje dat pas geladen wordt als het nodig is. */
const BESTANDEN = import.meta.glob<Gesprek[]>('./verhalen/**/*.ts', { import: 'default' });

const naam = (pad: string) => pad.replace(/^.*\/(.+)\.ts$/, '$1');

export const THEMAS: readonly string[] = Object.keys(BESTANDEN).map(naam);

/** Laadt een paar thema's, of alles. Vite bewaart wat al geladen is. */
export async function laadGesprekken(themas: readonly string[] = THEMAS): Promise<Gesprek[]> {
  const laders = Object.entries(BESTANDEN).filter(([pad]) => themas.includes(naam(pad)));
  return (await Promise.all(laders.map(([, laad]) => laad()))).flat();
}

export const laadUitwisselingen = async (): Promise<readonly Uitwisseling[]> => (await import('./kort/uitwisselingen')).UITWISSELINGEN;
export const laadLosseZinnen = async (): Promise<readonly LosseZin[]> => (await import('./kort/losseZinnen')).LOSSE_ZINNEN;
export const laadDienstzinnen = async (): Promise<Dienstzinnen> => (await import('./kort/dienst')).DIENSTZINNEN;
export const laadControlezinnen = async (): Promise<readonly LosseZin[]> => (await import('./kort/controle')).CONTROLEZINNEN;
export const laadZwartrijzinnen = async () => (await import('./kort/zwartrijden')).ZWARTRIJZINNEN;
export const laadFietsdiefstalzinnen = async () => (await import('./kort/fietsdiefstal')).FIETSDIEFSTALZINNEN;
export const laadStadszinnen = async () => (await import('./kort/stad')).STADSZINNEN;
export const laadPubliekszinnen = async () => (await import('./kort/publiek')).PUBLIEKSZINNEN;
export const laadBootzinnen = async () => (await import('./kort/boot')).BOOTZINNEN;
export const laadRondvaart = async () => (await import('./kort/rondvaart')).RONDVAART;
export const laadMarktkreten = async (): Promise<Readonly<Record<Marktkraam, readonly string[]>>> =>
  (await import('./kort/markt')).MARKTKRETEN;
export const laadOmroepgrapjes = async (): Promise<readonly Omroepgrapje[]> => (await import('./omroep/grapjes')).OMROEPGRAPJES;
export const laadBotszinnen = async (): Promise<Readonly<Record<Aard, readonly string[]>>> =>
  (await import('./kort/botsing')).BOTSZINNEN;
