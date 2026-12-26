import * as THREE from 'three';
import { maakNavigatie } from '../../navigatie';
import type { Plaats, Zitplek } from '../../wereld/typen';
import { naarBus, naarWereld } from '../binnen/ligging';
import { maakBusdeel, type Buszitplek } from '../binnen/loopdeel';
import { maakBusmensen } from '../binnen/mensen';
import { maakBusnavigatie } from '../binnen/navigatie';
import { CHAUFFEURSVAK } from '../model/cabine';
import { ASSEN, BINNEN, DEUREN, HALF, HOOG, LANG, VLOER } from '../model/maten';
import type { Haltestraat } from '../halte/haltestraat';
import { vrijeRuimte } from '../rit/verkeer';
import { standOp } from '../weg/busweg';
import type { RijdendeBus } from './bus';
import { maakDienst, type Dienstopzet } from './dienst';
import { dichteOversteken } from './oversteken';
import { maakPassagier, type Buslink } from './passagier';

export interface Vlootopzet extends Dienstopzet, Omit<Buslink, 'kanEruit'> {
  /** De straat bij de halte waar je straks uitstapt. */
  straat: Haltestraat;
  /** Mensen op het station, om voor te remmen. */
  mensen: () => readonly { houding: Plaats }[];
}

export interface Meerit { plaats: Plaats; draai: number }

const BIJ_NUL = { x: 0, y: 0, z: 0, hoek: 0 };

/** Zitplekken om je heen in de bus waar je in bent, ook als hij rijdt. */
function stoelenIn(bus: RijdendeBus | null, los: readonly Buszitplek[]): (Zitplek & { gang: Plaats })[] {
  if (!bus) return [];
  if (!bus.los()) return [...bus.zitplekken()];
  const stand = bus.stand();
  return los.filter((_, i) => !bus.bezet.has(i))
    .map((stoel) => ({ ...stoel, ...naarWereld(stand, stoel), hoek: stand.hoek, gang: naarWereld(stand, stoel.gang) }));
}

/** In de cabine van de chauffeur, met een handbreed erbij zodat je niet door de wand kijkt. */
const inCabine = ({ x, z }: Plaats) => x < CHAUFFEURSVAK.rechts + 0.12 && z < CHAUFFEURSVAK.tot + 0.12;

/** Zit de camera buiten de bus waar je in bent, of juist in een bus waar je naast staat? */
function isDicht(bussen: readonly RijdendeBus[], eigen: RijdendeBus | null, plek: Plaats): boolean {
  if (eigen) {
    const { x, y, z } = naarBus(eigen.stand(), plek);
    return inCabine({ x, y, z }) || Math.abs(x) > BINNEN - 0.12 || z < 0.45 || z > LANG - 0.3 || y > HOOG.plafond - 0.08;
  }
  return bussen.some((een) => {
    const { x, y, z } = naarBus(een.stand(), plek);
    return Math.abs(x) < HALF + 0.1 && z > -0.1 && z < LANG + 0.1 && y > 0 && y < HOOG.dak;
  });
}

/** Waar je op de stoep staat als je bij de laatste halte uitstapt. */
function uitstapplek({ rijweg: { weg } }: RijdendeBus): Plaats {
  const { van, tot } = DEUREN[0]!;
  return naarWereld(standOp(weg, weg.stops.at(-1)!), { x: HALF + 0.7, y: -weg.y, z: (van + tot) / 2 });
}

/** Laat elke bus een stukje rijden. Ze remmen voor mensen en voor elkaar, en geven aan welke oversteken dicht moeten. */
function maakVerkeer(
  { oversteken, mensen }: Vlootopzet, dienst: ReturnType<typeof maakDienst>, passagier: ReturnType<typeof maakPassagier>,
) {
  let dicht = new Set<string>();
  function rijd(bus: RijdendeBus, i: number, sec: number, nu: number, ik: Plaats, opWeg: readonly Plaats[]) {
    const anderen = dienst.bussen().flatMap((een, j) => (j === i ? [] : [{ stand: een.stand(), gaatVoor: j < i }]));
    const mee = bus.ververs(sec, nu, {
      vertrek: dienst.vertrektijd(bus),
      ruimte: vrijeRuimte(bus.rijweg.weg, bus.rit.langs - ASSEN.voor, bus.stand(), opWeg, anderen),
      inDeur: bus.inDeur(ik), wacht: passagier.wachtOpJou(bus),
    });
    return bus === passagier.bus() ? mee(ik) : null;
  }
  return {
    vrij: (letter: string) => !dicht.has(`busoversteek-${letter}`),
    /** Geeft waar jij nu bent, als een bus je meeneemt. */
    ververs(sec: number, nu: number, ik: Plaats): Meerit | null {
      const anderen = mensen().map(({ houding }) => houding);
      const opWeg = passagier.bus() ? anderen : [ik, ...anderen];
      dicht = dichteOversteken(oversteken, dienst.bussen().map(({ rit, rijweg }) =>
        ({ langs: rit.langs, kruisingen: rijweg.kruisingen, rijdt: rit.fase === 'rijdt' || rit.vertrekt })), opWeg);
      return dienst.bussen().map((bus, i) => rijd(bus, i, sec, nu, ik, opWeg)).find((mee) => mee) ?? null;
    },
  };
}

/** Wat je van dichtbij ziet: het binnenwerk, de chauffeur en de medereizigers van de dichtstbijzijnde bus. */
function maakDichtbij(groep: THREE.Group) {
  let figuren: ReturnType<typeof maakBusmensen> | null = null;
  return {
    ververs(sec: number, nu: number, bussen: readonly RijdendeBus[], oog: Plaats) {
      const ver = (bus: RijdendeBus) => Math.hypot(bus.stand().x - oog.x, bus.stand().z - oog.z);
      for (const bus of bussen) bus.beeld.zetAfstand(ver(bus));
      const dichtst = [...bussen].sort((a, b) => ver(a) - ver(b))[0];
      if (dichtst) figuren ??= maakBusmensen(nu);
      const nieuw = figuren?.ververs(sec, dichtst ? { stand: dichtst.stand(), zitters: dichtst.zitters } : null, oog);
      if (nieuw) groep.add(nieuw);
    },
    opruimen: () => figuren?.opruimen(),
  };
}

/** Waar je in de bus heen kunt lopen. */
function plekkenIn(bus: RijdendeBus | null, stoelen: readonly Buszitplek[], ik: Plaats, gaZitten: () => void) {
  if (!bus) return [];
  const { hoek } = bus.stand();
  const bij = (id: string, naam: string, i: number) => {
    const { van, tot } = DEUREN[i]!;
    return { id, naam, plekken: [{ ...naarWereld(bus.stand(), { x: 0.35, y: VLOER, z: (van + tot) / 2 }), hoek: hoek + Math.PI / 2 }] };
  };
  const ver = ({ gang: { x, z } }: Buszitplek) => Math.hypot(x - ik.x, z - ik.z);
  const vrij = [...stoelen].sort((a, b) => ver(a) - ver(b)).slice(0, 1);
  const zitten = vrij.map(({ gang }) => ({ id: 'bus-stoel', naam: 'Een zitplaats', plekken: [{ ...gang, hoek }], na: gaZitten }));
  const deuren = [bij('bus-voordeur', 'De voordeur', 0), bij('bus-middendeur', 'De middelste deur', 1)];
  return [{ kop: 'In de bus', bestemmingen: [...zitten, ...deuren] }];
}

/** Alle bussen op hun echte vertrektijden. Zonder tijden zijn er geen bussen. */
export function maakVloot(opzet: Vlootopzet) {
  const { navigatie, straat } = opzet;
  const groep = new THREE.Group();
  const passagier = maakPassagier({ ...opzet, kanEruit: (bus) => bus.rijweg.verder.length === 0 || straat.ligt(uitstapplek(bus)) });
  /** Hoe donker het is, van 0 tot 1. */
  let donker = 0;
  const metLicht = ({ beeld }: RijdendeBus) => beeld.zetLamp('rijden', 0.35 + 0.65 * donker);
  const dienst = maakDienst({
    ...opzet,
    bijBus(bus, komt) {
      if (komt) {
        groep.add(bus.beeld.groep);
        metLicht(bus);
      }
      opzet.bijBus(bus, komt);
    },
  });
  const verkeer = maakVerkeer(opzet, dienst, passagier);
  const dichtbij = maakDichtbij(groep);
  /** De vloer van een bus die rijdt, op een vaste plek; zie `maakBusnavigatie`. */
  const vast = maakBusdeel(BIJ_NUL, { naam: 'bus', open: () => false, kniel: () => 0, stoep: null, bezet: new Set() });
  return {
    groep,
    navigatie: maakBusnavigatie(navigatie, maakNavigatie(vast), {
      rijdendeBij: (plek) => dienst.bussen().find((bus) => bus.los() && bus.binnen(plek))?.stand() ?? null,
      alle: () => dienst.bussen().map((bus) =>
        ({ stand: bus.stand(), binnen: (plek) => bus.binnen(plek) || (!bus.los() && bus.inDeur(plek)) })),
    }),
    vrij: verkeer.vrij,
    zetVertrekken: dienst.zetVertrekken,
    zetLoper: passagier.zetLoper,
    bussen: dienst.bussen,
    /** Ben je nu in een bus? */
    binnen: () => passagier.bus() !== null,
    waar: passagier.waar,
    plekkenBinnen: (ik: Plaats, gaZitten: () => void) =>
      plekkenIn(passagier.bus(), stoelenIn(passagier.bus(), vast.zitplekken), ik, gaZitten),
    bedienbaar: (ik: Plaats) => passagier.dingen(dienst.bussen(), ik),
    zitplekken: () => stoelenIn(passagier.bus(), vast.zitplekken),
    dicht: (x: number, y: number, z: number) => isDicht(dienst.bussen(), passagier.bus(), { x, y, z }),
    zetLampen(sterkte: number) {
      donker = sterkte;
      dienst.bussen().forEach(metLicht);
    },
    /** Rijdt alles een stukje verder; geeft waar jij nu bent als een bus je meeneemt. */
    ververs(sec: number, nu: number, ik: Plaats, oog: Plaats): Meerit | null {
      dienst.ververs(sec, nu);
      passagier.ververs(sec, nu, ik, dienst.bussen());
      // Pas als je in een bus stapt die verder rijdt, heb je de straat daar nodig.
      if (passagier.bus()?.rijweg.verder.length) straat.leg();
      const mee = verkeer.ververs(sec, nu, ik);
      dichtbij.ververs(sec, nu, dienst.bussen(), oog);
      return mee;
    },
    opruimen() {
      dienst.opruimen();
      dichtbij.opruimen();
      groep.removeFromParent();
    },
  };
}

export type Vloot = ReturnType<typeof maakVloot>;
