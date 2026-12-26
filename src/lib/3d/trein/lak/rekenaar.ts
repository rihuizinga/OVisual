import { rekenHuid, type Huidbeelden, type Tekening } from './huidbeelden';

function startWerker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    return new Worker(new URL('./werker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
}

/** Rekent buitenkanten uit op de achtergrond, zodat het beeld niet stokt. Lukt dat niet, dan gewoon hier. */
export async function rekenHuiden(tekeningen: Tekening[], start: () => Worker | null = startWerker): Promise<Huidbeelden[]> {
  const werker = start();
  const uit = werker && await new Promise<Huidbeelden[] | null>((klaar) => {
    werker.onmessage = ({ data }: MessageEvent<Huidbeelden[]>) => klaar(data);
    werker.onerror = werker.onmessageerror = () => klaar(null);
    werker.postMessage(tekeningen);
  }).finally(() => werker.terminate());
  return uit ?? tekeningen.map(rekenHuid);
}
