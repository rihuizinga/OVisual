import type { Stuur } from '../../wereld/bediening';
import { fietsstuur } from '../../wereld/fiets/stuur';
import type { Speler } from '../../wereld/speler';
import type { Bedienbaar, Houding, Plaats, Stand } from '../../wereld/typen';
import type { RustigeNavigatie } from '../../navigatie';
import { randVan } from '../plek/neergezet';
import { voetVan } from '../plek/parkeer';
import type { Geparkeerd } from '../typen';
import { haalAuto } from './haalAuto';
import { zoekStaplek } from './instap';
import { instapding, rijding } from './knoppen';
import type { Autogrond } from './ondergrond';
import { maakOngeluk, type Ongeluk, type Ongelukopzet } from './ongeluk';
import { maakRijder, type Autorit, type Rijder } from './rijden';

/** Stuur je zo lang flink een kant op, dan gaat de richtingaanwijzer aan. */
const [KNIPPER_UITSLAG, KNIPPER_NA_S, KNIPPER_S] = [0.55, 0.25, 0.7];
/** De camera staat achter een auto verder weg dan achter jou. */
const [ACHTER_M, DICHTST_ACHTER_M, VERST_ACHTER_M] = [8, 6, 15];

/** Zo diep zakt je blik hooguit mee als de auto zinkt. */
const BOVEN_WATER_M = 1.2;

export type Autogeluid = 'deur' | 'claxon' | 'knipper' | 'klap' | 'plons' | 'bons';

/** Wat er op de snelheidsmeter staat. */
export interface Autometer {
  kmu: number;
  /** Mag hij harder dan gewoon? */
  hard: boolean;
  achteruit: boolean;
}
const KMU = 3.6;

export interface Rijopzet {
  speler: Speler;
  kijker: { zoom: () => number; zetZoom: (zoom: number) => void };
  navigatie: Pick<RustigeNavigatie, 'vloerBij' | 'botst'>;
  grond: (x: number, z: number) => number;
  /** Iedereen die loopt of fietst. Rijd je iemand aan, dan zet de auto diens `val`. */
  mensen: () => readonly Houding[];
  bijBericht: (tekst: string) => void;
  speel: (wat: Autogeluid, plek: Plaats) => void;
  wolkjes?: Ongelukopzet['wolkjes'];
}

interface Parkeerplaats {
  autos: () => readonly Geparkeerd[];
  autogrond: Autogrond;
  /** De auto gaat rijden: hij staat niet meer in de weg. */
  pak: (auto: Geparkeerd) => void;
  /** Hij staat hier nu. */
  zetNeer: (auto: Geparkeerd) => void;
}

/** Tikt zolang je een bocht maakt. */
function maakKnipperlicht(tik: () => void) {
  let [stuurt, sinds] = [0, 0];
  return (sec: number, opzij: number) => {
    stuurt = Math.abs(opzij) > KNIPPER_UITSLAG ? stuurt + sec : 0;
    if (stuurt < KNIPPER_NA_S) return void (sinds = KNIPPER_S);
    sinds += sec;
    if (sinds < KNIPPER_S) return;
    sinds = 0;
    tik();
  };
}

export interface Mijn {
  auto: Geparkeerd;
  rijder: Rijder;
  ongeluk: Ongeluk;
  /** Hoe ver de camera stond toen je instapte. */
  zoomEerst: number;
}

/** De auto waar je in zit, zoals hij er nu staat. */
function waar({ auto, rijder, ongeluk }: Mijn): Geparkeerd {
  const { x, y, z, hoek, helling, stuur, gereden, remt, snelheid } = ongeluk.duik()?.stand() ?? rijder.stand();
  const achteruit = snelheid < -0.05;
  return { ...auto, x, y, z, hoek, helling, schade: ongeluk.schade(), rit: { stuur, gereden, remt, licht: true, achteruit } };
}

/** Jij stapt in deze auto. Rijd je weg, dan zit de kabel er niet meer in. */
function start(auto: Geparkeerd, opzet: Ongelukopzet, zoomEerst: number): Mijn {
  const [los, rijder] = [{ ...auto }, maakRijder(auto, auto.soort)];
  delete los.laadt;
  return { auto: los, rijder, zoomEerst, ongeluk: maakOngeluk(rijder, auto.soort, opzet, auto.schade) };
}

/** De auto is gezonken: jij staat weer op de kant, waar je eraf reed. */
function klimUit({ auto, ongeluk, zoomEerst }: Mijn, opzet: Rijopzet): null {
  const droog = ongeluk.duik()!.droog();
  opzet.kijker.zetZoom(zoomEerst);
  opzet.speler.verplaats(zoekStaplek({ ...droog, soort: auto.soort }, opzet) ?? droog);
  opzet.bijBericht('Je bent weer op de kant, kletsnat. Je auto ligt op de bodem.');
  return null;
}

/** Een klein stukje rijden, of zinken. Geeft jouw houding in de auto, of null als hij net gezonken is. */
function rijStap({ rijder, ongeluk }: Mijn, sec: number, wens: Stuur, autogrond: Autogrond): Houding | null {
  if (sec > 0) {
    if (!ongeluk.duik()) rijder.ververs(sec, ongeluk.stuk() ? { ...wens, vooruit: 0 } : wens, autogrond);
    if (ongeluk.ververs(sec)) return null;
  }
  const duik = ongeluk.duik();
  const { x, y, z, hoek, snelheid } = duik?.stand() ?? rijder.stand();
  // Zinkt hij, dan blijft de camera boven water.
  return { x, y: duik ? Math.max(y, duik.droog().y - BOVEN_WATER_M) : y, z, hoek, snelheid, gebaar: 'zitten' };
}

/** Uit een auto stijg je niet op, en van te dichtbij zie je alleen het dak. */
function houdZoom({ zoom, zetZoom }: Rijopzet['kijker']) {
  const goed = Math.min(VERST_ACHTER_M, Math.max(DICHTST_ACHTER_M, zoom()));
  if (goed !== zoom()) zetZoom(goed);
}

function meterVan(mijn: Mijn | null, hard: boolean): Autometer | null {
  if (!mijn || mijn.ongeluk.duik()) return null;
  const { snelheid } = mijn.rijder.stand();
  return { kmu: Math.round(Math.abs(snelheid) * KMU), hard, achteruit: snelheid < -0.05 };
}

function voertuigVan(mijn: Mijn | null) {
  if (!mijn || mijn.ongeluk.duik()) return [];
  const { hoek, snelheid } = mijn.rijder.stand();
  return [{ ...voetVan(waar(mijn)), hoek, snelheid, gaatVoor: true }];
}

/** Instappen, zelf rijden en weer uitstappen. Zolang je rijdt, volgt je personage de auto. */
export function maakZelfRijden(
  opzet: Rijopzet, { autos, autogrond, pak, zetNeer }: Parkeerplaats,
) {
  const { speler, kijker, bijBericht, speel } = opzet;
  /** `hard` blijft staan als je in een andere auto stapt. */
  let [mijn, hard]: [Mijn | null, boolean] = [null, false];
  const knipper = maakKnipperlicht(() => mijn && speel('knipper', mijn.rijder.stand()));

  function stapIn(auto: Geparkeerd) {
    pak(auto);
    mijn = start(auto, { autogrond, ...opzet }, kijker.zoom());
    mijn.rijder.zetHard(hard);
    kijker.zetZoom(ACHTER_M);
    speel('deur', auto);
    bijBericht('Je zit in de auto. Veeg omhoog voor gas en omlaag om te remmen.');
  }

  function stapUit() {
    if (!mijn) return;
    const auto = waar(mijn);
    const plek = zoekStaplek(auto, opzet);
    if (!plek) return bijBericht('Hier kun je niet uitstappen. Rijd een stukje verder.');
    kijker.zetZoom(mijn.zoomEerst);
    mijn = null;
    // Zonder bestuurder gaan de lampen uit.
    zetNeer({ ...auto, rit: { ...auto.rit!, licht: false, remt: false } });
    speler.verplaats({ ...plek, hoek: auto.hoek });
    speel('deur', auto);
  }

  return {
    rijdt: () => mijn !== null,
    stapUit,
    /** Je eigen auto komt vlak bij je staan en je zit er meteen in. Geeft false als hier geen auto past. */
    haal(ik: Stand): boolean {
      const auto = haalAuto(ik, autos(), autogrond);
      if (auto) stapIn(auto);
      return auto !== null;
    },
    meter: () => meterVan(mijn, hard),
    /** Harder rijden mag wel of niet. */
    zetHard(aan: boolean) {
      hard = aan;
      mijn?.rijder.zetHard(aan);
    },
    mijn: () => mijn && waar(mijn),
    rondom: () => (mijn ? randVan(waar(mijn), mijn.rijder.stand().snelheid) : []),
    /** Voor het verkeer: jij gaat voor. */
    voertuig: () => voertuigVan(mijn),
    rit: (): Readonly<Autorit> | null => mijn?.rijder.stand() ?? null,
    /** Zit je in een auto, dan kun je alleen die gebruiken. */
    dingen(ik: Plaats): readonly Bedienbaar[] {
      if (!mijn) return instapding(autos(), ik, stapIn);
      const { rijder, ongeluk } = mijn;
      return ongeluk.duik() ? [] : [rijding(mijn, stapUit, () => speel('claxon', rijder.stand()))];
    },
    /** Elk beeld. Geeft jouw houding in de auto, of null als je niet rijdt. */
    ververs(sec: number, stuur: Stuur, draaien: number): Houding | null {
      if (!mijn) return null;
      const wens = fietsstuur(stuur, draaien);
      const houding = rijStap(mijn, sec, wens, autogrond);
      if (!houding) return (mijn = klimUit(mijn, opzet));
      if (!mijn.ongeluk.duik()) knipper(sec, wens.opzij);
      speler.verplaats({ x: houding.x, y: houding.y, z: houding.z, hoek: houding.hoek });
      houdZoom(kijker);
      return houding;
    },
  };
}
export type ZelfRijden = ReturnType<typeof maakZelfRijden>;
