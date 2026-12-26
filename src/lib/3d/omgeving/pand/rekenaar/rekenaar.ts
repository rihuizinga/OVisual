import type * as THREE from 'three';
import type { Fotobeeld } from '../../fotobeeld';
import { pakIn, type Ingepakt } from '../pakIn';
import type { Buurt, Tegelvorm } from '../typen';
import { fotoIsEr } from '../../luchtfoto';
import { verwerkVeilig } from './verwerkVeilig';
import type { Antwoord, Opdracht } from './werker';

/** Klein genoeg om snel te lezen, scherp genoeg voor de kleur van een dak. */
const FOTO_PX = 1024;

export interface Pandrekenaar {
  /** Geeft null als er intussen gestopt is; dan hoeft niemand de tegel meer te zien. */
  verwerk: (tegel: Tegelvorm) => Promise<Ingepakt | null>;
  /** Vanaf nu komen dakkleuren uit deze luchtfoto; `maat` is de breedte in meters. */
  zetFoto: (foto: THREE.Texture, maat: number) => Promise<void>;
  zetBuurt: (deel: Partial<Buurt>) => void;
  stop: () => void;
}

function startWerker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    return new Worker(new URL('./werker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
}

/** Safari voor 16.4 kan op de achtergrond niet tekenen; dan lezen we de foto hier en sturen we de pixels. */
function leesFotoHier(beeld: HTMLImageElement, maat: number): Fotobeeld | null {
  const doek = document.createElement('canvas');
  doek.width = doek.height = FOTO_PX;
  const pen = doek.getContext('2d', { willReadFrequently: true });
  if (!pen) return null;
  pen.drawImage(beeld, 0, 0, FOTO_PX, FOTO_PX);
  return { pixels: pen.getImageData(0, 0, FOTO_PX, FOTO_PX).data, zijde: FOTO_PX, maat };
}

/** Rekent gevels en daken uit op de achtergrond, zodat het beeld niet hapert. Lukt dat niet, dan gewoon hier. */
export function maakPandrekenaar(start: () => Worker | null = startWerker): Pandrekenaar {
  let werker = start();
  let buurt: Buurt = { kenmerken: {}, kaart: [], foto: null };
  let gestopt = false;
  let volgende = 0;
  let fotonummer = 0;
  const wachtend = new Map<number, { tegel: Tegelvorm; klaar: (uit: Ingepakt | null) => void }>();
  const geef = (nummer: number, uit: Ingepakt | null) => {
    wachtend.get(nummer)?.klaar(uit);
    wachtend.delete(nummer);
  };
  const stuur = (opdracht: Opdracht, overdracht: Transferable[] = []) => werker?.postMessage(opdracht, overdracht);
  const sluit = () => {
    werker?.terminate();
    werker = null;
  };

  if (werker) {
    werker.onmessage = ({ data }: MessageEvent<Antwoord>) => geef(data.nummer, data.uit);
    werker.onerror = () => {
      sluit();
      for (const [nummer, { tegel }] of [...wachtend]) geef(nummer, pakIn(verwerkVeilig(tegel, buurt)));
    };
  }
  return {
    verwerk: (tegel) => new Promise((klaar) => {
      if (gestopt) return klaar(null);
      const nummer = volgende++;
      wachtend.set(nummer, { tegel, klaar });
      if (werker) stuur({ soort: 'tegel', nummer, tegel });
      else geef(nummer, pakIn(verwerkVeilig(tegel, buurt)));
    }),
    async zetFoto(foto, maat) {
      if (gestopt || !fotoIsEr(foto)) return;
      const beeld = foto.image as HTMLImageElement;
      const deze = ++fotonummer;
      try {
        if (typeof OffscreenCanvas === 'undefined') {
          buurt = { ...buurt, foto: leesFotoHier(beeld, maat) };
          stuur({ soort: 'buurt', buurt: { foto: buurt.foto } });
          return;
        }
        const klein = await createImageBitmap(beeld, { resizeWidth: FOTO_PX, resizeHeight: FOTO_PX, resizeQuality: 'medium' });
        // Intussen kan er een andere plek gekozen zijn.
        if (deze !== fotonummer) return klein.close();
        stuur({ soort: 'foto', beeld: klein, maat }, [klein]);
      } catch {
        // Zonder leesbare foto blijven de geschatte dakkleuren staan.
      }
    },
    zetBuurt(deel) {
      if ('foto' in deel) fotonummer++;
      buurt = { ...buurt, ...deel };
      stuur({ soort: 'buurt', buurt: deel });
    },
    stop() {
      gestopt = true;
      sluit();
      for (const nummer of [...wachtend.keys()]) geef(nummer, null);
    },
  };
}
