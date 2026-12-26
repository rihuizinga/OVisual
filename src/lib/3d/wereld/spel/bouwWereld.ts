import * as THREE from 'three';
import * as teksten from '@/gesprekken';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakReizigers } from '@/lib/3d/reizigers';
import { maakAfval } from '@/lib/3d/wereld/afval/afval';
import { maakAarde } from '@/lib/3d/wereld/aarde/aarde';
import { maakLiftzoeker } from '@/lib/3d/wereld/liftcamera';
import { OPEN_LUCHT, type Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import { bouwStationsplaats, type Stationsgegevens, type Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import { richtWinkelsIn } from '@/lib/3d/winkel/station/richtWinkelsIn';
import { magBewegen } from '@/lib/beweging';
import { maakSpeler, type Speler, type Spelerwereld } from '@/lib/3d/wereld/speler';
import { maakHemel } from './hemel';
import { stationsdingen } from '../gebruik/dingen';
import { maakIk } from './ik';
import { maakKijker } from './kijker';
import { maakKlank, type Klank } from './klank';
import { maakLigging, type Ligging } from './ligging';
import { maakDeurhouder } from './deurhouder';
import { maakKasten, maakOmstanders } from './omstanders';

const ZWEEF_M = 45;

type Bouwopties = NonNullable<Parameters<typeof maakToneel>[1]> & { bijBericht: (tekst: string) => void };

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

/** Winkels die echt werken, en alles in het station dat je kunt gebruiken. */
function zetInrichting({ wereld, navigatie, begin }: Stationsplaats, speler: Speler, klank: Klank, bijMelding: (tekst: string) => void) {
  const afval = maakAfval();
  const winkels = richtWinkelsIn({
    station: wereld, navigatie, afval, ik: begin, toeval: Math.random, bijMelding, bijKlank: klank.winkel,
  });
  const vast = stationsdingen({ station: wereld, navigatie, afval, ik: speler.stand, neemAfval: winkels.neemAfval });
  return { winkels, dingen: () => [...vast, ...winkels.bedienbaar()] };
}

function zetNeer(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, { bijBericht, ...opties }: Bouwopties, { bewaar }: Opruimlijst) {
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
    (): Ruimte => (ligging.thuis() ? ruimte : OPEN_LUCHT),
    (ik) => (ligging.thuis() && speler.bezig() === 'lopen' ? zoekLift(ik) : null),
  );
  kijker.kijk.hoek = begin.hoek;
  const omstanders = maakOmstanders(() => [...inrichting.winkels.mensen(), ...reizigers.mensen()]);
  const omgeving: Spelerwereld = {
    navigatie,
    drukte: omstanders.drukte,
    landing: (plek) => (ligging.thuis() ? straat.landing(plek) : null),
    zweefhoogte: ZWEEF_M,
    liften: wereld.liften,
  };
  const hemel = maakHemel({ toneel, aarde, station, plattegrond: gegevens.plattegrond });
  const ik = bewaar(maakIk(toneel.scene));
  const klank = bewaar(maakKlank(station));
  const inrichting = zetInrichting(station, speler, klank, bijBericht);
  const reizigers = bewaar(maakReizigers({
    station: wereld, navigatie, ik: begin, camera: toneel.camera, rustig: !magBewegen(),
    plaats: { code: gegevens.code, naam: gegevens.naam }, teksten,
  }));
  anker.add(bewaar(inrichting.winkels).groep, reizigers.groep);
  const volgKasten = maakKasten(kijker.dicht, () => [...wereld.hindernissen, ...inrichting.winkels.hindernissen()]);
  const houdDeur = maakDeurhouder(wereld.openDeur, station.binnen);
  return {
    station, opKaart, toneel, aarde, kijker, omgeving, omstanders, volgKasten, houdDeur, ligging, speler, hemel, ik, klank, reizigers,
    ...inrichting, dingen: () => [...inrichting.dingen(), ...(reizigers.praat?.dingen(speler.stand()) ?? [])],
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
