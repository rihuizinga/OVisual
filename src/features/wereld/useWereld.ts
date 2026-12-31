import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { REN_PX } from '@/lib/3d/wereld/bediening';
import { NIETS, type Gebruiksstand } from '@/lib/3d/wereld/gebruik/maakGebruik';
import type { Rijmeter } from '@/lib/3d/wereld/typen';
import type { Praatstand } from '@/lib/3d/reizigers';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Buitenspullen } from '@/lib/3d/omgeving/spullen';
import type { Straatbeeld } from '@/lib/3d/omgeving/straatbeeld';
import type { Grond } from '@/lib/wegen/grond';
import type { Haltevertrek, Vertrek, Weer } from '@/services/ov/types';
import { meldStoring } from '@/services/storing';
import { zetPlekken } from './dingen/zetPlekken';
import { zetWolk } from './zetWolk';
import { BEGINMELDING, type Luisteraars, type Wereldmelding } from '@/lib/3d/wereld/bouw/luisteraars';
import type { Beginkeuze, Plekbriefje } from '@/lib/3d/wereld/bouw/herstel';
import { maakUitvalteller } from '@/lib/3d/herstel/uitval';
import type { Laadnieuws } from '@/lib/3d/wereld/laden/klaarzetter';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { bouwOp } from './beeld/bouwOp';
import { NIETS_KLAAR } from './beeld/Laadscherm';
import { laterZin } from './beeld/laadtekst';
import { WERELDBRON } from './ophalen/wereldbron';

/** `terug`: het toestel pakte het beeld af, en het komt er zo weer aan. `weg`: dat gebeurde te vaak achter elkaar. */
export type Laadstand = 'laden' | 'klaar' | 'geen-3d' | 'mislukt' | 'weg' | 'terug';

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
  /** Verkeersborden; niet elk station heeft ze. */
  straatbeeld: Straatbeeld | null;
  /** Null zolang de vertrektijden niet bekend zijn; dan blijven de borden leeg. */
  vertrekken: Vertrek[] | null;
  /** Bussen en trams bij het station; null als de tijden niet bekend zijn. */
  haltevertrekken: Haltevertrek[] | null;
  /** Waar je was toen je naar een ander scherm ging; daar begin je weer. */
  briefje: Plekbriefje;
  /** De plek die je op de kaart koos; moet stabiel zijn. Null is gewoon bij het station. */
  begin: Beginkeuze | null;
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

function standNa(fout: unknown): Laadstand {
  console.error(fout);
  meldStoring({ soort: 'fout', fout });
  return kan3d() ? 'mislukt' : 'geen-3d';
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
function useNieuws(wereld: Wereld | null, { weer, kaart, spullen, straatbeeld, vertrekken, haltevertrekken }: Wereldinvoer) {
  useEffect(() => wereld?.zetWeer(weer), [wereld, weer]);

  useEffect(() => {
    if (kaart) wereld?.zetKaart(kaart);
  }, [wereld, kaart]);

  useEffect(() => {
    if (spullen) wereld?.zetSpullen(spullen);
  }, [wereld, spullen]);

  useEffect(() => {
    if (straatbeeld) wereld?.zetStraatbeeld(straatbeeld);
  }, [wereld, straatbeeld]);

  useEffect(() => {
    if (vertrekken) wereld?.zetVertrekken(vertrekken);
  }, [wereld, vertrekken]);

  useEffect(() => wereld?.zetHaltevertrekken(haltevertrekken), [wereld, haltevertrekken]);
}

const gelijk = (a: Rijmeter | null, b: Rijmeter | null) =>
  a === b || (a !== null && b !== null && a.kmu === b.kmu && a.hard === b.hard && a.achteruit === b.achteruit);

/** Wat het scherm van de wereld moet weten. */
function useStanden() {
  const [melding, setMelding] = useState<Wereldmelding>(BEGINMELDING);
  const [bericht, setBericht] = useState('');
  const [gebruik, setGebruik] = useState<Gebruiksstand>(NIETS);
  const [gesprek, setGesprek] = useState<Praatstand | null>(null);
  const [sprong, setSprong] = useState(0);
  const [meter, setMeter] = useState<Rijmeter | null>(null);
  const wis = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [luister] = useState(() => ({
    bijMelding: setMelding,
    bijGebruik: setGebruik,
    bijGesprek: setGesprek,
    bijMeter: (nieuw: Rijmeter | null) => setMeter((nu) => (gelijk(nu, nieuw) ? nu : nieuw)),
    bijBericht(tekst: string) {
      clearTimeout(wis.current);
      setBericht(tekst);
      wis.current = setTimeout(() => setBericht(''), Math.max(BERICHT_MS, tekst.length * LEES_MS_PER_LETTER));
    },
    bijSprong: () => setSprong((keer) => keer + 1),
  }));
  const [leeg] = useState(() => () => {
    clearTimeout(wis.current);
    setBericht('');
    setMelding(BEGINMELDING);
    setGebruik(NIETS);
    setGesprek(null);
    setMeter(null);
  });
  return { standen: { melding, bericht, gebruik, gesprek, sprong, meter }, luister, leeg };
}

/** Laat de wereld leven zolang dit scherm open is. Pakt het toestel het beeld af, dan komt hij vanzelf terug op dezelfde plek. */
export function useWereld({ houder, ring, plekken, wolk }: Vakken, invoer: Wereldinvoer) {
  const { gegevens, begin, onStation, briefje } = invoer;
  const [wereld, setWereld] = useState<Wereld | null>(null);
  const [stand, setStand] = useState<Laadstand>('laden');
  const { standen, luister, leeg } = useStanden();
  const [poging, setPoging] = useState(0);
  const [nieuws, setNieuws] = useState<Laadnieuws>(NIETS_KLAAR);
  const [magWeer] = useState(maakUitvalteller);
  /** Viel het beeld weg? Dan bouwen we rustiger op. */
  const viel = useRef(false);

  useEffect(() => {
    onStation(briefje.plek?.gegevens ?? gegevens);
    let later = '';
    const weg = bouwOp({
      houder: houder.current!, gegevens, begin, briefje, naUitval: viel.current,
      luister: {
        ...luister,
        bron: WERELDBRON,
        bijStation: onStation,
        bijPlekken: (nu) => zetPlekken(plekken.current, nu),
        bijWolk: (nu) => zetWolk(wolk.current, nu),
        bijDuim: (duim) => toonDuim(ring.current, duim),
        bijLaden(nu) {
          later = laterZin(nu);
          setNieuws(nu);
        },
      },
      bijWereld: setWereld,
      bijKlaar(bericht) {
        setStand('klaar');
        const tekst = [bericht, later].filter(Boolean).join(' ');
        if (tekst) luister.bijBericht(tekst);
      },
      bijUitval() {
        if (magWeer(Date.now())) {
          viel.current = true;
          return setPoging((keer) => keer + 1);
        }
        setStand('weg');
        leeg();
      },
      bijFout(fout) {
        setStand(standNa(fout));
      },
    });
    return () => {
      weg();
      leeg();
      setWereld(null);
      setNieuws(NIETS_KLAAR);
      setStand(viel.current ? 'terug' : 'laden');
    };
  }, [houder, ring, plekken, wolk, gegevens, begin, onStation, briefje, luister, leeg, magWeer, poging]);

  useNieuws(wereld, invoer);

  const opnieuw = useCallback(() => {
    viel.current = false;
    setPoging((keer) => keer + 1);
  }, []);
  return { wereld, stand, nieuws, ...standen, opnieuw };
}
