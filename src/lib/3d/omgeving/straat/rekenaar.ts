import { rekenStraat, type Straatuitkomst, type Straatvraag } from './rekenStraat';
import type { Straatopdracht } from './werker';

/** Een pixel is dan zo'n 40 centimeter: genoeg voor de kleur van een straat. */
const FOTO_PX = 2048;

function startWerker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    return new Worker(new URL('./werker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
}

async function verklein(beeld: HTMLImageElement | null, maat: number): Promise<Straatopdracht['foto']> {
  if (!beeld?.width || typeof OffscreenCanvas === 'undefined') return null;
  try {
    const klein = await createImageBitmap(beeld, { resizeWidth: FOTO_PX, resizeHeight: FOTO_PX, resizeQuality: 'medium' });
    return { beeld: klein, maat };
  } catch {
    return null;
  }
}

/** Rekent de straten uit op de achtergrond, zodat het beeld niet hapert. Lukt dat niet, dan hier en zonder tint uit de foto. */
export async function berekenStraat(
  vraag: Straatvraag, beeld: HTMLImageElement | null, start: () => Worker | null = startWerker,
): Promise<Straatuitkomst> {
  const werker = start();
  if (!werker) return rekenStraat(vraag, null);
  const foto = await verklein(beeld, vraag.straal * 2);
  return new Promise((klaar) => {
    const af = (uit: Straatuitkomst) => {
      werker.terminate();
      klaar(uit);
    };
    werker.onmessage = ({ data }: MessageEvent<Straatuitkomst>) => af(data);
    werker.onerror = () => af(rekenStraat(vraag, null));
    const opdracht: Straatopdracht = { vraag, foto };
    werker.postMessage(opdracht, foto ? [foto.beeld] : []);
  });
}
