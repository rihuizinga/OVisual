import { useEffect, useRef, useState, type RefObject } from 'react';
import { REN_PX } from '@/lib/3d/wereld/bediening';
import { NIETS, type Gebruiksstand } from '@/lib/3d/wereld/gebruik/maakGebruik';
import type { Praatstand } from '@/lib/3d/reizigers';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Buitenspullen } from '@/lib/3d/omgeving/spullen';
import type { Grond } from '@/lib/wegen/grond';
import type { Haltevertrek, Vertrek, Weer } from '@/services/ov/types';
import { zetPlekken } from './dingen/zetPlekken';
import { zetWolk } from './zetWolk';
import { BEGINMELDING, type Luisteraars, type Wereldmelding } from '@/lib/3d/wereld/bouw/luisteraars';
import { maakWereld, type Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { WERELDBRON } from './ophalen/wereldbron';

/** `weg`: het toestel heeft het beeld afgepakt, bijvoorbeeld omdat het geheugen vol was. */
export type Laadstand = 'laden' | 'klaar' | 'geen-3d' | 'mislukt' | 'weg';

export interface Wereldinvoer {
  /** Het station waar je begint. */
  gegevens: Stationsgegevens;
  /** Je bent nu op dit station, bij het begin en na een treinreis. */
  onStation: Luisteraars['bijStation'];
  weer: Weer | null;
  /** De straten rond het station; die komen vaak wat later. */
  kaart: Grond | null;
  /** Bomen, lantaarns en bankjes; zonder is de straat gewoon leeg. */
  spullen: Buitenspullen | null;
  /** Null zolang de vertrektijden niet bekend zijn; dan blijven de borden leeg. */
  vertrekken: Vertrek[] | null;
  /** Bussen en trams bij het station; null als de tijden niet bekend zijn. */
  haltevertrekken: Haltevertrek[] | null;
}

const BERICHT_MS = 4000;
/** Een lange tekst, zoals op een infobord, blijft langer staan. */
const LEES_MS_PER_LETTER = 90;

/** Zet de ring onder je duim. Rechtstreeks in de pagina, want dit gebeurt bij elke beweging. */
function toonDuim(ring: HTMLElement | null, duim: Parameters<Luisteraars['bijDuim']>[0]) {
  if (!ring) return;
  ring.hidden = duim === null;
  if (!duim) return;
  // De knop loopt met je duim mee tot de buitenste ring, waar je harder vliegt.
  const ver = Math.max(1, Math.hypot(duim.dx, duim.dy) / REN_PX);
  ring.toggleAttribute('data-rent', duim.rent);
  const maten = { '--x': duim.x, '--y': duim.y, '--dx': duim.dx / ver, '--dy': duim.dy / ver };
  for (const [naam, px] of Object.entries(maten)) ring.style.setProperty(naam, `${px}px`);
}

/** Kan dit toestel 3D tonen? Zo weten we of een fout aan ons ligt of aan het toestel. */
function kan3d(): boolean {
  const beeld = document.createElement('canvas').getContext('webgl2');
  beeld?.getExtension('WEBGL_lose_context')?.loseContext();
  return beeld !== null;
}

// Een vers canvas per keer: een opgeruimd canvas kan niet opnieuw 3D tonen.
function maakCanvas(houder: HTMLElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', 'Ren rond met de pijltjes. Draai met Q en E, zoom met plus en min.');
  houder.append(canvas);
  return canvas;
}

type Vak = RefObject<HTMLDivElement | null>;

/** Delen van de pagina die elk beeld kunnen veranderen. */
export interface Vakken {
  houder: Vak;
  ring: Vak;
  /** De knoppen en stippen bij dingen in de wereld. */
  plekken: Vak;
  wolk: RefObject<HTMLParagraphElement | null>;
}

/** Geeft door wat er later binnenkomt of verandert terwijl je rondloopt. */
function useNieuws(wereld: Wereld | null, { weer, kaart, spullen, vertrekken, haltevertrekken }: Wereldinvoer) {
  useEffect(() => wereld?.zetWeer(weer), [wereld, weer]);

  useEffect(() => {
    if (kaart) wereld?.zetKaart(kaart);
  }, [wereld, kaart]);

  useEffect(() => {
    if (spullen) wereld?.zetSpullen(spullen);
  }, [wereld, spullen]);

  useEffect(() => {
    if (vertrekken) wereld?.zetVertrekken(vertrekken);
  }, [wereld, vertrekken]);

  useEffect(() => wereld?.zetHaltevertrekken(haltevertrekken), [wereld, haltevertrekken]);
}

/** Laat de wereld leven zolang dit scherm open is, en houdt bij wat het scherm moet weten. */
export function useWereld({ houder, ring, plekken, wolk }: Vakken, invoer: Wereldinvoer) {
  const { gegevens, onStation } = invoer;
  const [wereld, setWereld] = useState<Wereld | null>(null);
  const [stand, setStand] = useState<Laadstand>('laden');
  const [melding, setMelding] = useState<Wereldmelding>(BEGINMELDING);
  const [bericht, setBericht] = useState('');
  const [gebruik, setGebruik] = useState<Gebruiksstand>(NIETS);
  const [gesprek, setGesprek] = useState<Praatstand | null>(null);
  const [sprong, setSprong] = useState(0);
  const [poging, setPoging] = useState(0);
  const wis = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const canvas = maakCanvas(houder.current!);
    let [open, nieuw]: [boolean, Wereld | null] = [true, null];
    onStation(gegevens);
    canvas.addEventListener('webglcontextlost', () => {
      if (!open) return;
      setStand('weg');
      setMelding(BEGINMELDING);
      setGebruik(NIETS);
    });
    // Eerst het laadbericht tekenen, dan pas bouwen: dat houdt de telefoon even bezig.
    const begin = setTimeout(() => {
      try {
        nieuw = maakWereld(canvas, gegevens, {
          bron: WERELDBRON,
          bijStation: onStation,
          bijMelding: setMelding,
          bijGebruik: setGebruik,
          bijPlekken: (nu) => zetPlekken(plekken.current, nu),
          bijGesprek: setGesprek,
          bijWolk: (nu) => zetWolk(wolk.current, nu),
          bijBericht(tekst) {
            clearTimeout(wis.current);
            setBericht(tekst);
            wis.current = setTimeout(() => setBericht(''), Math.max(BERICHT_MS, tekst.length * LEES_MS_PER_LETTER));
          },
          bijDuim: (duim) => toonDuim(ring.current, duim),
          bijSprong: () => setSprong((keer) => keer + 1),
        });
        setWereld(nieuw);
        void nieuw.klaar.then(() => open && setStand((nu) => (nu === 'laden' ? 'klaar' : nu)));
      } catch (fout) {
        console.error(fout);
        setStand(kan3d() ? 'mislukt' : 'geen-3d');
      }
    }, 30);
    return () => {
      open = false;
      clearTimeout(begin);
      clearTimeout(wis.current);
      nieuw?.opruimen();
      canvas.remove();
      setGesprek(null);
      setWereld(null);
      setStand('laden');
    };
  }, [houder, ring, plekken, wolk, gegevens, onStation, poging]);

  useNieuws(wereld, invoer);

  return { wereld, stand, melding, bericht, gebruik, gesprek, sprong, opnieuw: () => setPoging((keer) => keer + 1) };
}
