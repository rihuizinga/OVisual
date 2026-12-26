import * as THREE from 'three';
import * as teksten from '@/gesprekken';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { IK } from '@/lib/3d/winkel/bouwWinkel';
import { maakAfval, type Afval } from '@/lib/3d/wereld/afval/afval';
import type { Poorten } from '@/lib/3d/navigatie';
import { maakPoortgang } from '@/lib/3d/wereld/gebruik/poortgang';
import { maakZitten } from '@/lib/3d/wereld/gebruik/zitten';
import { maakHalte, type Halte } from '@/lib/3d/wereld/halte/halte';
import { maakReizigers, type Reizigers, type Wereldopzet } from '@/lib/3d/reizigers';
import { maakAarde } from '@/lib/3d/wereld/aarde/aarde';
import { maakLiftzoeker } from '@/lib/3d/wereld/liftcamera';
import { OPEN_LUCHT, type Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import { bouwStationsplaats, type Stationsgegevens, type Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakPiano, type Piano } from '@/lib/3d/piano/maakPiano';
import { richtWinkelsIn } from '@/lib/3d/winkel/station/richtWinkelsIn';
import { magBewegen } from '@/lib/beweging';
import { maakSpeler, type Speler, type Spelerwereld } from '@/lib/3d/wereld/speler';
import { maakHemel } from './hemel';
import { maakMeefietsen, type Meefietsen } from '../fiets/meefietsen';
import { stationsdingen } from '../gebruik/dingen';
import { maakIk } from './ik';
import { maakKijker } from './kijker';
import { maakKlank, type Klank } from './klank';
import { maakLigging, type Ligging } from './ligging';
import { maakDeurhouder } from './deurhouder';
import { maakKasten, maakOmstanders } from './omstanders';
import type { TreinOpPerron, Vertrek } from '@/services/ov/types';
import type { Stand } from '@/lib/3d/wereld/typen';

const ZWEEF_M = 45;

type Bouwopties = NonNullable<Parameters<typeof maakToneel>[1]> & {
  bijBericht: (tekst: string) => void;
  /** Welke trein dit is; null als dat niet bekend is. */
  haalTrein: (vertrek: Vertrek) => Promise<TreinOpPerron | null>;
  /** Laat je de trein in of uit lopen. */
  loop: (doel: Stand) => void;
};

/** Onthoudt wat er straks weer weg moet, ook als het bouwen halverwege misgaat. */
function maakOpruimlijst() {
  const lijst: (() => void)[] = [];
  return {
    bewaar<T extends { opruimen: () => void }>(deel: T): T {
      lijst.unshift(deel.opruimen);
      return deel;
    },
    opruimen: () => lijst.splice(0).forEach((ruim) => ruim()),
  };
}

type Opruimlijst = ReturnType<typeof maakOpruimlijst>;

/** Treinen op hun echte tijden, met het geluid dat erbij hoort. */
function zetHalte(
  { wereld: station, navigatie }: Stationsplaats, { plattegrond }: Stationsgegevens, klank: Klank, afval: Afval,
  { bijBericht, haalTrein, loop }: Pick<Bouwopties, 'bijBericht' | 'haalTrein' | 'loop'>,
): Halte {
  const stil = new Map<string, () => void>();
  const halte = maakHalte({
    station, plattegrond, navigatie, haalTrein, loop, bijBericht, afval: { wereld: afval, ik: IK },
    bijTrein(trein, komt) {
      stil.get(trein.rit)?.();
      stil.delete(trein.rit);
      if (komt) stil.set(trein.rit, klank.trein(trein));
    },
  });
  halte.bijGebeurtenis(klank.halte);
  return halte;
}

interface Bewoners {
  speler: Speler;
  klank: Klank;
  afval: Afval;
  halte: Halte;
  piano: Piano | null;
  reizigers: Reizigers;
  fiets: Meefietsen;
  poortgang: { poorten: Poorten };
  bijMelding: (tekst: string) => void;
}

/** Winkels die echt werken, en alles in het station dat je kunt gebruiken. */
function zetInrichting(
  { wereld, navigatie, begin }: Stationsplaats,
  { speler, klank, afval, halte, piano, reizigers, fiets, poortgang: { poorten }, bijMelding }: Bewoners,
) {
  const winkels = richtWinkelsIn({
    station: wereld, navigatie, poorten, afval, ik: begin, toeval: Math.random, bijMelding, bijKlank: klank.winkel,
  });
  const vast = stationsdingen({ station: wereld, navigatie, afval, ik: speler.stand, neemAfval: winkels.neemAfval });
  const mensen = () => [...winkels.mensen(), ...halte.mensen(), ...reizigers.mensen()];
  const stoelen = () => [...wereld.zitplekken, ...winkels.zitplekken(), ...halte.zitplekken()];
  const zitten = maakZitten({ stoelen, mensen, speler, navigatie });
  const praters = () => reizigers.praat?.dingen(speler.stand()) ?? [];
  const teVoet = () =>
    [...vast, ...(piano?.dingen ?? []), ...winkels.bedienbaar(), ...halte.bedienbaar(), ...zitten.dingen(), ...praters()];
  const dingen = () => fiets.dingen(teVoet);
  return { winkels, halte, mensen, zitten, dingen };
}

function zetNeer(
  canvas: HTMLCanvasElement, gegevens: Stationsgegevens,
  { bijBericht, haalTrein, loop, ...opties }: Bouwopties, { bewaar }: Opruimlijst,
) {
  const toneel = bewaar(maakToneel(canvas, opties));
  toneel.bediening.enabled = false;
  toneel.zetOndergronds(true);
  const station = bouwStationsplaats(gegevens);
  const { wereld, navigatie, ruimte, straat, midden, begin } = station;
  bewaar(wereld);
  const opKaart = { midden, gaten: wereld.gaten, vervangt: wereld.vervangt };
  // Verschuiven kan pas als er al gevlogen wordt; dan bestaat de ligging.
  const aarde = bewaar(maakAarde(toneel, opKaart, (dx, dz) => {
    ligging.schuif(dx, dz);
    kijker.richtLicht();
  }));
  const anker = new THREE.Group().add(wereld.groep);
  toneel.scene.add(anker);
  const speler = maakSpeler(begin);
  const ligging: Ligging = maakLigging({ aarde, station: opKaart, speler, anker });
  const zoekLift = maakLiftzoeker(navigatie);
  const kijker = maakKijker(
    toneel,
    (): Ruimte => (ligging.thuis() ? metTreinen : OPEN_LUCHT),
    (ik) => (ligging.thuis() && speler.bezig() === 'lopen' ? zoekLift(ik) : null),
  );
  kijker.kijk.hoek = begin.hoek;
  const omstanders = maakOmstanders(() => [...inrichting.mensen(), ...fiets.anderen.mensen()]);
  const poortgang = bewaar(maakPoortgang({ station: wereld, speler, bijBericht }));
  const omgeving: Spelerwereld = {
    navigatie,
    drukte: omstanders.drukte,
    landing: (plek) => (ligging.thuis() ? straat.landing(plek) : null),
    zweefhoogte: ZWEEF_M,
    liften: wereld.liften,
    poorten: poortgang.poorten,
    magStap: poortgang.magStap,
  };
  const ik = bewaar(maakIk(toneel.scene));
  const klank = bewaar(maakKlank(station, { mijn: () => halte.mijn(), treinen: () => halte.treinen() }));
  const afval = maakAfval();
  const halte: Halte = bewaar(zetHalte(station, gegevens, klank, afval, { bijBericht, haalTrein, loop }));
  const metTreinen: Ruimte = { dicht: (x, y, z) => ruimte.dicht(x, y, z) || halte.dicht(x, y, z), precies: () => halte.binnen() };
  const zetLampen = (trein: number, buiten: number) => void [halte.zetLampen(trein), fiets.zetLicht(buiten)];
  const hemel = maakHemel({ toneel, aarde, station, plattegrond: gegevens.plattegrond, zetLampen });
  const piano = wereld.piano ? bewaar(maakPiano({ piano: wereld.piano, speler, geluid: klank.piano, bijBericht })) : null;
  const reizigers = bewaar(maakReizigers({
    station: wereld, navigatie, poorten: poortgang.poorten, treinen: halte.treinen, ik: begin, camera: toneel.camera, rustig: !magBewegen(),
    plaats: { code: gegevens.code, naam: gegevens.naam }, teksten,
  } satisfies Wereldopzet));
  const fiets = bewaar(maakMeefietsen({ code: gegevens.code, station, speler, kijker, speel: klank.speel, drukte: omstanders.drukte }));
  klank.volgReizigers(reizigers.mensen, reizigers.praat);
  const inrichting = zetInrichting(station, { speler, klank, afval, halte, piano, reizigers, fiets, poortgang, bijMelding: bijBericht });
  anker.add(halte.groep, bewaar(inrichting.winkels).groep, fiets.groep, reizigers.groep);
  const volgKasten = maakKasten(kijker, () => [...wereld.hindernissen, ...inrichting.winkels.hindernissen()]);
  const houdDeur = maakDeurhouder(wereld.openDeur, station.binnen);
  return {
    station, opKaart, toneel, aarde, kijker, omgeving, omstanders, volgKasten, houdDeur, ligging, speler, hemel, ik, klank, piano,
    poortgang, reizigers, fiets, ...inrichting,
  };
}

/** Alles wat er in de wereld staat, nog zonder tijd en bediening. Lukt het niet, dan blijft er niets achter. */
export function bouwWereld(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, opties: Bouwopties) {
  const opruimlijst = maakOpruimlijst();
  try {
    return { ...zetNeer(canvas, gegevens, opties, opruimlijst), opruimen: opruimlijst.opruimen };
  } catch (fout) {
    opruimlijst.opruimen();
    throw fout;
  }
}

export type Wereldbouw = ReturnType<typeof bouwWereld>;
