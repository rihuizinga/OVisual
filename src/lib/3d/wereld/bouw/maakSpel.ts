import type { Stand } from '@/lib/3d/wereld/typen';
import { maakGebruik } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { isTeZien, zoekTikplek } from '@/lib/3d/wereld/plaats/tikplek';
import type { Haltevertrek, Vertrek, Weer } from '@/services/ov/types';
import { maakActies, type Acties } from '../spel/acties';
import { maakBestemmingen } from '../spel/bestemmingen';
import { bordregels } from '../spel/bordregels';
import type { Wereldbouw } from '../spel/bouwWereld';
import type { Luisteraars } from './luisteraars';
import { maakDraai, maakStap, type Invoer } from './stap';

/** Wat er van buiten binnenkomt terwijl je rondloopt, en de piano: weer, vertrektijden, andere kleren en geluid aan of uit. */
function maakNieuws({ station, ik, klank, hemel, halte, bussen, piano, reizigers }: Wereldbouw) {
  return {
    /** De piano in de hal; null op een station zonder. */
    piano,
    kleedOm() {
      ik.kleed();
      klank.kleed();
    },
    praat: reizigers.praat,
    /** Of er geluid is; die keuze blijft bewaard. */
    geluid: klank.knop,
    zetWeer(weer: Weer | null) {
      hemel.zetWeer(weer);
      klank.zetWeer(weer);
      reizigers.zetWeer(weer);
    },
    zetHaltevertrekken: (vertrekken: readonly Haltevertrek[] | null) => bussen?.zetVertrekken(vertrekken),
    zetVertrekken(vertrekken: readonly Vertrek[]) {
      const regels = bordregels(vertrekken);
      station.wereld.zetVertrekken(regels);
      halte.zetVertrekken(vertrekken);
      // Een trein die niet rijdt, trekt geen reizigers.
      reizigers.zetVertrekken(regels.filter(({ melding }) => !melding));
    },
  };
}

/** Verbindt de knop voor alles wat je kunt gebruiken met je personage en je vinger. */
function maakDoen(bouw: Wereldbouw, { loopEnDoe }: Acties, luister: Luisteraars) {
  const { dingen, winkels, speler, station, kijker, toneel, reizigers, poortgang: { bedoelt } } = bouw;
  const { navigatie, ruimte } = station;
  reizigers.praat?.zetScherm(luister);
  const gebruik = maakGebruik({ dingen, speler, navigatie, tas: winkels.tashandelingen, loop: loopEnDoe, bedoelt, ...luister });
  function tikOp(x: number, y: number): boolean {
    const [oog, richting] = [toneel.camera.position, kijker.richting(x, y)];
    const vloer = zoekTikplek(oog, richting, navigatie, ruimte);
    const tot = vloer ? Math.hypot(vloer.x - oog.x, vloer.y - oog.y, vloer.z - oog.z) : Infinity;
    return gebruik.tik({ oog, richting, tot, zichtbaar: (plek) => isTeZien(oog, plek, ruimte) });
  }
  return { ...gebruik, tikOp };
}

/** Waar je nu heen kunt lopen. */
function maakLijst({ station, halte, bussen, speler, zitten }: Wereldbouw) {
  const vast = maakBestemmingen(station.wereld);
  return () => {
    if (bussen?.binnen()) return bussen.plekkenBinnen(speler.stand(), zitten.zitHier);
    const nu = halte.bestemmingen(speler.stand(), zitten.zitHier);
    return halte.rit() ? nu : [...nu, ...vast, ...(bussen?.bestemmingen() ?? [])];
  };
}

/** Door de treindeur. Bij de deur is het krap; daarom loop je binnen meteen door naar de stoelen. */
function stapInOfUit({ halte, speler }: Wereldbouw, { loopEnDoe }: Acties, doel: Stand) {
  if (halte.binnen()) return loopEnDoe(doel, 'het perron', () => {});
  loopEnDoe(doel, 'de trein', () => {
    const stoel = halte.bijStoel(speler.stand());
    if (stoel) loopEnDoe(stoel, 'de stoelen', () => {});
  });
}

/** Alles wat je op dit station kunt doen. Kom je met de trein ergens anders aan, dan begint er een nieuw spel. */
export function maakSpel(bouw: Wereldbouw, invoer: Invoer, luister: Luisteraars) {
  const acties = maakActies(bouw, luister);
  bouw.bussen?.zetLoper(acties.loopEnDoe);
  const gebruik = maakDoen(bouw, acties, luister);
  const draai = maakDraai(bouw);
  return {
    bouw, acties, gebruik, draai,
    stap: maakStap(bouw, invoer, { acties, gebruik, draai }, luister),
    bestemmingen: maakLijst(bouw),
    nieuws: maakNieuws(bouw),
    stapInOfUit: (doel: Stand) => stapInOfUit(bouw, acties, doel),
  };
}

export type Spel = ReturnType<typeof maakSpel>;
