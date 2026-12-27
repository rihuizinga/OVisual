import type { Stuur } from '../../wereld/bediening';
import { fietsstuur } from '../../wereld/fiets/stuur';
import type { Speler } from '../../wereld/speler';
import type { Bedienbaar, Houding, Plaats } from '../../wereld/typen';
import type { RustigeNavigatie } from '../../navigatie';
import { MATEN } from '../model/maten';
import { randVan } from '../plek/neergezet';
import { voetVan } from '../plek/parkeer';
import type { Geparkeerd } from '../typen';
import { naast, zoekStaplek } from './instap';
import type { Autogrond } from './ondergrond';
import { maakRijder, type Autorit, type Rijder } from './rijden';
import { maakVoorzichtig } from './voorzichtig';

/** Zo dichtbij moet je staan om in te stappen. */
const BEREIK_M = 2.6;
/** Pas als hij zo stil staat, kun je eruit. */
const STIL_MS = 0.25;
/** Stuur je zo lang flink een kant op, dan gaat de richtingaanwijzer aan. */
const [KNIPPER_UITSLAG, KNIPPER_NA_S, KNIPPER_S] = [0.55, 0.25, 0.7];
/** De camera staat achter een auto verder weg dan achter jou. */
const [ACHTER_M, DICHTST_ACHTER_M, VERST_ACHTER_M] = [8, 6, 15];

export type Autogeluid = 'deur' | 'claxon' | 'knipper';

export interface Rijopzet {
  speler: Speler;
  kijker: { zoom: () => number; zetZoom: (zoom: number) => void };
  navigatie: Pick<RustigeNavigatie, 'vloerBij' | 'botst'>;
  grond: (x: number, z: number) => number;
  /** Iedereen die loopt of fietst: daar remt de auto voor. */
  mensen: () => readonly Pick<Houding, 'x' | 'y' | 'z' | 'hoek' | 'snelheid'>[];
  bijBericht: (tekst: string) => void;
  speel: (wat: Autogeluid, plek: Plaats) => void;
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

interface Mijn {
  auto: Geparkeerd;
  rijder: Rijder;
  voorzichtig: ReturnType<typeof maakVoorzichtig>;
  /** Hoe ver de camera stond toen je instapte. */
  zoomEerst: number;
}

/** De auto waar je in zit, zoals hij er nu staat. */
function waar({ auto, rijder }: Mijn): Geparkeerd {
  const { x, y, z, hoek, helling, stuur, gereden, remt } = rijder.stand();
  return { ...auto, x, y, z, hoek, helling, rit: { stuur, gereden, remt, licht: true } };
}

/** De knop bij de dichtstbijzijnde auto. Je stapt in waar je staat: omlopen naar de andere deur hoeft niet. */
function instapding(autos: readonly Geparkeerd[], ik: Plaats, stapIn: (auto: Geparkeerd) => void): Bedienbaar[] {
  const ver = ({ x, y, z }: Geparkeerd) => (Math.abs(y - ik.y) > 1.5 ? Infinity : Math.hypot(x - ik.x, z - ik.z));
  const [auto] = autos.filter((een) => ver(een) < BEREIK_M + 1).sort((a, b) => ver(a) - ver(b));
  if (!auto) return [];
  const deur = { ...naast(auto, 0.35, 0), y: auto.y + MATEN[auto.soort].hoog * 0.7 };
  return [{
    id: `instap-${auto.id}`, naam: 'Auto', bereik: BEREIK_M, plek: () => deur,
    handelingen: () => [{ id: 'instappen', naam: 'Instappen', doe: () => stapIn(auto) }],
  }];
}

/** De knoppen onder het rijden. Uitstappen kan pas als je stilstaat. */
function rijding({ auto, rijder }: Mijn, stapUit: () => void, toeter: () => void): Bedienbaar {
  const rit = rijder.stand();
  const [uit, claxon] = [{ id: 'uitstappen', naam: 'Uitstappen', doe: stapUit }, { id: 'claxon', naam: 'Claxon', doe: toeter }];
  return {
    id: 'mijn-auto', naam: 'Je auto', altijd: true, bereik: 99,
    plek: () => ({ x: rit.x, y: rit.y + MATEN[auto.soort].hoog, z: rit.z }),
    handelingen: () => (Math.abs(rit.snelheid) < STIL_MS ? [uit, claxon] : [claxon]),
  };
}

/** Instappen, zelf rijden en weer uitstappen. Zolang je rijdt, volgt je personage de auto. */
export function maakZelfRijden(
  { speler, kijker, navigatie, grond, mensen, bijBericht, speel }: Rijopzet, { autos, autogrond, pak, zetNeer }: Parkeerplaats,
) {
  let mijn: Mijn | null = null;
  const knipper = maakKnipperlicht(() => mijn && speel('knipper', mijn.rijder.stand()));

  function stapIn(auto: Geparkeerd) {
    pak(auto);
    // Rijd je weg, dan zit de kabel er niet meer in.
    const los = { ...auto };
    delete los.laadt;
    const voorzichtig = maakVoorzichtig(mensen, auto.soort, autogrond);
    mijn = { auto: los, rijder: maakRijder(auto, auto.soort), zoomEerst: kijker.zoom(), voorzichtig };
    kijker.zetZoom(ACHTER_M);
    speel('deur', auto);
    bijBericht('Je zit in de auto. Veeg omhoog voor gas en omlaag om te remmen.');
  }

  function stapUit() {
    if (!mijn) return;
    const auto = waar(mijn);
    const plek = zoekStaplek(auto, { navigatie, grond });
    if (!plek) return bijBericht('Hier kun je niet uitstappen. Rijd een stukje verder.');
    kijker.zetZoom(mijn.zoomEerst);
    mijn = null;
    zetNeer(auto);
    speler.verplaats({ ...plek, hoek: auto.hoek });
    speel('deur', auto);
  }

  return {
    rijdt: () => mijn !== null,
    mijn: () => mijn && waar(mijn),
    rondom: () => (mijn ? randVan(waar(mijn), mijn.rijder.stand().snelheid) : []),
    /** Voor het verkeer: jij gaat voor. */
    voertuig() {
      if (!mijn) return [];
      const { hoek, snelheid } = mijn.rijder.stand();
      return [{ ...voetVan(waar(mijn)), hoek, snelheid, gaatVoor: true }];
    },
    rit: (): Readonly<Autorit> | null => mijn?.rijder.stand() ?? null,
    /** Zit je in een auto, dan kun je alleen die gebruiken. */
    dingen(ik: Plaats): readonly Bedienbaar[] {
      if (!mijn) return instapding(autos(), ik, stapIn);
      const { rijder } = mijn;
      return [rijding(mijn, stapUit, () => speel('claxon', rijder.stand()))];
    },
    /** Elk beeld. Geeft jouw houding in de auto, of null als je niet rijdt. */
    ververs(sec: number, stuur: Stuur, draaien: number): Houding | null {
      if (!mijn) return null;
      const wens = fietsstuur(stuur, draaien);
      const { x, y, z, hoek, snelheid } = sec > 0 ? mijn.rijder.ververs(sec, wens, autogrond, mijn.voorzichtig) : mijn.rijder.stand();
      knipper(sec, wens.opzij);
      speler.verplaats({ x, y, z, hoek });
      // Uit een auto stijg je niet op, en van te dichtbij zie je alleen het dak.
      const zoom = Math.min(VERST_ACHTER_M, Math.max(DICHTST_ACHTER_M, kijker.zoom()));
      if (zoom !== kijker.zoom()) kijker.zetZoom(zoom);
      return { x, y, z, hoek, snelheid, gebaar: 'zitten' };
    },
  };
}
export type ZelfRijden = ReturnType<typeof maakZelfRijden>;
