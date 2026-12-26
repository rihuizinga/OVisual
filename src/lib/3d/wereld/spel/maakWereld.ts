import { maakBediening, STIL, type Opzet as Bediening, type Stuur } from '@/lib/3d/wereld/bediening';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakGebruik, type Gebruik, type Gebruiksstand } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { isTeZien, zoekTikplek } from '@/lib/3d/wereld/plaats/tikplek';
import type { Praatstand, Wolk } from '@/lib/3d/reizigers';
import { maakRoer } from '@/lib/3d/wereld/roer';
import type { Plaats, Stand } from '@/lib/3d/wereld/typen';
import { OPSTIJG_M } from '@/lib/3d/wereld/zoom';
import type { Buitenspullen } from '@/lib/3d/omgeving/spullen';
import type { Grond } from '@/lib/wegen/grond';
import type { Vertrek, Weer } from '@/services/ov/types';
import { maakStraatmelding } from './straatmelding';
import { kijkNaarIngang, maakActies, type Acties } from './acties';
import { fietsgroep, maakBestemmingen } from './bestemmingen';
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
  ingecheckt: boolean;
}

export const BEGINMELDING: Wereldmelding = { waar: '', vliegt: false, kanNietLanden: false, doel: null, ingecheckt: false };

export interface Luisteraars {
  /** Welke trein er komt, met zijn rijtuigen; null als dat niet bekend is. */
  haalTrein: Parameters<typeof bouwWereld>[2]['haalTrein'];
  bijMelding: (melding: Wereldmelding) => void;
  /** Kort bericht, bijvoorbeeld als er geen weg is. */
  bijBericht: (tekst: string) => void;
  bijDuim: Bediening['bijDuim'];
  /** Wat je nu kunt gebruiken, alleen als dat verandert. */
  bijGebruik: (stand: Gebruiksstand) => void;
  /** Het gesprek dat je nu voert; null als het klaar is. */
  bijGesprek: (stand: Praatstand | null) => void;
  /** Wat er boven iemands hoofd staat, elk beeld. */
  bijWolk: (wolk: Wolk | null) => void;
  /** Even een zacht scherm bij een sprong, zoals door het dak naar buiten. */
  bijSprong: () => void;
}

/** Tot hier vlieg je nog boven het station zelf. */
const BIJ_STATION_M = 1500;

interface Invoer {
  /** Zoals je duim, toetsen of knoppen het zeggen. */
  stuur: Stuur;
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
  const { station, speler, ligging, kijker, omgeving, poortgang } = bouw;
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
    const ingecheckt = poortgang.ingecheckt();
    if (zelfde && doel === melding.doel && ingecheckt === melding.ingecheckt) return;
    bijMelding((melding = { waar, vliegt, kanNietLanden, doel, ingecheckt }));
  };
}

/** Rondkijken met je vinger of een knop: je personage draait mee, zodat je er altijd achter blijft. */
const maakDraai = ({ speler, kijker }: Wereldbouw) => (hoek: number, helling: number) => {
  speler.draai(hoek);
  kijker.draai(hoek, helling);
};

interface Doen {
  acties: Acties;
  gebruik: Gebruik;
  draai: (hoek: number, helling: number) => void;
}

/** Zet alles een klein stukje verder in de tijd en meldt waar je bent; het tekenen gebeurt daarna. */
function maakStap(bouw: Wereldbouw, invoer: Invoer, { acties, gebruik, draai }: Doen, { bijMelding, bijBericht }: Luisteraars) {
  const { station, speler, kijker, omgeving, ligging, ik, hemel, toneel, klank, winkels, piano } = bouw;
  const { omstanders, volgKasten, houdDeur, halte, zitten, reizigers, poortgang, fiets } = bouw;
  const { wandeling } = acties;
  const meld = maakMelder(bouw, acties, bijMelding);
  const roer = maakRoer();
  const wachtOpStraat = ({ x, y, z }: Plaats) =>
    station.wereld.vervangt.length > 0 && !station.straat.ligt() && y > -0.5 && !station.binnen({ x, y, z });
  const meldStraat = maakStraatmelding(wachtOpStraat, bijBericht);
  return (sec: number) => {
    station.straat.ververs(speler);
    const opFiets = fiets.ververs(sec, invoer.stuur, invoer.draaien);
    if (invoer.draaien && !opFiets) draai(invoer.draaien * sec, 0);
    halte.ververs(sec, Date.now(), ligging.inStation(speler.stand()), toneel.camera.position);
    omstanders.ververs(speler.stand());
    const vloog = speler.bezig() === 'vliegen';
    const { draai: bocht, stuur } = roer(sec, opFiets ? STIL : invoer.stuur);
    kijker.kijk.hoek += bocht;
    // Wie zit en gaat lopen, staat eerst op.
    if (stuur.vooruit > 0 && speler.bezig() === 'zitten') zitten.staOp();
    const houding = opFiets ?? speler.ververs(sec, stuur, kijker.kijk.hoek, kijker.zoom(), omgeving);
    if (vloog && speler.bezig() === 'lopen') kijkNaarIngang(bouw, houding);
    wandeling.ververs(stuur);
    const loopt = speler.bezig() === 'lopen';
    meldStraat(sec, houding, loopt && stuur.vooruit > 0);
    poortgang.ververs(sec, houding.snelheid, loopt && stuur.vooruit > 0);
    const spelend = piano?.ververs(sec);
    kijker.zetVast(piano?.camera() ?? null);
    volgKasten(sec, houding);
    kijker.ververs(sec, houding, loopt ? { ...houding, opRoute: speler.onderweg() || opFiets !== null } : null);
    reizigers.praat?.kader(sec, houding);
    const trap = loopt ? station.navigatie.trapBij(houding) : null;
    const [oog, inStation] = [toneel.camera.position, ligging.inStation(houding)];
    winkels.ververs(sec, inStation, { oog, anderen: reizigers.omstanders() });
    const anderen = [...winkels.mensen(), ...halte.mensen(), ...fiets.anderen.mensen()].map((mens) => mens.houding);
    reizigers.ververs(sec, inStation, { oog, anderen });
    fiets.anderen.ververs(sec, { ...houding, ...inStation }, { oog, mensen: reizigers.mensen().map((mens) => mens.houding) });
    gebruik.ververs(sec, opFiets ? 0 : houding.snelheid);
    ik.toon(
      { ...houding, ...spelend, gebaar: (loopt && !opFiets && gebruik.gebaar()) || houding.gebaar }, sec,
      {
        trap, reik: gebruik.reik(), lezer: poortgang.lezer(), route: speler.route(), oog,
        doorEigenOgen: kijker.doorEigenOgen(), inHand: winkels.inHand(),
      },
    );
    if (loopt) houdDeur(sec, houding, oog);
    station.wereld.ververs(sec, inStation);
    hemel.ververs(inStation);
    klank.stappen(winkels.stappers());
    const vloer = loopt ? station.navigatie.vloerBij(houding) : null;
    klank.ververs(sec, inStation, { snelheid: fiets.rijdt() ? 0 : houding.snelheid, landt: ik.landt() }, vloer, kijker.kijk.hoek);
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

/** Wat er van buiten binnenkomt terwijl je rondloopt, en de piano: weer, vertrektijden, andere kleren en geluid aan of uit. */
function maakNieuws({ station, ik, klank, hemel, halte, piano, reizigers }: Wereldbouw) {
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
function maakLijst({ station, halte, speler, zitten, fiets }: Wereldbouw) {
  const vast = maakBestemmingen(station.wereld);
  return () => [...halte.bestemmingen(speler.stand(), zitten.zitHier), ...fietsgroep(fiets.bestemmingen()), ...vast];
}

/** Door de treindeur. Bij de deur is het krap; daarom loop je binnen meteen door naar de stoelen. */
function stapInOfUit({ halte, speler }: Wereldbouw, { loopEnDoe }: Acties, doel: Stand) {
  if (halte.binnen()) return loopEnDoe(doel, 'het perron', () => {});
  loopEnDoe(doel, 'de trein', () => {
    const stoel = halte.bijStoel(speler.stand());
    if (stoel) loopEnDoe(stoel, 'de stoelen', () => {});
  });
}

/** Eén doorlopende wereld met jouw personage erin. */
export function maakWereld(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, luister: Luisteraars) {
  const [klok, invoer]: [() => number, Invoer] = [maakKlok(), { stuur: STIL, draaien: 0 }];
  let [gestopt, pauze] = [false, false];
  const opties = {
    ...luister, bijBeeld: () => beeld(), beweegt: () => !gestopt && !pauze,
    loop: (doel: Stand) => stapInOfUit(bouw, acties, doel),
  };
  const bouw = bouwWereld(canvas, gegevens, opties);
  const { station, toneel, aarde, opKaart, speler } = bouw;
  const acties = maakActies(bouw, luister);
  const gebruik = maakDoen(bouw, acties, luister);
  const draai = maakDraai(bouw);
  const stap = maakStap(bouw, invoer, { acties, gebruik, draai }, luister);

  function beeld() {
    if (pauze) return;
    stap(klok());
    aarde.ververs(speler.stand(), toneel.camera.position);
    if (!gestopt) toneel.vraagBeeld();
  }

  const bediening = maakBediening(canvas, {
    bijStuur: (nieuw) => void (invoer.stuur = nieuw),
    bijKijk: draai,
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
    /** Vraag dit op als de lijst opengaat: treinen komen en gaan. */
    bestemmingen: maakLijst(bouw),
    zoom: acties.zoom,
    loopNaar: acties.loopNaar,
    stop: acties.wandeling.stop,
    gebruik,
    naarStation: acties.naarStation,
    /** Voor wie knoppen gebruikt: vooruit en achteruit, en draaien. */
    stuur({ vooruit, draai }: { vooruit: number; draai: number }) {
      invoer.stuur = { opzij: 0, vooruit, rennen: false };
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
    ...maakNieuws(bouw),
    opruimen() {
      gestopt = true;
      bediening.opruimen();
      bouw.opruimen();
    },
  };
}

export type Wereld = ReturnType<typeof maakWereld>;
