import type { Omroep, Omroepplek } from './stationsomroep';
import type { Wachtrij } from './wachtrij';

const GONG_S = 1.7;
/** Leestijd als er geen stem is, en de grens waarna we niet meer op de stem wachten. */
const [LEES_BASIS_S, LEES_PER_TEKEN_S] = [2.5, 0.065];
const MAX_KEER_LEESTIJD = 2.5;
/** Na de echte omroep is het even stil voor het grapje. */
const VOOR_GRAP_S = 0.8;

export interface Spreker {
  /** Geeft false als er niet gesproken kan worden; `klaar` komt dan nooit. `volume` is hoe goed je de omroep hoort waar je staat. */
  zeg: (spraak: string, volume: number, klaar: () => void, plek: Omroepplek) => boolean;
  stop: () => void;
}

/** Stem van het apparaat zelf. Die kan niet door Web Audio, dus krijgt hij geen galm; alleen het volume kunnen we kiezen. */
export function maakSpreker(synth: SpeechSynthesis | undefined = globalThis.speechSynthesis): Spreker {
  const stem = () => {
    const nederlands = synth?.getVoices().filter(({ lang }) => /^nl[-_]?/i.test(lang)) ?? [];
    return nederlands.find(({ lang }) => /^nl[-_]NL$/i.test(lang)) ?? nederlands[0];
  };
  return {
    zeg(spraak, volume, klaar) {
      const voice = stem();
      if (!synth || !voice || volume <= 0.01) return false;
      const zin = new SpeechSynthesisUtterance(spraak);
      Object.assign(zin, { voice, lang: voice.lang, rate: 0.95, volume: Math.min(1, volume), onend: klaar, onerror: klaar });
      synth.speak(zin);
      return true;
    },
    stop: () => synth?.cancel(),
  };
}

export interface Omroepregel {
  plek: Omroepplek;
  tekst: string;
}

/** Iets wat na het bericht komt, zonder nieuwe gong. */
export interface Toegift {
  tekst: string;
  zeg: Spreker['zeg'];
  /** Onwaar als het nu niet kan klinken; dan blijft het ook uit beeld. */
  kan: () => boolean;
  begint: () => void;
}

interface Uitvoering {
  /** Vraag dit aan het begin van elk bericht, zodat er tijd is om de stem op te halen. */
  toegift?: (omroep: Omroep) => Toegift | null;
  spreker: Spreker;
  gong: (plek: Omroepplek) => void;
  /** Volume van 0 tot 1 op de plek waar je nu staat. */
  volume: (plek: Omroepplek) => number;
  /** Tekst voor in beeld; null als het bericht voorbij is. Komt ook als het geluid uit staat. */
  toon: (regel: Omroepregel | null) => void;
}

interface Lopend {
  omroep: Omroep;
  begin: number;
  stand: 'gong' | 'stem' | 'lezen' | 'klaar';
  zeg: Spreker['zeg'];
  /** Wat hierna nog komt; bij de toegift zelf is dat niets meer. */
  straks: Toegift | null;
  isToegift?: boolean;
}

/** De toegift wordt zelf een bericht, dat zonder gong vlak na het vorige komt. */
const alsBericht = (omroep: Omroep, { tekst, zeg }: Toegift, nu: number): Lopend => ({
  omroep: { ...omroep, tekst, spraak: tekst }, begin: nu - (GONG_S - VOOR_GRAP_S) * 1000, stand: 'gong', zeg, straks: null, isToegift: true,
});

/** Voert de wachtrij uit: gong, dan de stem, met de hele tijd de tekst in beeld. */
export function maakOmroeper(rij: Wachtrij, { spreker, gong, volume, toon, toegift }: Uitvoering) {
  let lopend: Lopend | null = null;
  let laatst = 0;

  function rondAf(nu: number) {
    lopend = null;
    toon(null);
    rij.klaar(nu);
  }

  function begin(nu: number) {
    const omroep = rij.volgende(nu);
    if (!omroep) return;
    lopend = { omroep, begin: nu, stand: 'gong', zeg: spreker.zeg, straks: toegift?.(omroep) ?? null };
    gong(omroep.plek);
    toon({ plek: omroep.plek, tekst: omroep.tekst });
  }

  /** Alleen als er niets anders te melden is. */
  function geefToe({ omroep, straks }: Lopend, nu: number): boolean {
    if (!straks || rij.aantal() > 0 || !straks.kan()) return false;
    lopend = alsBericht(omroep, straks, nu);
    straks.begint();
    toon({ plek: omroep.plek, tekst: straks.tekst });
    return true;
  }

  function spreek(bericht: Lopend) {
    // Ook een afgebroken stem meldt dat hij klaar is; dan moet de tekst juist blijven staan.
    const klaar = () => {
      if (bericht.stand === 'stem') bericht.stand = 'klaar';
    };
    const { omroep: { spraak, plek }, zeg } = bericht;
    bericht.stand = zeg(spraak, volume(plek), klaar, plek) ? 'stem' : 'lezen';
  }

  return {
    bezig: () => lopend !== null,
    ververs(nu: number) {
      laatst = nu;
      if (!lopend) return begin(nu);
      if (lopend.isToegift && rij.dringend()) {
        spreker.stop();
        return rondAf(nu);
      }
      const sec = (nu - lopend.begin) / 1000;
      if (lopend.stand === 'gong' && sec >= GONG_S) spreek(lopend);
      const leestijd = GONG_S + LEES_BASIS_S + lopend.omroep.tekst.length * LEES_PER_TEKEN_S;
      // Sommige browsers melden het einde van de stem nooit; dan gaan we na een ruime tijd zelf verder.
      const grens = lopend.stand === 'stem' ? leestijd * MAX_KEER_LEESTIJD : leestijd;
      if (lopend.stand !== 'klaar' && sec < grens) return;
      if (lopend.stand === 'stem') spreker.stop();
      if (!geefToe(lopend, nu)) rondAf(nu);
    },
    /** Zet de stem uit; de tekst blijft vanaf nu nog een hele leestijd staan. */
    zwijg() {
      if (lopend?.stand !== 'stem') return;
      lopend.stand = 'lezen';
      lopend.begin = laatst - GONG_S * 1000;
      spreker.stop();
    },
    stop(nu: number) {
      spreker.stop();
      if (lopend) rondAf(nu);
    },
  };
}
