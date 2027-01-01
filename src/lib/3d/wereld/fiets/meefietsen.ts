import * as THREE from 'three';
import { magBewegen } from '@/lib/beweging';
import { bouwHuurrij, maakFietsen, type Diefstalopzet, type Fietsen } from '../../fiets';
import type { Drukte } from '../../navigatie';
import type { Stuur } from '../bediening';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Speler } from '../speler';
import { STIL_MS } from '../meekijken';
import { STRAAT_M } from '../plaats/straat';
import type { Bedienbaar, Handeling, Plaats, Rijmeter, Stand } from '../typen';
import { OPSTIJG_M } from '../zoom';
import { AANTAL, maakFietsers } from './fietsers';
import { laatFietsenHoren, type Fietsklanken } from './fietsklank';
import { maakFietstocht } from './fietstocht';
import { huurplekBuiten } from './huurplekken';
import { maakOndergrond } from './ondergrond';
import { fietsstuur } from './stuur';
import { maakVoorzichtig } from './voorzichtig';

/** Zo lang kijk je onder het fietsen opzij nadat je hebt geveegd; daarna kijk je weer naar de weg. */
const BLIK_S = 1;
const KMU = 3.6;
/** Zover loopt de wijzerplaat: gewoon, en als je harder mag. */
const [PLAAT, HARDE_PLAAT] = [30, 60];

export interface Meefietsopzet extends Diefstalopzet {
  code: string;
  station: Stationsplaats;
  speler: Speler;
  kijker: { zoom: () => number; zetZoom: (zoom: number) => void };
  klank: Fietsklanken;
  /** Rijd je in een trein, dan hoor je de fietsers van het station niet meer. */
  hoorbaar: () => boolean;
  /** De mensen om je heen. */
  drukte: Drukte;
  /** Je belt: wie voor je loopt, kan opzij gaan. */
  bijBel?: ((bel: { plek: Plaats; hoek: number; snelheid: number }) => void) | undefined;
}

/** Loop je met de fiets, dan ga je de kant op die je kijkt, net als zonder fiets. */
export const naarBlik = (stuur: Stuur, blik: number): Stuur =>
  (stuur.vooruit > 0 ? { ...stuur, opzij: Math.max(-1, Math.min(1, stuur.opzij + blik * 1.5)) } : stuur);

const blijfKijken = (speler: Speler) => (handeling: Handeling): Handeling => ({
  ...handeling,
  doe() {
    handeling.doe();
    speler.verplaats(speler.stand());
  },
});

/** De huurfietsen op de stoep, als die er bij dit station zijn. */
function zetHuurrij(code: string, { grond, navigatie }: Stationsplaats) {
  const plek = huurplekBuiten(code, grond);
  if (!plek) return null;
  const rij = bouwHuurrij(plek);
  const haalWeg = navigatie.voegToe({ vloeren: [], hindernissen: rij.hindernissen });
  return { ...rij, opruimen: () => [rij.opruimen, haalWeg].forEach((doe) => doe()) };
}

/** Zegt waar je belt, zodat mensen opzij kunnen gaan. */
function laatWeten(fietsen: Fietsen, bijBel: Meefietsopzet['bijBel']) {
  const ik = fietsen.actief()?.stand();
  if (ik) bijBel?.({ plek: { x: ik.x, y: ik.y, z: ik.z }, hoek: ik.hoek, snelheid: ik.snelheid });
}

/** Waar je fiets staat, en waar je er een kunt huren. */
function fietsdoelen(fietsen: Fietsen) {
  const huurplek = fietsen.huurplek();
  const mijne = [fietsen.gehuurd(), fietsen.eigen()].flatMap((fiets) => {
    const gevonden = fiets?.zoek();
    if (!fiets || !gevonden) return [];
    const { id, naam } = fiets;
    return [{ id, naam: `${naam}: ${gevonden.uitleg}`, plek: gevonden.doel }];
  });
  return [...mijne, ...(huurplek ? [{ id: 'huurfietsen', naam: 'Fiets huren', plek: huurplek }] : [])];
}

function haalEigen(fietsen: Fietsen, hier: Stand): boolean {
  const eigen = fietsen.eigen();
  if (!eigen?.haal(hier)) return false;
  eigen.stapOp();
  return true;
}

/** De snelheidsmeter op je stuur, en of je harder mag. Onthoudt je keus als je even afstapt. */
function maakMeter(snelheid: () => number | null) {
  let hard = false;
  return {
    hard: () => hard,
    /** Hoe hard je fietst; null als je niet op een fiets zit. */
    meter(): Rijmeter | null {
      const nu = snelheid();
      return nu === null ? null : { kmu: Math.round(Math.abs(nu) * KMU), tot: hard ? HARDE_PLAAT : PLAAT, hard, achteruit: nu < -0.05 };
    },
    zetHard: (aan: boolean) => void (hard = aan),
  };
}

/** Fietsen in de wereld: huren, meenemen, rijden en weer neerzetten. Zolang je een fiets hebt, volgt je personage de fiets. */
export function maakMeefietsen({ code, station, speler, kijker, klank, hoorbaar, drukte, bijBel, ...diefstal }: Meefietsopzet) {
  const stalling = station.wereld.stalling ?? null;
  const ondergrond = maakOndergrond({ navigatie: station.navigatie, stalling });
  const huurrij = zetHuurrij(code, station);
  const fietsen = maakFietsen({
    station: code, naam: station.naam, stalling, huurpunt: huurrij?.huurpunt, ...ondergrond, ...diefstal, grond: station.grond,
    bijGeluid(geluid, plek) {
      klank.fiets(geluid, { ...plek });
      if (geluid === 'bel') laatWeten(fietsen, bijBel);
    },
  });
  const voorzichtig = maakVoorzichtig(drukte);
  const { grond, straat: { ligt } } = station;
  // Een ander, en jij als het vanzelf gaat, blijft netjes op de weg.
  const netjes = { ...ondergrond, rijdbaar: ondergrond.netjes, grond };
  const anderen = maakFietsers({ ...netjes, straal: STRAAT_M, ligt, rustig: !magBewegen() });
  const mijn = () => fietsen.actief()?.rijdend() ?? null;
  const maakStil = laatFietsenHoren(klank, { hoorbaar, mijn, aantal: AANTAL, ander: anderen.rijdend });
  const groep = new THREE.Group().add(fietsen.groep, anderen.groep, ...(huurrij ? [huurrij.groep] : []));
  const tocht = maakFietstocht({ ...netjes, zoekTocht: station.straat.zoekTocht, fiets: fietsen.actief });
  const [heeft, rijdt] = [() => fietsen.actief() !== null, () => fietsen.actief()?.modus() === 'rijden'];
  const teller = maakMeter(() => mijn()?.snelheid ?? null);

  return {
    groep,
    zetLicht: (sterkte: number) => void [fietsen.zetLicht(sterkte), anderen.zetLicht(sterkte)],
    /** Vanzelf ergens heen fietsen. */
    tocht,
    anderen, heeft,
    /** Heb je een gestolen fiets, en hoe die teruggaat. */
    diefstal: { ...fietsen.diefstal, rijdt },
    rijdt, ...teller,
    /** Zo lang mag je met de fiets rondkijken: onder het rijden even, anders zo lang je wilt. */
    rondkijken: () => (rijdt() && Math.abs(fietsen.actief()!.stand().snelheid) > STIL_MS ? BLIK_S : Infinity),
    /** Met een fiets bij je kun je alleen die gebruiken; de rest gaat pas als hij staat. `ookNu` blijft er wel bij staan. */
    dingen(andere: () => readonly Bedienbaar[], ookNu: () => readonly Bedienbaar[] = () => []): readonly Bedienbaar[] {
      if (!heeft()) return [...andere(), ...fietsen.bedienbaar()];
      // Je bent er al: ernaartoe lopen hoeft niet, en je blijft kijken waar je keek.
      const mijne = fietsen.bedienbaar().map((ding) =>
        ({ ...ding, sta: undefined, handelingen: () => ding.handelingen().map(blijfKijken(speler)) }));
      return [...mijne, ...ookNu()];
    },
    /** Je eigen fiets komt naar je toe en je stapt op, als dat hier mag. Geeft false als hier geen fiets kan. */
    haal: () => haalEigen(fietsen, speler.stand()),
    /** Zet je fiets hier neer, bijvoorbeeld omdat je verder in een rolstoel rijdt. */
    zetNeer() {
      for (const doe of ['af', 'standaard'])
        fietsen.bedienbaar().flatMap((ding) => ding.handelingen()).find(({ id }) => id === doe)?.doe();
    },
    /** Waar je fiets staat, en waar je er een kunt huren. */
    bestemmingen: () => (heeft() ? [] : fietsdoelen(fietsen)),
    /** Elk beeld; `blik` is hoe ver je naast de fiets kijkt. Geeft jouw houding met de fiets, of null als je gewoon loopt. */
    ververs(sec: number, stuur: Stuur, draaien: number, blik = 0) {
      huurrij?.ververs(speler.stand());
      const [mijne, zelf] = [fietsen.actief(), { ...fietsstuur(stuur, draaien), hard: teller.hard(), zelfSturen: true }];
      const wens = tocht.ververs(sec, zelf) ?? (rijdt() ? zelf : naarBlik(zelf, blik));
      const houding = fietsen.ververs(sec, mijne ? voorzichtig(sec, mijne.stand(), wens) : wens, speler.stand());
      if (!houding) return null;
      const { x, y, z, hoek } = houding;
      speler.verplaats({ x, y, z, hoek });
      // Met een fiets vlieg je niet.
      if (kijker.zoom() > OPSTIJG_M) kijker.zetZoom(OPSTIJG_M);
      return houding;
    },
    opruimen() {
      maakStil();
      huurrij?.opruimen();
      fietsen.opruimen();
      anderen.opruimen();
    },
  };
}

export type Meefietsen = ReturnType<typeof maakMeefietsen>;
