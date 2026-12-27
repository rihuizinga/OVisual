import * as THREE from 'three';
import { maakInhaler } from '@/lib/rekenen/inhalen';
import { maakNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import { maakBusdeel } from '../binnen/loopdeel';
import { maakBusmensen } from '../binnen/mensen';
import { maakBusnavigatie, type Bussen } from '../binnen/navigatie';
import { vrijeRuimte } from '../rit/verkeer';
import type { Voertuigsoort } from '../soort/typen';
import { SPOORSTUKKEN } from '../tram/weg';
import { afstandTot, isDicht, plekkenIn, stoelenIn, uitstapplek } from './binnenin';
import type { RijdendeBus } from './bus';
import { maakDienst, type Dienstopzet } from './dienst';
import { dichteOversteken } from './oversteken';
import { maakPassagier, type Buslink } from './passagier';
import { doorlopen } from './uitstap';

export interface Vlootopzet extends Dienstopzet, Omit<Buslink, 'kanEruit' | 'doorlopen'> {
  /** Staat deze plek op de kaart van de stad? Dan ligt er straat zodra je er aankomt. */
  kent: (plek: Plaats) => boolean;
  /** Mensen op het station, om voor te remmen. */
  mensen: () => readonly { houding: Plaats }[];
  /** Andere fietsers op straat. Daar wacht een bus ook voor, maar niet eeuwig. */
  fietsers: () => readonly { houding: Plaats }[];
}

export interface Meerit { plaats: Plaats; draai: number }

const BIJ_NUL = { x: 0, y: 0, z: 0, hoek: 0 };

/** Zo lang wacht een bus op een fietser die stilstaat; daarna rijdt hij zo lang door en gaat de fietser opzij. */
const [GEDULD_S, DOOR_S] = [8, 6];

/** Zo komt een bus nooit vast te staan achter iemand die op de weg blijft wachten. */
function maakGeduld() {
  const gewacht = new WeakMap<RijdendeBus, number>();
  return (bus: RijdendeBus, sec: number): boolean => {
    const { snel, fase, vertrekt } = bus.rit;
    const lang = gewacht.get(bus) ?? 0;
    const staatVast = snel < 0.1 && (fase === 'rijdt' || vertrekt);
    const nu = lang > GEDULD_S || staatVast ? lang + sec : 0;
    gewacht.set(bus, nu > GEDULD_S + DOOR_S ? 0 : nu);
    return nu <= GEDULD_S;
  };
}

/** Laat elke bus een stukje rijden. Ze remmen voor mensen en voor elkaar, en geven aan welke oversteken dicht moeten. */
function maakVerkeer(
  { oversteken, mensen, fietsers }: Vlootopzet, dienst: ReturnType<typeof maakDienst>, passagier: ReturnType<typeof maakPassagier>,
) {
  let dicht = new Set<string>();
  const overal = [...oversteken, ...SPOORSTUKKEN];
  const wachtOpFietsers = maakGeduld();
  function rijd(bus: RijdendeBus, i: number, sec: number, nu: number, ik: Plaats, lopers: readonly Plaats[]) {
    const opWeg = wachtOpFietsers(bus, sec) ? [...lopers, ...fietsers().map(({ houding }) => houding)] : lopers;
    const anderen = dienst.bussen().flatMap((een, j) => (j === i ? [] : [{ stand: een.stand(), soort: een.soort, gaatVoor: j < i }]));
    const mee = bus.ververs(sec, nu, {
      vertrek: dienst.vertrektijd(bus),
      ruimte: vrijeRuimte(bus.rijweg.weg, bus.rit.langs + bus.soort.neus, { stand: bus.stand(), soort: bus.soort }, opWeg, anderen),
      inDeur: bus.inDeur(ik), wacht: passagier.wachtOpJou(bus),
    });
    return bus === passagier.bus() ? mee(ik) : null;
  }
  /** Alles één stapje verder; geeft waar jij dan bent, als een bus je meeneemt. */
  function stap(sec: number, nu: number, ik: Plaats): Meerit | null {
    const anderen = mensen().map(({ houding }) => houding);
    const opWeg = passagier.bus() ? anderen : [ik, ...anderen];
    dicht = dichteOversteken(overal, dienst.bussen().map(({ rit, rijweg }) =>
      ({ langs: rit.langs, kruisingen: rijweg.kruisingen, rijdt: rit.fase === 'rijdt' || rit.vertrekt })), opWeg);
    return dienst.bussen().map((bus, i) => rijd(bus, i, sec, nu, ik, opWeg)).find((mee) => mee) ?? null;
  }
  /** Op een trage telefoon rijdt alles toch op de echte klok; lopen gaat dan wat rustiger. */
  const inhaal = maakInhaler();
  return {
    /** Komt er niets aan over deze oversteek? */
    vrij: (oversteek: string) => !dicht.has(oversteek),
    /** Geeft waar jij nu bent, als een bus je meeneemt. */
    ververs(sec: number, nu: number, ik: Plaats): Meerit | null {
      return inhaal(sec, nu).reduce<Meerit | null>((mee, [deel, om]) => {
        const verder = stap(deel, om, mee?.plaats ?? ik);
        return verder ? { plaats: verder.plaats, draai: (mee?.draai ?? 0) + verder.draai } : mee;
      }, null);
    },
  };
}

/** Wat je van dichtbij ziet: het binnenwerk, de chauffeur en de medereizigers van de dichtstbijzijnde bus. */
function maakDichtbij(groep: THREE.Group) {
  let figuren: ReturnType<typeof maakBusmensen> | null = null;
  return {
    ververs(sec: number, nu: number, bussen: readonly RijdendeBus[], oog: Plaats) {
      const ver = (bus: RijdendeBus) => afstandTot(bus, oog);
      for (const bus of bussen) bus.beeld.zetAfstand(ver(bus));
      const dichtst = [...bussen].sort((a, b) => ver(a) - ver(b))[0];
      if (dichtst) figuren ??= maakBusmensen(nu);
      const nieuw = figuren?.ververs(sec, dichtst ? { stand: dichtst.stand(), soort: dichtst.soort, zitters: dichtst.zitters } : null, oog);
      if (nieuw) groep.add(nieuw);
    },
    opruimen: () => figuren?.opruimen(),
  };
}

/** De vloer van een voertuig dat rijdt, per soort op een vaste plek; zie `maakBusnavigatie`. */
function maakVasteVloeren() {
  const maak = (soort: Voertuigsoort) => {
    const deel = maakBusdeel(BIJ_NUL, { naam: soort.naam, open: () => false, kniel: () => 0, stoep: null, bezet: new Set() }, soort);
    return { zitplekken: deel.zitplekken, navigatie: maakNavigatie(deel) };
  };
  const gemaakt = new Map<Voertuigsoort, ReturnType<typeof maak>>();
  return (soort: Voertuigsoort) => {
    const oud = gemaakt.get(soort) ?? maak(soort);
    gemaakt.set(soort, oud);
    return oud;
  };
}

/** Wat het lopen moet weten van alles wat rijdt. */
const rijdende = (bussen: () => readonly RijdendeBus[], vast: ReturnType<typeof maakVasteVloeren>): Bussen => ({
  rijdendeBij(plek) {
    const bus = bussen().find((een) => een.los() && een.binnen(plek));
    return bus ? { stand: bus.stand(), vloer: vast(bus.soort).navigatie } : null;
  },
  alle: () => bussen().map((bus) =>
    ({ stand: bus.stand(), soort: bus.soort, binnen: (plek) => bus.binnen(plek) || (!bus.los() && bus.inDeur(plek)) })),
});

/** Alle bussen op hun echte vertrektijden. Zonder tijden zijn er geen bussen. */
export function maakVloot(opzet: Vlootopzet) {
  const { navigatie, kent } = opzet;
  const groep = new THREE.Group();
  const passagier = maakPassagier({
    ...opzet,
    kanEruit: (bus) => bus.rijweg.verder.length === 0 || kent(uitstapplek(bus)),
    doorlopen: (bus, buiten) => doorlopen(bus.stand(), buiten, navigatie),
  });
  /** Hoe donker het is, van 0 tot 1. */
  let donker = 0;
  const metLicht = ({ beeld }: RijdendeBus) => beeld.zetLamp('rijden', 0.35 + 0.65 * donker);
  const dienst = maakDienst({
    ...opzet,
    bijBus(bus, komt) {
      if (komt) groep.add(bus.beeld.groep);
      if (komt) metLicht(bus);
      opzet.bijBus(bus, komt);
    },
  });
  const verkeer = maakVerkeer(opzet, dienst, passagier);
  const dichtbij = maakDichtbij(groep);
  const vast = maakVasteVloeren();
  const losseStoelen = (soort: Voertuigsoort) => vast(soort).zitplekken;
  return {
    groep,
    navigatie: maakBusnavigatie(navigatie, rijdende(dienst.bussen, vast)),
    vrij: verkeer.vrij,
    zetVertrekken: dienst.zetVertrekken,
    nogNietWeg: dienst.nogNietWeg,
    zetLoper: passagier.zetLoper,
    bussen: dienst.bussen,
    /** De bus waar je in bent; null daarbuiten. */
    mijn: passagier.bus,
    /** Rijd je mee met iets dat verder gaat dan de kaart van de stad reikt? */
    verder: () => (passagier.bus()?.rijweg.verder.length ?? 0) > 1,
    /** Ben je nu in een bus? */
    binnen: () => passagier.bus() !== null,
    /** Loop je nu door de deur? Dan kijk je even door je eigen ogen. */
    doorDeur: passagier.doorDeur,
    waar: passagier.waar,
    plekkenBinnen: (ik: Plaats, gaZitten: () => void) =>
      plekkenIn(passagier.bus(), stoelenIn(passagier.bus(), losseStoelen), ik, gaZitten),
    bedienbaar: (ik: Plaats) => passagier.dingen(dienst.bussen(), ik),
    zitplekken: () => stoelenIn(passagier.bus(), losseStoelen),
    dicht: (x: number, y: number, z: number) => isDicht(dienst.bussen(), passagier.bus(), { x, y, z }),
    zetLampen(sterkte: number) {
      donker = sterkte;
      dienst.bussen().forEach(metLicht);
    },
    /** Rijdt alles een stukje verder; geeft waar jij nu bent als een bus je meeneemt. */
    ververs(sec: number, nu: number, ik: Plaats, oog: Plaats): Meerit | null {
      dienst.ververs(sec, nu, ik);
      passagier.ververs(sec, nu, ik, dienst.bussen());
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
