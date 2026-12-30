import { inRolstoel } from '@/lib/3d/personage/opslag';
import type { Stand } from '@/lib/3d/wereld/typen';
import type { Haltevertrek, Vertrek, Weer } from '@/services/ov/types';
import { maakActies, type Acties } from '../spel/acties';
import { fietsgroep, maakBestemmingen } from '../spel/bestemmingen';
import { bordregels } from '../waar/bordregels';
import type { Wereldbouw } from '../spel/bouwWereld';
import { maakVervoer } from '../vervoer/vervoer';
import { maakRondleiding, type RondleidingInWereld } from '../rondleiding/maakRondleiding';
import { maakWegwijs, type Wegdoel, type Wegwijs } from '../wegwijs/maakWegwijs';
import { stadsdoelen } from '../waar/stadsdoelen';
import type { Luisteraars } from './luisteraars';
import { maakDoen } from './maakDoen';
import { maakDraai, maakStap, type Invoer } from './stap';

/** Wat er van buiten binnenkomt terwijl je rondloopt, en de piano: weer, vertrektijden, andere kleren en geluid aan of uit. */
function maakNieuws({ station, speler, fiets, ik, klank, hemel, halte, bussen, piano, reizigers, voetgangers }: Wereldbouw) {
  return {
    /** De piano in de hal; null op een station zonder. */
    piano,
    kleedOm() {
      if (inRolstoel()) {
        // Je zat op een bank of had een fiets bij je: je stoel staat ernaast.
        speler.staOp();
        fiets.zetNeer();
      }
      speler.zetRolstoel(inRolstoel());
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
      voetgangers?.zetWeer(weer);
    },
    /** Bus en tram: voor de haltes buiten en voor het tramscherm in de hal. */
    zetHaltevertrekken(vertrekken: readonly Haltevertrek[] | null) {
      bussen?.zetVertrekken(vertrekken);
      station.wereld.zetTrams?.(vertrekken);
    },
    zetVertrekken(vertrekken: readonly Vertrek[]) {
      const regels = bordregels(vertrekken);
      station.wereld.zetVertrekken(regels);
      halte.zetVertrekken(vertrekken);
      klank.zetVertrekken(vertrekken);
      // Een trein die niet rijdt, trekt geen reizigers.
      reizigers.zetVertrekken(regels.filter(({ melding }) => !melding));
    },
  };
}

/** Waar je nu heen kunt lopen. */
function maakLijst({ station, halte, bussen, boot, speler, zitten, fiets }: Wereldbouw, tour: RondleidingInWereld | null) {
  const vast = maakBestemmingen(station.wereld);
  // Met een rolstoel pas je niet achter de pianokruk, en fietsen kan niet.
  const zonderPiano = maakBestemmingen({ plekken: station.wereld.plekken });
  const opStation = () => [
    ...(tour?.bestemmingen() ?? []),
    ...(speler.rijdt() ? zonderPiano : [...fietsgroep(fiets.bestemmingen()), ...vast]), ...(bussen?.bestemmingen() ?? []),
    ...(boot?.bestemmingen() ?? []), ...stadsdoelen(station.midden, station.code, station.straat.weg),
  ];
  return () => {
    if (bussen?.binnen()) return bussen.plekkenBinnen(speler.stand(), zitten.zitHier);
    return [...halte.bestemmingen(speler.stand(), zitten.zitHier), ...(halte.rit() ? [] : opStation())];
  };
}

/**
 * Door de treindeur. Bij de deur is het krap; daarom loop je binnen meteen door naar de stoelen. Een rolstoel draait
 * alleen nog met de rug naar de dichte deur.
 */
function stapInOfUit({ halte, speler }: Wereldbouw, { loopEnDoe }: Acties, doel: Stand) {
  if (halte.binnen()) return loopEnDoe(halte.uitstap(doel), 'het perron', () => {});
  loopEnDoe(doel, 'de trein', () => {
    if (speler.rijdt()) return speler.kijkNaar(doel.hoek);
    const stoel = halte.bijStoel(speler.stand());
    if (stoel) loopEnDoe(stoel, 'de stoelen', () => {});
  });
}

/** Loop je hier rond, en rijd je niet in een trein, bus of boot? */
const isHier = ({ ligging, halte, bussen, boot }: Wereldbouw) =>
  ligging.thuis() && !halte.rit() && !bussen?.binnen() && !boot?.binnen();

/** De rondleiding door de stad, als die bij dit station begint; de pijlen liggen in dezelfde wereld als de straat. */
function zetRondleiding(bouw: Wereldbouw, { loopNaar }: Acties): RondleidingInWereld | null {
  const { code, station, speler, reizigers, kijker, anker } = bouw;
  const tour = maakRondleiding({
    code, station, speler, gids: reizigers.gids, kijkt: () => kijker.kijk.hoek, loopNaar,
    isHier: () => isHier(bouw),
  });
  if (tour) anker.add(bouw.bewaar(tour).groep);
  return tour;
}

/** De weg naar een plek die je op de kaart koos. De rondleiding houdt dan op: twee keer pijlen snapt niemand. */
function zetWegwijs(bouw: Wereldbouw, { bron, bijBericht }: Luisteraars, tour: RondleidingInWereld | null): Wegwijs {
  const { code, station, speler, kijker, anker } = bouw;
  const wegwijs = maakWegwijs({
    code, station, speler, kijkt: () => kijker.kijk.hoek, isHier: () => isHier(bouw), haalWegen: bron.wegen, bijBericht,
  });
  for (const deel of wegwijs.delen) anker.add(bouw.bewaar(deel).groep);
  return {
    ...wegwijs,
    zet(doel: Wegdoel | null) {
      if (doel) tour?.stop();
      wegwijs.zet(doel);
    },
  };
}

/** Alles wat je op dit station kunt doen. Kom je met de trein ergens anders aan, dan begint er een nieuw spel. */
export function maakSpel(bouw: Wereldbouw, invoer: Invoer, luister: Luisteraars) {
  const acties = maakActies(bouw, luister);
  bouw.bussen?.zetLoper(acties.loopEnDoe);
  bouw.zitten.zetLoper(acties.loopEnDoe);
  const gebruik = maakDoen(bouw, acties, luister);
  const [draai, rondleiding] = [maakDraai(bouw), zetRondleiding(bouw, acties)];
  const wegwijs = zetWegwijs(bouw, luister, rondleiding);
  const stap = maakStap(bouw, invoer, { acties, gebruik, draai }, luister);
  return {
    bouw, acties, gebruik, draai, rondleiding, wegwijs, vervoer: maakVervoer(bouw, acties, luister.bijBericht),
    stap(sec: number, nu: number) {
      stap(sec, nu);
      rondleiding?.ververs(sec);
      wegwijs.ververs(sec);
    },
    bestemmingen: maakLijst(bouw, rondleiding),
    nieuws: maakNieuws(bouw),
    stapInOfUit: (doel: Stand) => stapInOfUit(bouw, acties, doel),
  };
}

export type Spel = ReturnType<typeof maakSpel>;
