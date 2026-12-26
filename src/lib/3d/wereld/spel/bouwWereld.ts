import * as THREE from 'three';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakAarde } from '@/lib/3d/wereld/aarde/aarde';
import { maakLiftzoeker } from '@/lib/3d/wereld/liftcamera';
import { OPEN_LUCHT, type Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import { bouwStationsplaats, type Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakSpeler, type Spelerwereld } from '@/lib/3d/wereld/speler';
import { maakHemel } from './hemel';
import { maakIk } from './ik';
import { maakKijker } from './kijker';
import { maakKlank } from './klank';
import { maakLigging, type Ligging } from './ligging';

const ZWEEF_M = 45;

type Toneelopties = Parameters<typeof maakToneel>[1];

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

function zetNeer(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, opties: Toneelopties, { bewaar }: Opruimlijst) {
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
  const omgeving: Spelerwereld = {
    navigatie,
    landing: (plek) => (ligging.thuis() ? straat.landing(plek) : null),
    zweefhoogte: ZWEEF_M,
    liften: wereld.liften,
  };
  const hemel = maakHemel({ toneel, aarde, station, plattegrond: gegevens.plattegrond });
  const ik = bewaar(maakIk(toneel.scene));
  return { station, opKaart, toneel, aarde, kijker, omgeving, ligging, speler, hemel, ik, klank: bewaar(maakKlank(station)) };
}

/** Alles wat er in de wereld staat, nog zonder tijd en bediening. Lukt het niet, dan blijft er niets achter. */
export function bouwWereld(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, opties: Toneelopties) {
  const opruimlijst = maakOpruimlijst();
  try {
    return { ...zetNeer(canvas, gegevens, opties, opruimlijst), opruimen: opruimlijst.opruimen };
  } catch (fout) {
    opruimlijst.opruimen();
    throw fout;
  }
}

export type Wereldbouw = ReturnType<typeof bouwWereld>;
