import { maakKlant, volgendeWinkelstap, type Klant } from '@/lib/winkel/mensen/klant';
import { maakMedewerker, volgendePersoneelsstap } from '@/lib/winkel/mensen/personeel';
import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Winkelruimte, Winkelstap } from '@/lib/winkel/mensen/stap';
import { beginRoute, maakDrukte, volgRoute, type Drukte, type Loper, type Omstander } from '../../navigatie';
import type { Houding, Navigatie, Plaats, Stand } from '../../wereld/typen';

interface Opzet {
  ruimte: Winkelruimte;
  navigatie: Navigatie;
  toeval: () => number;
  klanten: number;
  personeel?: number;
  /** Naam van de winkel, om id's uniek te houden. */
  naam: string;
}

/** Iemand in de winkel. Verandert steeds zelf; teken wie `aanwezig` is. */
export interface Winkelmens {
  readonly id: string;
  readonly soort: 'klant' | 'personeel';
  aanwezig: boolean;
  houding: Houding;
  /** Wat diegene doet, zoals "in de rij". */
  bezigheid: string;
}

interface Speler extends Winkelmens {
  loper: Loper;
  stap: Winkelstap | null;
  /** Seconden tot de volgende stap, of tot iemand binnenkomt. */
  nog: number;
  /** Seconden onderweg naar dit doel, en hoelang daarvan al vlakbij. */
  onderweg: number;
  nabij: number;
  vraag: () => Winkelstap;
}

const TEMPO = { klant: 1.15, personeel: 1.05 };
const NIEUW_NA_SEC = [4, 22] as const;
const GEEN_WEG_SEC = 1.5;
/** Staat er iemand in de weg, dan maak je jezelf steeds smaller tot je erlangs kunt. */
const [BREED_M, SMALST_M] = [0.3, 0.05];
/** Zo dichtbij is ook goed als het precieze plekje bezet blijkt. */
const [DICHTBIJ_M, NABIJ_SEC] = [0.7, 3];
/** Zo lang duurt een gewoon loopje hooguit; daarna zoekt iemand telkens opnieuw een weg. */
const [LANG_SEC, OPNIEUW_SEC] = [18, 3];

const plaatsVan = ({ x, y, z }: Stand): Plaats => ({ x, y, z });

function begin(speler: Speler, navigatie: Navigatie): Winkelstap {
  const stap = speler.vraag();
  [speler.stap, speler.nog, speler.bezigheid] = [stap, stap.duur, stap.naam];
  [speler.onderweg, speler.nabij] = [0, 0];
  if (!stap.doel) return stap;
  const { plek, hoek, tempo } = speler.loper;
  const route = navigatie.route(plek, plaatsVan(stap.doel));
  // Zonder bekende weg blijft iemand staan; daarna komt er vanzelf een nieuwe stap.
  speler.loper = beginRoute(plek, route ?? [plek], tempo, hoek);
  if (!route) speler.nog += GEEN_WEG_SEC;
  return stap;
}

/** Lukt het laatste stukje niet, dan is vlakbij ook goed. Verder weg: een nieuwe route, en je steeds smaller maken. */
function dringDoor(speler: Speler, doel: Stand, navigatie: Navigatie, sec: number, vast: boolean) {
  const { loper } = speler;
  const nabij = Math.hypot(doel.x - loper.plek.x, doel.z - loper.plek.z) < DICHTBIJ_M;
  speler.onderweg += sec;
  speler.nabij = nabij ? speler.nabij + sec : 0;
  const teLang = speler.onderweg > LANG_SEC;
  if (!vast && !teLang && speler.nabij < NABIJ_SEC) return;
  if (teLang) speler.onderweg -= OPNIEUW_SEC;
  loper.route = (nabij ? null : navigatie.route(loper.plek, plaatsVan(doel))) ?? [loper.plek];
  [loper.volgende, loper.stil, loper.terug] = [1, 0, false];
  loper.straal = Math.max(SMALST_M, (loper.straal ?? BREED_M) / 2);
}

/** Eén stukje lopen, of draaien naar waar je moet kijken als je er bent. */
function loop(speler: Speler, { doel, gebaar }: Winkelstap, navigatie: Navigatie, drukte: Drukte, sec: number) {
  const { loper } = speler;
  const voortgang = volgRoute(navigatie, loper, sec, drukte);
  if (voortgang !== 'klaar' && doel) dringDoor(speler, doel, navigatie, sec, voortgang === 'vast');
  if (voortgang === 'klaar' && doel) {
    const verschil = kortsteDraai(doel.hoek - loper.hoek);
    loper.hoek += verschil * Math.min(1, sec * 6);
  }
  const snelheid = Math.hypot(loper.vx, loper.vz);
  const lopend = snelheid > 0.1 ? 'lopen' : 'staan';
  Object.assign(speler.houding, { ...loper.plek, hoek: loper.hoek, snelheid, gebaar: voortgang === 'klaar' ? gebaar : lopend });
  return voortgang;
}

/** Laat klanten en personeel echt door de winkel lopen: over de vloer, om elkaar heen, en met dezelfde spullen en kassa's als jij. */
export function maakWinkelmensen({ ruimte, navigatie, toeval, klanten, personeel = 1, naam }: Opzet) {
  const { staat, plekken } = ruimte;
  const drukte = maakDrukte();
  let beurt = 0;

  function maakSpeler(id: string, soort: Speler['soort'], sta: Stand, vraag: () => Winkelstap, nog: number): Speler {
    const loper = beginRoute(plaatsVan(sta), [plaatsVan(sta)], TEMPO[soort], sta.hoek);
    const houding: Houding = { ...sta, gebaar: 'staan', snelheid: 0 };
    return { id, soort, aanwezig: soort === 'personeel', houding, bezigheid: '', loper, stap: null, nog, onderweg: 0, nabij: 0, vraag };
  }

  const ploeg = plekken.personeel.slice(0, personeel).map((sta, post) => {
    const medewerker = maakMedewerker(`${naam}-personeel-${post}`, post, toeval);
    return maakSpeler(medewerker.id, 'personeel', sta, () => volgendePersoneelsstap(medewerker, ruimte), 0);
  });
  const bezoekers = Array.from({ length: klanten }, (_, i) => {
    const klant: Klant = maakKlant(`${naam}-klant-${i}`, toeval);
    return maakSpeler(klant.id, 'klant', plekken.buiten, () => volgendeWinkelstap(klant, ruimte), i * 5 + toeval() * 4);
  });
  const iedereen = [...ploeg, ...bezoekers];

  /** Klaar in de winkel: na een tijdje komt er op deze plek iemand anders binnen. */
  function vertrek(speler: Speler) {
    staat.vertrek(speler.id);
    speler.aanwezig = false;
    speler.stap = null;
    speler.nog = NIEUW_NA_SEC[0] + toeval() * (NIEUW_NA_SEC[1] - NIEUW_NA_SEC[0]);
    const nieuw = maakKlant(speler.id, toeval);
    speler.vraag = () => volgendeWinkelstap(nieuw, ruimte);
  }

  function binnen(speler: Speler) {
    // Om de beurt een stukje opzij, zodat niemand op dezelfde plek verschijnt.
    const { buiten } = plekken;
    const opzij = ((beurt++ % 3) - 1) * 0.6;
    const plek = navigatie.stap(plaatsVan(buiten), Math.cos(buiten.hoek) * opzij, Math.sin(buiten.hoek) * opzij);
    speler.loper = beginRoute(plek, [plek], TEMPO.klant, buiten.hoek + Math.PI);
    speler.aanwezig = true;
  }

  function beweeg(speler: Speler, sec: number) {
    if (!speler.aanwezig) {
      speler.nog -= sec;
      if (speler.nog <= 0) binnen(speler);
      return;
    }
    if (speler.stap?.geldig?.() === false) speler.stap = null;
    const stap = speler.stap ?? begin(speler, navigatie);
    const voortgang = loop(speler, stap, navigatie, drukte, sec);
    if (voortgang !== 'klaar') return;
    speler.nog -= sec;
    if (speler.nog > 0) return;
    stap.doe?.();
    speler.stap = null;
    if (stap.klaar) vertrek(speler);
  }

  return {
    mensen: iedereen as readonly Winkelmens[],
    /** Waar iedereen staat; geef dit ook aan `ververs` van de winkel, voor de poortjes. */
    plekken: (): Plaats[] => iedereen.filter(({ aanwezig }) => aanwezig).map(({ loper }) => loper.plek),
    /** `anderen` zijn mensen om rekening mee te houden, zoals de speler. */
    stap(sec: number, anderen: readonly Omstander[] = []) {
      drukte.zet([...iedereen.filter(({ aanwezig }) => aanwezig).map(({ loper }) => loper), ...anderen]);
      iedereen.forEach((speler) => beweeg(speler, sec));
    },
  };
}

export type Winkelmensen = ReturnType<typeof maakWinkelmensen>;
