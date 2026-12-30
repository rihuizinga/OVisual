import type { Plaats } from '../wereld/typen';
import { stemkleurVan } from './bron/kort';
import { slaatNu } from './bron/toren';
import { maakGeluidskaart } from './geluidskaart';
import { maakInstellingen, type Instellingen } from './instellingen';
import { begrens } from './mix/plaatsing';
import { maakPoortalarm } from './moment/poortalarm';
import { plekVan } from './motor/doorlopend';
import { maakKlankwereld, type Klankwereld, type Motor } from './motor/motor';
import { maakGrapkeuze, maakToegift, type Grapbron } from './omroep/grapjes';
import { maakOmroeper, maakSpreker, type Omroepregel, type Spreker } from './omroep/omroeper';
import { maakOmroepstem } from './omroep/omroepstem';
import type { Omroep, Omroepplek } from './omroep/stationsomroep';
import { maakWachtrij } from './omroep/wachtrij';
import { maakSpreekbuis } from './stem/spreekbuis';
import { maakStemmen, type Stemmen } from './stem/stemmen';
import { volg, volgMensen } from './volgen';
import type {
  Klankmens, Kortsoort, Loopklank, Lusbron, Orgelbron, Plek, Ruimte, Stemkleur, Treinbron, Voetstap, Weerklank, Zone,
} from './typen';

/** Buiten dit gebied hoor en lees je de omroep van het station niet. */
const [OMROEP_TOT_M, OMROEP_TOT_HOOGTE_M] = [320, 45];
const MAX_STAP_S = 0.25;

interface Omgeving {
  maakContext?: () => AudioContext;
  instellingen?: Instellingen;
  spreker?: Spreker;
  stemmen?: Stemmen;
  /** In milliseconden. */
  klok?: () => number;
  toeval?: () => number;
}

/** Hoe goed je een omroep hoort waar je nu bent, van 0 tot 1. */
function omroepbereik(plek: Omroepplek, ruimte: Ruimte, ik: Plaats): number {
  if (plek === 'trein' || ruimte === 'trein') return plek === 'trein' && ruimte === 'trein' ? 1 : 0;
  return begrens((OMROEP_TOT_M - Math.hypot(ik.x, ik.z)) / 120, 0, 1) * begrens(1 - ik.y / OMROEP_TOT_HOOGTE_M, 0, 1);
}

type DropEerste<T extends unknown[]> = T extends [unknown, ...infer Rest] ? Rest : never;

/** Wat er klinkt; dit mag je al vullen voordat het geluid aan is. */
function wereldknoppen(wereld: Klankwereld) {
  return {
    /** Laat een geluid bij een bewegend ding blijven, zoals `volg('koffer', figuur)`. */
    volg: (...ding: DropEerste<Parameters<typeof volg>>) => volg(wereld, ...ding),
    /** Geef alle mensen in de wereld; wie dichtbij is, krijgt stappen, een koffer en geroezemoes. */
    volgMensen: (wie: () => Iterable<Klankmens>) => volgMensen(wereld, wie),
    /** Regen van 0 tot 1, wind in meters per seconde, daglicht van 0 tot 1. */
    zetWeer: (weer: Weerklank) => void (wereld.weer = weer),
    /** Hoe jij loopt; daaruit komen je voetstappen. */
    zetSpeler: (loop: Loopklank) => void (wereld.loop = loop),
    /** Voor een doorlopend geluid. Geeft terug hoe je het weghaalt. */
    voegToe(bron: Lusbron) {
      wereld.lussen.add(bron);
      return () => void wereld.lussen.delete(bron);
    },
    /** Kerkklokken en carillon op de echte tijd. */
    voegTorenToe(plek: Plek, klok: () => number = Date.now) {
      const toren: Lusbron = { soort: 'toren', plek, klok, sterkte: () => Number(slaatNu(klok())) };
      wereld.lussen.add(toren);
      return () => void wereld.lussen.delete(toren);
    },
    /** Een draaiorgel dat speelt zolang `speelt()` waar is. Geeft terug hoe je het weghaalt. */
    voegOrgelToe(orgel: Orgelbron) {
      wereld.orgels.add(orgel);
      return () => void wereld.orgels.delete(orgel);
    },
    voegTreinToe(trein: Treinbron) {
      wereld.treinen.add(trein);
      return () => void wereld.treinen.delete(trein);
    },
  };
}

/** Pianotonen op de plek van de piano; staat het geluid uit, dan gebeurt er niets. */
function pianoknoppen(motor: () => Motor | null, zetRustig: (rustig: boolean) => void) {
  return {
    /** Zolang jij speelt, zijn stemmen om je heen stil; de omroep niet. */
    zetRustig,
    aan: (toets: number, kracht: number, plek: Plaats, over?: number) => motor()?.piano.aan(toets, kracht, plek, over),
    uit: (toets: number, over?: number) => motor()?.piano.uit(toets, over),
    stil: () => motor()?.piano.stil(),
    /** Vraag dit als iemand gaat zitten: dan komt de eerste toon meteen. */
    zetKlaar: (toetsen: readonly number[]) => motor()?.piano.zetKlaar(toetsen),
  };
}

/** Mensen die praten, en de medewerker die roept als een poortje alarm slaat. */
function spreekknoppen(wereld: Klankwereld, omgeving: Parameters<typeof maakSpreekbuis>[0]) {
  const spreekbuis = maakSpreekbuis(omgeving);
  return { ...spreekbuis, ...maakPoortalarm(wereld, omgeving.motor, spreekbuis) };
}

type Omroeplezer = (regel: Omroepregel | null) => void;

function omroepknoppen(lezers: Set<Omroeplezer>, zetGrapjes: (bron: Grapbron) => void, meld: (bericht: Omroep) => void) {
  return {
    /** Welke grapjes de omroeper nu mag maken. Hoe vaak, regelt het geluid zelf. */
    zetGrapjes,
    /** Zet berichten in de rij. Dubbele, verlopen en hier niet te horen berichten vallen vanzelf weg. */
    roepOm: (...berichten: readonly Omroep[]) => berichten.forEach(meld),
    /** Tekst voor in beeld, ook als het geluid uit staat; null als het bericht voorbij is. */
    bijOmroep(lees: Omroeplezer) {
      lezers.add(lees);
      return () => void lezers.delete(lees);
    },
  };
}

/** Korte klanken op een plek. */
const losseKlanken = (motor: ReturnType<typeof maakGeluidskaart>['motor']) => ({
  speel: (soort: Kortsoort, plek?: Plek, zone?: Zone) => void motor()?.speel(soort, plek && plekVan(plek), zone),
  /** Iemand klapt één keer in zijn handen. `wie` geeft ieder een vaste eigen klank, `hard` is van 0 tot 1. */
  klap: (wie: number, hard: number, plek: Plaats) => void motor()?.klap(wie, hard, plek),
  /** De voet van iemand anders komt neer. Niet samen met `volgMensen` voor dezelfde mens: dan hoor je twee stappen. */
  voetstap: (stap: Voetstap) => void motor()?.voetstap(stap),
});

/** Het geluid van de wereld. Alles is berekend: geen opnames en geen gongen, piepjes of teksten van NS. */
export function maakGeluid({
  maakContext, instellingen = maakInstellingen(), spreker = maakSpreker(), stemmen = maakStemmen(), klok = Date.now, toeval,
}: Omgeving = {}) {
  const wereld = maakKlankwereld();
  const rij = maakWachtrij();
  const lezers = new Set<Omroeplezer>();
  let ik: Plaats = { x: 0, y: 0, z: 0 };
  let rustig = false;
  const bereik = (plek: Omroepplek) => omroepbereik(plek, wereld.ruimte, ik);

  const schuif = () => instellingen.stand().volumes.omroepen;
  const stem = maakOmroepstem({ motor: () => kaart.motor(), stemmen, toestel: spreker, schuif });
  const volume = (plek: Omroepplek) => (kaart.actief() ? bereik(plek) : 0);
  const grapjes = maakGrapkeuze(toeval);
  const omroeper = maakOmroeper(rij, {
    spreker: stem, volume, toegift: maakToegift(grapjes, stem, (plek) => volume(plek) > 0.01),
    gong: (plek) => kaart.motor()?.gong(plek, bereik(plek)),
    toon: (regel) => lezers.forEach((lees) => lees(regel)),
  });
  const kaart = maakGeluidskaart({ maakContext, instellingen, wereld, omroep: omroeper.bezig, zwijg: omroeper.zwijg });

  const zone = (): Zone => (wereld.ruimte === 'trein' ? 'trein' : 'station');
  /** Zachte klanken bij een spreekwolkje; `wie` geeft iedereen een vaste eigen stem. */
  function babbel(tekst: string, wie: string | number | Stemkleur, plek: Plek) {
    kaart.motor()?.babbel(tekst, typeof wie === 'object' ? wie : stemkleurVan(wie), plekVan(plek), zone());
  }

  return {
    ...wereldknoppen(wereld),
    ...spreekknoppen(wereld, { motor: kaart.motor, stemmen, zone, babbel: (zin, { id, kleur = id }, plek) => babbel(zin, kleur, plek) }),
    ...omroepknoppen(lezers, grapjes.zetBron, (bericht) => {
      if (bereik(bericht.plek) <= 0.02) return;
      void stem.laad();
      rij.meld(bericht, klok());
    }),
    babbel,
    piano: pianoknoppen(kaart.motor, (aan) => void (rustig = aan)),
    instellingen,
    /** Alleen vanuit een tik of toets; meestal niet nodig, want elke eerste tik zet het geluid al aan. */
    start: kaart.start,
    /** Of er nu geluid uitkomt; voor een knop in het scherm. */
    actief: kaart.actief,
    /** Elk beeld: `ik` zijn je voeten, `kijkhoek` is 0 op het noorden en rechtsom. */
    ververs(sec: number, plek: Plaats, kijkhoek = 0) {
      ik = plek;
      omroeper.ververs(klok());
      const motor = kaart.motor();
      motor?.zetVolumes({ ...instellingen.stand().volumes, ...(rustig && { gesprekken: 0 }) }, false, omroeper.bezig());
      motor?.ververs(Math.min(sec, MAX_STAP_S), plek, kijkhoek);
    },
    /** In de trein hoor je het perron als de deuren open zijn. */
    zetRuimte(ruimte: Ruimte, deurenOpen = false) {
      wereld.deurenOpen = deurenOpen;
      const [was, wordt] = [wereld.ruimte === 'trein', ruimte === 'trein'];
      wereld.ruimte = ruimte;
      if (was === wordt) return;
      rij.wis();
      // De stem van het station praat gewoon door; binnen klinkt hij dof. De stem van het toestel kan dat niet.
      if (!stem.praat()) omroeper.stop(klok());
    },
    ...losseKlanken(kaart.motor),
    /** Hoeveel geluiden er nu klinken; voor de proefbank. */
    bezig: () => kaart.motor()?.bezig() ?? { lussen: 0, kort: 0, stemmen: 0, bytes: 0 },
    opruimen() {
      omroeper.stop(klok());
      lezers.clear();
      kaart.opruimen();
    },
  };
}

export type Geluid = ReturnType<typeof maakGeluid>;
