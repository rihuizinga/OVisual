import { useEffect, useRef, useState, type RefObject } from 'react';
import { DUIM_PX } from '@/lib/3d/wereld/bediening';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Vertrek, Weer } from '@/services/ov/types';
import { maakWereld, type Luisteraars, type Wereld, type Wereldmelding } from './maakWereld';

export type Laadstand = 'laden' | 'klaar' | 'geen-3d';

export interface Wereldinvoer {
  gegevens: Stationsgegevens;
  weer: Weer | null;
  /** Null zolang de vertrektijden niet bekend zijn; dan blijven de borden leeg. */
  vertrekken: Vertrek[] | null;
}

const BERICHT_MS = 4000;

/** Zet de ring onder je duim. Rechtstreeks in de pagina, want dit gebeurt bij elke beweging. */
function toonDuim(ring: HTMLElement | null, duim: Parameters<Luisteraars['bijDuim']>[0]) {
  if (!ring) return;
  ring.hidden = duim === null;
  if (!duim) return;
  const ver = Math.max(1, Math.hypot(duim.dx, duim.dy) / DUIM_PX);
  const maten = { '--x': duim.x, '--y': duim.y, '--dx': duim.dx / ver, '--dy': duim.dy / ver };
  for (const [naam, px] of Object.entries(maten)) ring.style.setProperty(naam, `${px}px`);
}

type Vak = RefObject<HTMLDivElement | null>;

/** Laat de wereld leven zolang dit scherm open is, en houdt bij wat het scherm moet weten. */
export function useWereld(houder: Vak, ring: Vak, { gegevens, weer, vertrekken }: Wereldinvoer) {
  const [wereld, setWereld] = useState<Wereld | null>(null);
  const [stand, setStand] = useState<Laadstand>('laden');
  const [melding, setMelding] = useState<Wereldmelding>({ waar: '', vliegt: false });
  const [bericht, setBericht] = useState('');
  const [sprong, setSprong] = useState(0);
  const wis = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    // Een vers canvas per keer: een opgeruimd canvas kan niet opnieuw 3D tonen.
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'Loop rond met de pijltjes. Draai met Q en E, zoom met plus en min.');
    houder.current!.append(canvas);
    let open = true;
    let nieuw: Wereld | null = null;
    // Eerst het laadbericht tekenen, dan pas bouwen: dat houdt de telefoon even bezig.
    const begin = setTimeout(() => {
      try {
        nieuw = maakWereld(canvas, gegevens, {
          bijMelding: setMelding,
          bijBericht(tekst) {
            clearTimeout(wis.current);
            setBericht(tekst);
            wis.current = setTimeout(() => setBericht(''), BERICHT_MS);
          },
          bijDuim: (duim) => toonDuim(ring.current, duim),
          bijSprong: () => setSprong((keer) => keer + 1),
        });
        setWereld(nieuw);
        void nieuw.klaar.then(() => open && setStand('klaar'));
      } catch (fout) {
        console.error(fout);
        setStand('geen-3d');
      }
    }, 30);
    return () => {
      open = false;
      clearTimeout(begin);
      clearTimeout(wis.current);
      nieuw?.opruimen();
      canvas.remove();
      setWereld(null);
      setStand('laden');
    };
  }, [houder, ring, gegevens]);

  useEffect(() => wereld?.zetWeer(weer), [wereld, weer]);

  useEffect(() => {
    if (vertrekken) wereld?.zetVertrekken(vertrekken);
  }, [wereld, vertrekken]);

  return { wereld, stand, melding, bericht, sprong };
}
