import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakAarde } from '@/lib/3d/wereld/aarde/aarde';
import { maakBediening, STIL, type Opzet as Bediening, type Stuur } from '@/lib/3d/wereld/bediening';
import { dichtstbij } from '@/lib/3d/wereld/plaats/landing';
import { bouwStationsplaats, type Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakLiftdienst } from '@/lib/3d/wereld/plaats/liftdienst';
import { maakSpeler, type Spelerwereld } from '@/lib/3d/wereld/speler';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { kijkNaarIngang, maakActies } from './acties';
import type { Vertrek } from '@/services/ov/types';
import { maakBestemmingen, opAfstand } from './bestemmingen';
import { bordregels } from './bordregels';
import { maakHemel } from './hemel';
import { maakIk } from './ik';
import { maakKijker } from './kijker';
import { waarBenIk } from './waarBenIk';

export interface Wereldmelding {
  /** Waar je bent, in één zin. */
  waar: string;
  vliegt: boolean;
}

export interface Luisteraars {
  bijMelding: (melding: Wereldmelding) => void;
  /** Kort bericht, bijvoorbeeld als er geen weg is. */
  bijBericht: (tekst: string) => void;
  bijDuim: Bediening['bijDuim'];
  /** Even een zacht scherm bij een sprong, zoals door het dak naar buiten. */
  bijSprong: () => void;
}

const ZWEEF_M = 45;
const AANGEKOMEN_M = 1.5;
const KOMT_NIET_VERDER = 'Hier kom ik niet verder. Loop zelf een stukje, of kies opnieuw.';

const isStil = ({ opzij, vooruit }: Stuur) => opzij === 0 && vooruit === 0;
const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

interface Invoer {
  stuur: Stuur;
  /** Draaien met de knoppen, in radialen per seconde. */
  draaien: number;
}

type Toneelopties = Parameters<typeof maakToneel>[1];

function maakKlok() {
  let vorige = performance.now();
  return () => {
    const nu = performance.now();
    const sec = Math.min(0.1, (nu - vorige) / 1000);
    vorige = nu;
    return sec;
  };
}

/** Alles wat er in de wereld staat, nog zonder tijd en bediening. */
function bouwWereld(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, opties: Toneelopties) {
  const station = bouwStationsplaats(gegevens);
  const { wereld, navigatie, ruimte, landingsplekken, midden, begin } = station;
  const toneel = maakToneel(canvas, opties);
  toneel.bediening.enabled = false;
  toneel.zetOndergronds(true);
  const aarde = maakAarde(toneel, { midden, gaten: wereld.gaten, vervangt: wereld.vervangt }, () => {});
  toneel.scene.add(wereld.groep);
  const kijker = maakKijker(toneel, () => ruimte);
  kijker.kijk.hoek = begin.hoek;
  const omgeving: Spelerwereld = {
    navigatie, landing: (plek) => dichtstbij(landingsplekken, plek), zweefhoogte: ZWEEF_M, liften: maakLiftdienst(wereld.liften),
  };
  return {
    station, toneel, aarde, kijker, omgeving,
    hemel: maakHemel({ toneel, aarde, station, plattegrond: gegevens.plattegrond }),
    ik: maakIk(toneel.scene),
    speler: maakSpeler(begin),
    opruimen() {
      wereld.opruimen();
      aarde.opruimen();
      toneel.opruimen();
    },
  };
}

export type Wereldbouw = ReturnType<typeof bouwWereld>;

/** Zet alles een klein stukje verder in de tijd en meldt waar je bent; het tekenen gebeurt daarna. */
function maakStap(bouw: Wereldbouw, invoer: Invoer, { bijMelding, bijBericht }: Luisteraars) {
  const { station, speler, kijker, omgeving, ik, hemel, toneel } = bouw;
  let melding: Wereldmelding = { waar: '', vliegt: false };

  function meld(plek: Plaats) {
    const vliegt = speler.bezig() === 'vliegen';
    const waar = vliegt ? `Je vliegt boven ${station.naam}.` : (waarBenIk(station, plek) ?? melding.waar);
    if (waar !== melding.waar || vliegt !== melding.vliegt) bijMelding((melding = { waar, vliegt }));
  }

  return (sec: number) => {
    if (invoer.draaien) kijker.draai(invoer.draaien * sec, 0);
    const vloog = speler.bezig() === 'vliegen';
    const doel = speler.route().at(-1);
    const houding = speler.ververs(sec, invoer.stuur, kijker.kijk.hoek, kijker.zoom(), omgeving);
    if (doel && !speler.onderweg() && isStil(invoer.stuur) && ver(doel, houding) > AANGEKOMEN_M) bijBericht(KOMT_NIET_VERDER);
    if (vloog && speler.bezig() === 'lopen') kijkNaarIngang(bouw, houding);
    if (speler.onderweg()) kijker.kijkMee(sec, houding.hoek);
    kijker.ververs(sec, houding);
    ik.toon(houding, sec, speler.route(), toneel.camera.position, kijker.doorEigenOgen());
    station.wereld.ververs(sec, houding);
    hemel.ververs(houding);
    meld(houding);
  };
}

/** Eén doorlopende wereld met jouw personage erin. */
export function maakWereld(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, luister: Luisteraars) {
  const klok = maakKlok();
  const invoer: Invoer = { stuur: STIL, draaien: 0 };
  let gestopt = false;
  const bouw = bouwWereld(canvas, gegevens, { bijBeeld: () => beeld(), beweegt: () => !gestopt });
  const { station, toneel, aarde, kijker, speler, hemel } = bouw;
  const stap = maakStap(bouw, invoer, luister);
  const { zoom, loopNaar, tik } = maakActies(bouw, luister);

  function beeld() {
    stap(klok());
    aarde.ververs();
    if (!gestopt) toneel.vraagBeeld();
  }

  const bediening = maakBediening(canvas, {
    bijStuur: (nieuw) => void (invoer.stuur = nieuw),
    bijKijk: kijker.draai,
    bijZoom: zoom,
    bijDuim: luister.bijDuim,
    bijTik: tik,
  });
  if (import.meta.env.DEV) {
    // Voor speelproeven op een trage computer: de tijd vooruitzetten zonder elk beeld te tekenen.
    const speel = (sec: number) => {
      for (let t = 0; t < sec; t += 0.05) stap(0.05);
    };
    Object.assign(window, { wereld: { ...bouw, navigatie: station.navigatie, loopNaar, zoom, speel } });
  }

  return {
    klaar: aarde.klaar(),
    metLift: station.wereld.liften.length > 0,
    bestemmingen: maakBestemmingen(station.wereld),
    zoom,
    /** Voor wie knoppen gebruikt: vooruit en achteruit, en draaien. */
    stuur({ vooruit, draai }: { vooruit: number; draai: number }) {
      invoer.stuur = { opzij: 0, vooruit, rennen: false };
      invoer.draaien = draai * 1.4;
    },
    loopNaar: (plekken: readonly Plaats[]) => loopNaar(opAfstand(plekken, speler.stand())),
    zetWeer: hemel.zetWeer,
    zetVertrekken: (vertrekken: readonly Vertrek[]) => station.wereld.zetVertrekken(bordregels(vertrekken)),
    opruimen() {
      gestopt = true;
      bediening.opruimen();
      bouw.ik.opruimen();
      bouw.opruimen();
    },
  };
}

export type Wereld = ReturnType<typeof maakWereld>;
