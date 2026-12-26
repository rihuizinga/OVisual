import { maakBediening, STIL, type Opzet as Bediening, type Stuur } from '@/lib/3d/wereld/bediening';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakGebruik, type Gebruik, type Gebruiksstand } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { isTeZien, zoekTikplek } from '@/lib/3d/wereld/plaats/tikplek';
import type { Gang } from '@/lib/3d/wereld/meekijken';
import type { Houding, Plaats } from '@/lib/3d/wereld/typen';
import { OPSTIJG_M } from '@/lib/3d/wereld/zoom';
import type { Buitenspullen } from '@/lib/3d/omgeving/spullen';
import type { Grond } from '@/lib/wegen/grond';
import type { Vertrek, Weer } from '@/services/ov/types';
import { kijkNaarIngang, maakActies, type Acties } from './acties';
import { maakBestemmingen } from './bestemmingen';
import { bordregels } from './bordregels';
import { bouwWereld, type Wereldbouw } from './bouwWereld';
import { waarBenIk } from './waarBenIk';

export interface Wereldmelding {
  /** Waar je bent, in één zin. */
  waar: string;
  vliegt: boolean;
  /** Je wilt landen, maar hier is geen plek die we kennen. */
  kanNietLanden: boolean;
  /** Waar je vanzelf naartoe loopt. */
  doel: string | null;
}

export const BEGINMELDING: Wereldmelding = { waar: '', vliegt: false, kanNietLanden: false, doel: null };

export interface Luisteraars {
  bijMelding: (melding: Wereldmelding) => void;
  /** Kort bericht, bijvoorbeeld als er geen weg is. */
  bijBericht: (tekst: string) => void;
  bijDuim: Bediening['bijDuim'];
  /** Wat je nu kunt gebruiken, alleen als dat verandert. */
  bijGebruik: (stand: Gebruiksstand) => void;
  /** Even een zacht scherm bij een sprong, zoals door het dak naar buiten. */
  bijSprong: () => void;
}

/** Tot hier vlieg je nog boven het station zelf. */
const BIJ_STATION_M = 1500;

interface Invoer {
  /** Zoals je duim, toetsen of knoppen het zeggen. */
  eigen: Stuur;
  /** Hetzelfde, maar met de renknop erbij. */
  stuur: Stuur;
  rent: boolean;
  /** Draaien met de knoppen, in radialen per seconde. */
  draaien: number;
}

function maakKlok() {
  let vorige = performance.now();
  return () => {
    const nu = performance.now();
    const sec = Math.min(0.1, (nu - vorige) / 1000);
    vorige = nu;
    return sec;
  };
}

/** Zegt waar je bent, alleen als dat verandert. */
function maakMelder(bouw: Wereldbouw, { wandeling }: Acties, bijMelding: Luisteraars['bijMelding']) {
  const { station, speler, ligging, kijker, omgeving } = bouw;
  let melding = BEGINMELDING;

  function waarVlieg(ik: Plaats): string {
    const ver = ligging.verStation(ik);
    if (ver < BIJ_STATION_M) return `Je vliegt boven station ${station.naam}.`;
    return `Je vliegt op ${Math.round(ver / 1000)} kilometer van station ${station.naam}.`;
  }

  return (ik: Plaats) => {
    const vliegt = speler.bezig() === 'vliegen';
    const waar = vliegt ? waarVlieg(ik) : (waarBenIk(station, ik) ?? melding.waar);
    const kanNietLanden = vliegt && kijker.zoom() <= OPSTIJG_M && omgeving.landing(ik) === null;
    const doel = wandeling.doel();
    const zelfde = waar === melding.waar && vliegt === melding.vliegt && kanNietLanden === melding.kanNietLanden;
    if (zelfde && doel === melding.doel) return;
    bijMelding((melding = { waar, vliegt, kanNietLanden, doel }));
  };
}

const gangVan = (houding: Houding, { opzij, vooruit }: Stuur, opRoute: boolean): Gang =>
  ({ ...houding, opRoute, stuurhoek: opzij || vooruit ? Math.atan2(opzij, vooruit) : null });

interface Doen {
  acties: Acties;
  gebruik: Gebruik;
}

/** Zet alles een klein stukje verder in de tijd en meldt waar je bent; het tekenen gebeurt daarna. */
function maakStap(bouw: Wereldbouw, invoer: Invoer, { acties, gebruik }: Doen, bijMelding: Luisteraars['bijMelding']) {
  const { station, speler, kijker, omgeving, ligging, ik, hemel, toneel, klank, winkels, omstanders, volgKasten, houdDeur } = bouw;
  const { wandeling } = acties;
  const meld = maakMelder(bouw, acties, bijMelding);
  return (sec: number) => {
    station.straat.ververs(speler);
    if (invoer.draaien) kijker.draai(invoer.draaien * sec, 0);
    omstanders.ververs(speler.stand());
    const vloog = speler.bezig() === 'vliegen';
    // Vliegen kent geen renknop; ver duwen gaat daar wel harder.
    const stuur = vloog ? invoer.eigen : invoer.stuur;
    const houding = speler.ververs(sec, stuur, kijker.kijk.hoek, kijker.zoom(), omgeving);
    if (vloog && speler.bezig() === 'lopen') kijkNaarIngang(bouw, houding);
    wandeling.ververs(stuur);
    const loopt = speler.bezig() === 'lopen';
    volgKasten(sec, houding);
    kijker.ververs(sec, houding, loopt ? gangVan(houding, stuur, speler.onderweg()) : null);
    const trap = loopt ? station.navigatie.trapBij(houding) : null;
    const [oog, inStation] = [toneel.camera.position, ligging.inStation(houding)];
    winkels.ververs(sec, inStation, { oog });
    gebruik.ververs(sec, houding.snelheid);
    ik.toon(
      { ...houding, gebaar: (loopt && gebruik.gebaar()) || houding.gebaar }, sec,
      { trap, route: speler.route(), oog, doorEigenOgen: kijker.doorEigenOgen(), inHand: winkels.inHand() },
    );
    if (loopt) houdDeur(sec, houding, oog);
    station.wereld.ververs(sec, inStation);
    hemel.ververs(inStation);
    klank.ververs(sec, inStation, houding, loopt ? station.navigatie.vloerBij(houding) : null, kijker.kijk.hoek);
    meld(houding);
    if (speler.bezig() === 'vliegen') ligging.ververs(houding);
  };
}

/** Voor speelproeven op een trage computer: de tijd vooruitzetten zonder elk beeld te tekenen. */
function zetProefknoppen(wereld: object, stap: (sec: number) => void) {
  const speel = (sec: number) => {
    for (let t = 0; t < sec; t += 0.05) stap(0.05);
  };
  Object.assign(window, { wereld: { ...wereld, speel } });
}

function maakInvoer() {
  const invoer: Invoer = { eigen: STIL, stuur: STIL, rent: false, draaien: 0 };
  const zet = (eigen: Stuur, rent = invoer.rent) =>
    void Object.assign(invoer, { eigen, rent, stuur: { ...eigen, rennen: rent || eigen.rennen } });
  return Object.assign(invoer, { zet });
}

/** Wat er van buiten binnenkomt terwijl je rondloopt: weer, vertrektijden, andere kleren en geluid aan of uit. */
function maakNieuws({ station, ik, klank, hemel }: Wereldbouw, { achterMij }: Acties) {
  return {
    kleedOm() {
      ik.kleed();
      klank.kleed();
      achterMij();
    },
    /** Of er geluid is; die keuze blijft bewaard. */
    geluid: klank.knop,
    zetWeer(weer: Weer | null) {
      hemel.zetWeer(weer);
      klank.zetWeer(weer);
    },
    zetVertrekken: (vertrekken: readonly Vertrek[]) => station.wereld.zetVertrekken(bordregels(vertrekken)),
  };
}

/** Verbindt de knop voor alles wat je kunt gebruiken met je personage en je vinger. */
function maakDoen({ dingen, winkels, speler, station, kijker, toneel }: Wereldbouw, { loopEnDoe }: Acties, luister: Luisteraars) {
  const { navigatie, ruimte } = station;
  const gebruik = maakGebruik({ dingen, speler, navigatie, tas: winkels.tashandelingen, loop: loopEnDoe, ...luister });
  function tikOp(x: number, y: number): boolean {
    const [oog, richting] = [toneel.camera.position, kijker.richting(x, y)];
    const vloer = zoekTikplek(oog, richting, navigatie, ruimte);
    const tot = vloer ? Math.hypot(vloer.x - oog.x, vloer.y - oog.y, vloer.z - oog.z) : Infinity;
    return gebruik.tik({ oog, richting, tot, zichtbaar: (plek) => isTeZien(oog, plek, ruimte) });
  }
  return { ...gebruik, tikOp };
}

/** Eén doorlopende wereld met jouw personage erin. */
export function maakWereld(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, luister: Luisteraars) {
  const klok = maakKlok();
  const invoer = maakInvoer();
  let [gestopt, pauze] = [false, false];
  const opties = { bijBeeld: () => beeld(), beweegt: () => !gestopt && !pauze, bijBericht: luister.bijBericht };
  const bouw = bouwWereld(canvas, gegevens, opties);
  const { station, toneel, aarde, opKaart } = bouw;
  const acties = maakActies(bouw, luister);
  const gebruik = maakDoen(bouw, acties, luister);
  const stap = maakStap(bouw, invoer, { acties, gebruik }, luister.bijMelding);

  function beeld() {
    if (pauze) return;
    stap(klok());
    aarde.ververs(bouw.speler.stand(), toneel.camera.position);
    if (!gestopt) toneel.vraagBeeld();
  }

  const bediening = maakBediening(canvas, {
    bijStuur: (nieuw) => invoer.zet(nieuw),
    bijAchter: acties.achterMij,
    bijKijk: bouw.kijker.draai,
    bijZoom: acties.zoom,
    bijDuim: luister.bijDuim,
    bijTik: (x, y) => void (gebruik.tikOp(x, y) || acties.tik(x, y)),
  });
  function zetKaart(kaart: Grond) {
    // Een station zonder eigen gebouw komt helemaal van de plattegrond.
    if (station.wereld.vervangt.length === 0) return;
    station.straat.leg(kaart);
    aarde.zetKaart(kaart, opKaart);
  }
  if (import.meta.env.DEV) zetProefknoppen({ ...bouw, ...acties, gebruik, navigatie: station.navigatie, zetKaart }, stap);

  return {
    klaar: aarde.klaar(),
    metLift: station.wereld.liften.length > 0,
    bestemmingen: maakBestemmingen(station.wereld),
    zoom: acties.zoom,
    loopNaar: acties.loopNaar,
    stop: acties.wandeling.stop,
    gebruik,
    naarStation: acties.naarStation,
    /** Voor wie knoppen gebruikt: vooruit en achteruit, en draaien. */
    stuur({ vooruit, draai }: { vooruit: number; draai: number }) {
      invoer.zet({ opzij: 0, vooruit, rennen: false });
      invoer.draaien = draai * 1.4;
    },
    /** Echte straten rond het station; tot die er zijn, loop je over smalle paden. */
    zetKaart,
    /** Bomen, lantaarns en bankjes op straat; je loopt er omheen. */
    zetSpullen: (spullen: Buitenspullen) => aarde.zetSpullen(spullen, station.straat.zetSpullen),
    /** Even stil, bijvoorbeeld als er iets anders over het hele scherm staat. */
    pauzeer(aan: boolean) {
      pauze = aan;
      if (!aan) toneel.vraagBeeld();
    },
    /** Blijf rennen, ook op weg naar een gekozen plek, tot je het weer uitzet. */
    ren: (aan: boolean) => invoer.zet(invoer.eigen, aan),
    achterMij: acties.achterMij,
    ...maakNieuws(bouw, acties),
    opruimen() {
      gestopt = true;
      bediening.opruimen();
      bouw.opruimen();
    },
  };
}

export type Wereld = ReturnType<typeof maakWereld>;
