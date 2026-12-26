import * as THREE from 'three';
import * as teksten from '@/gesprekken';
import { maakBussen, type Bussen } from '@/lib/3d/bus/bussen';
import type { RijdendeBus } from '@/lib/3d/bus/vloot/bus';
import { IK } from '@/lib/3d/winkel/bouwWinkel';
import { maakAfval, type Afval } from '@/lib/3d/wereld/afval/afval';
import type { Poorten } from '@/lib/3d/navigatie';
import { maakPoortgang } from '@/lib/3d/wereld/gebruik/poortgang';
import { maakZitten } from '@/lib/3d/wereld/gebruik/zitten';
import { maakHalte } from '@/lib/3d/wereld/halte/halte';
import { maakReizigers, type Reizigers } from '@/lib/3d/reizigers';
import { maakLiftzoeker } from '@/lib/3d/wereld/liftcamera';
import { OPEN_LUCHT, type Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import type { Stationsgegevens, Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakPiano, type Piano } from '@/lib/3d/piano/maakPiano';
import { richtWinkelsIn } from '@/lib/3d/winkel/station/richtWinkelsIn';
import { magBewegen } from '@/lib/beweging';
import type { Speler, Spelerwereld } from '@/lib/3d/wereld/speler';
import type { Treinopzet } from '@/lib/3d/trein/halte/sporen';
import type { Houding, Stand } from '@/lib/3d/wereld/typen';
import { stationsdingen } from '../gebruik/dingen';
import { maakDeurhouder } from '../spel/deurhouder';
import { maakHemel } from '../spel/hemel';
import { maakKlank, type Klank } from '../spel/klank';
import { maakLigging, type Ligging } from '../spel/ligging';
import { maakKasten, maakOmstanders } from '../spel/omstanders';
import { plekOpKaart, type Doek, type Hier } from './doek';
import type { Wereldbron } from './luisteraars';
import type { Opruimlijst } from './opruimlijst';
import { maakVervoer, type Vervoer } from './vervoer';

const ZWEEF_M = 45;

export interface Deelopties extends Pick<Treinopzet, 'magMee' | 'bijMeerijden'> {
  bijBericht: (tekst: string) => void;
  bron: Wereldbron;
  /** Laat je de trein in of uit lopen. */
  loop: (doel: Stand) => void;
}

/** Treinen op hun echte tijden, met het geluid dat erbij hoort. */
function zetHalte(
  { wereld: station, navigatie }: Stationsplaats, { code, plattegrond }: Stationsgegevens,
  klank: Klank, afval: Afval, toneel: Doek['toneel'],
  { bijBericht, bron, loop, magMee, bijMeerijden }: Deelopties,
): Vervoer {
  const stil = new Map<string, () => void>();
  const halte = maakHalte({
    station, plattegrond, navigatie, loop, bijBericht, magMee, bijMeerijden, toneel, afval: { wereld: afval, ik: IK },
    trappen: station.plekken.filter(({ soort }) => soort === 'trap'),
    haalTrein: (vertrek) => bron.haalTrein(code, vertrek),
    rit: { etappe: (vertrek) => bron.etappe(code, vertrek), lijn: bron.lijn },
    bijTrein(trein, komt) {
      stil.get(trein.rit)?.();
      stil.delete(trein.rit);
      if (komt) stil.set(trein.rit, klank.trein(trein));
    },
  });
  halte.bijGebeurtenis(klank.halte);
  return maakVervoer(halte);
}

/** Bussen op hun echte vertrektijden, met het geluid dat erbij hoort. */
function zetBussen(
  station: Stationsplaats, { code, plattegrond }: Stationsgegevens, klank: Klank, mensen: () => readonly { houding: Houding }[],
  bijBericht: (tekst: string) => void,
): Bussen | null {
  const stil = new Map<RijdendeBus, () => void>();
  const bussen: Bussen | null = maakBussen(station, {
    code, plattegrond, mensen, bijBericht,
    speel: (wat, plek, soort) => klank.bussen.speel(wat, plek, soort, bussen?.binnen() ?? false),
    bijBus(bus, komt) {
      stil.get(bus)?.();
      stil.delete(bus);
      if (komt) stil.set(bus, klank.bussen.volg(bus, () => bussen?.mijn() === bus));
    },
  });
  return bussen;
}

interface Bewoners {
  aarde: Doek['aarde'];
  kijker: Doek['kijker'];
  speler: Speler;
  klank: Klank;
  afval: Afval;
  halte: Vervoer;
  bussen: Bussen | null;
  piano: Piano | null;
  reizigers: Reizigers;
  poorten: Poorten;
  bijMelding: (tekst: string) => void;
}

/** Winkels die echt werken, en alles in het station dat je kunt gebruiken. */
function zetInrichting(
  { wereld, navigatie, begin }: Stationsplaats,
  { aarde, kijker, speler, klank, afval, halte, bussen, piano, reizigers, poorten, bijMelding }: Bewoners,
) {
  const winkels = richtWinkelsIn({
    station: wereld, navigatie, poorten, afval, ik: begin, toeval: Math.random, bijMelding, bijKlank: klank.winkel,
  });
  const vast = stationsdingen({ station: wereld, navigatie, afval, ik: speler.stand, neemAfval: winkels.neemAfval });
  const mensen = () => [...winkels.mensen(), ...halte.mensen(), ...reizigers.mensen()];
  const buitenDeTrein = () =>
    [...wereld.zitplekken, ...winkels.zitplekken(), ...aarde.zitplekken(speler.stand()), ...(bussen?.zitplekken() ?? [])];
  // Rijd je, dan ligt het station achter je.
  const stoelen = () => [...halte.zitplekken(), ...(halte.rit() ? [] : buitenDeTrein())];
  const zitten = maakZitten({ stoelen, mensen, speler, navigatie, kijkhoek: () => kijker.kijk.hoek });
  const praters = () => reizigers.praat?.dingen(speler.stand()) ?? [];
  const inBus = () => bussen?.bedienbaar(speler.stand()) ?? [];
  const dingen = () =>
    [...vast, ...(piano?.dingen ?? []), ...winkels.bedienbaar(), ...halte.bedienbaar(), ...inBus(), ...zitten.dingen(), ...praters()];
  return { winkels, halte, mensen, zitten, dingen };
}

/** Hoe jij en de camera je door dit station bewegen. */
function maakBeweging({ aarde, speler }: Doek, station: Stationsplaats, anker: THREE.Group) {
  const ligging: Ligging = maakLigging({ aarde, station: plekOpKaart(station), speler, anker });
  const zoekLift = maakLiftzoeker(station.navigatie);
  const hier = (ruimte: Ruimte): Hier => ({
    ruimte: () => (ligging.thuis() ? ruimte : OPEN_LUCHT),
    inLift: (ik) => (ligging.thuis() && speler.bezig() === 'lopen' ? zoekLift(ik) : null),
    schuif: ligging.schuif,
  });
  return { ligging, hier };
}

/** Een station met alles wat erin leeft: treinen, reizigers, winkels en poortjes. Het staat pas in beeld als `anker` in de scène hangt. */
export function maakStationsdeel(
  doek: Doek, plaats: Stationsplaats, gegevens: Stationsgegevens, opties: Deelopties, { bewaar }: Opruimlijst,
) {
  const { bijBericht } = opties;
  const { toneel, aarde, speler, kijker, geluid } = doek;
  const inBus = () => bussen?.binnen() ?? false;
  const klank: Klank = bewaar(maakKlank(plaats, geluid, {
    mijn: () => halte.mijn(), treinen: () => (halte.rit() ? [] : halte.treinen()), inBus, onderweg: () => halte.rit() !== null,
  }));
  const bus = zetBussen(plaats, gegevens, klank, () => reizigers.mensen(), bijBericht);
  const bussen = bus && bewaar(bus);
  // Voor jou hoort de vloer van een rijdende bus er ook bij; de anderen lopen alleen door het station.
  const station: Stationsplaats = bussen ? { ...plaats, navigatie: bussen.navigatie } : plaats;
  const { wereld, navigatie, ruimte, straat, begin } = station;
  const anker = new THREE.Group().add(wereld.groep);
  const { ligging, hier } = maakBeweging(doek, station, anker);
  const omstanders = maakOmstanders(() => inrichting.mensen());
  const poortgang = bewaar(maakPoortgang({ station: wereld, speler, bijBericht }));
  const { magStap } = poortgang;
  const poorten = bussen?.poorten(poortgang.poorten) ?? poortgang.poorten;
  const omgeving: Spelerwereld = {
    navigatie, poorten, magStap,
    drukte: omstanders.drukte,
    landing: (plek) => (ligging.thuis() ? straat.landing(plek) : null),
    zweefhoogte: ZWEEF_M,
    liften: wereld.liften,
  };
  const afval = maakAfval();
  const halte: Vervoer = bewaar(zetHalte(plaats, gegevens, klank, afval, toneel, opties));
  const hemel = maakHemel({
    toneel, aarde, station, plattegrond: gegevens.plattegrond,
    zetLampen: (trein, straat) => (halte.zetLampen(trein), bussen?.zetLampen(straat)),
  });
  const piano = wereld.piano ? bewaar(maakPiano({ piano: wereld.piano, speler, geluid: klank.piano, bijBericht })) : null;
  const reizigers = bewaar(maakReizigers({
    station: wereld, navigatie: plaats.navigatie, poorten, treinen: halte.treinen, ik: begin, camera: toneel.camera,
    rustig: !magBewegen(), plaats: { code: gegevens.code, naam: gegevens.naam }, teksten,
  }));
  klank.volgReizigers(reizigers.mensen, reizigers.praat);
  const inrichting = zetInrichting(station, {
    aarde, kijker, speler, klank, afval, halte, bussen, piano, reizigers, poorten, bijMelding: bijBericht,
  });
  anker.add(halte.groep, bewaar(inrichting.winkels).groep, reizigers.groep, ...(bussen ? [bussen.groep] : []));
  return {
    station, anker, omgeving, omstanders, ligging, hemel, klank, bussen, piano, poortgang, reizigers, ...inrichting,
    volgKasten: maakKasten(kijker, () => [...wereld.hindernissen, ...inrichting.winkels.hindernissen()]),
    houdDeur: maakDeurhouder(wereld.openDeur, station.binnen),
    // Ook onderweg ben je binnen: dan houdt de camera zich precies aan de wanden van de trein of bus.
    hier: hier({
      dicht: (x, y, z) =>
        (!halte.rit() && !bussen?.binnen() && ruimte.dicht(x, y, z)) || halte.dicht(x, y, z) || (bussen?.dicht(x, y, z) ?? false),
      precies: () => halte.binnen() || inBus(),
    }),
  };
}

export type Stationsdeel = ReturnType<typeof maakStationsdeel>;
