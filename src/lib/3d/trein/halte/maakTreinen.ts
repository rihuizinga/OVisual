import type { Vertrek } from '@/services/ov/types';
import type { Navigatie, Plaats } from '../../wereld/typen';
import type { Aanwezige } from '../bediening/bediening';
import type { Haltemelding } from './haltegeluid';
import type { Haltetrein, Meerijder } from './haltetrein';
import { maakHandbereik } from './handbereik';
import { kiesTreinen } from './kiesTreinen';
import type { Bezet } from './bezetting';
import type { Aankomst } from '../meerijden/onderweg';
import { maakVertrekbeeld } from '../meerijden/uitrit';
import { maakSporen, type Treinopzet } from './sporen';

/** Verder van het station laden we geen treinen. */
const DICHTBIJ_M = 700;
/** Na zoveel meter is ook het laatste rijtuig de tunnel uit. */
const UIT_BEELD_M = 620;
/** Zo vaak kijken we of er een nieuwe trein komt. */
const KIJK_MS = 1000;
/** Vanaf de straat zie je een trein in de tunnel nooit. */
const STRAAT_Y = -1;
export interface Beeld {
  /** Waar de camera is. */
  oog: Plaats;
  mensen: readonly Aanwezige[];
}

/** Wat de trein laat horen, en wat er op zijn schermen staat. */
function werkBij({ wacht, scherm }: Bezet, stand: Haltetrein, nu: number, meld: Haltemelding) {
  wacht?.(stand, meld);
  scherm?.(nu);
}

/** De vloeren horen bij het perron vanaf het moment dat een deur opengaat tot alle deuren dicht zijn. */
function zetVloer(plek: Bezet, { fase, trein }: Haltetrein, navigatie: Navigatie) {
  if (fase === 'staat' && !trein.deuren.dicht) {
    plek.haalVloerWeg ??= navigatie.voegToe({ vloeren: trein.vloeren, hindernissen: trein.hindernissen });
  } else if (plek.haalVloerWeg) {
    plek.haalVloerWeg();
    plek.haalVloerWeg = null;
  }
}

/**
 * Alle treinen van een station: ze rijden op de echte vertrektijden binnen, openen hun deuren aan de perronkant en vertrekken na het
 * fluitje. Hoe lang een trein staat en hoe hij remt, is een schatting. Zonder spoor, richting of tekening komt een trein niet.
 */
export function maakTreinen(opzet: Treinopzet) {
  let [nu, gekeken, begonnen] = [0, -Infinity, 0];
  let ik: Plaats = { x: 0, y: 0, z: 0 };
  let vertrekken: readonly Vertrek[] = [];
  const luisteraars = new Set<Haltemelding>();
  const meld: Haltemelding = (...melding) => luisteraars.forEach((luister) => luister(...melding));
  const sporen = maakSporen(opzet, () => nu);
  const { groep, bezet, isBezet } = sporen;
  const uit = maakVertrekbeeld(opzet.station.basis, groep, opzet.toneel);
  const treinen = () => bezet.flatMap(({ halte }) => (halte ? [halte.stand] : []));

  function kijk() {
    if (nu - gekeken < KIJK_MS || vertrekken.length === 0 || Math.hypot(ik.x, ik.z) > DICHTBIJ_M) return;
    [gekeken, begonnen] = [nu, begonnen || nu];
    for (const komend of kiesTreinen(vertrekken.filter(({ rit }) => sporen.kan(rit)), nu, isBezet)) sporen.laad(komend, nu === begonnen);
  }

  function stap(plek: Bezet, sec: number, mensen: readonly Aanwezige[]): Meerijder[] {
    if (!plek.halte) return [];
    const { stand } = plek.halte;
    const mee = plek.halte.stap(sec, nu, plek.verwacht, ik, mensen);
    werkBij(plek, stand, nu, meld);
    zetVloer(plek, stand, opzet.navigatie);
    if (stand.ikBinnen) uit.stap(sec, stand, plek.halte.baan, mee.find(({ wie }) => wie === null)?.plaats ?? ik);
    if (stand.fase === 'weg' && stand.langs > UIT_BEELD_M) sporen.rijdUit(plek, stand.langs, mee.find(({ wie }) => wie === null)?.plaats);
    return mee;
  }

  return {
    groep, treinen,
    /** Ligt dit spoor op de kaart? Zo niet, dan kan hier geen trein aankomen; vraag het voor `magMee`. */
    kent: sporen.kent,
    ...maakHandbereik(treinen, () => ik, opzet.loop),
    /** Nieuwe tijden, bijvoorbeeld elke halve minuut. */
    zetVertrekken(nieuw: readonly Vertrek[]) {
      vertrekken = nieuw;
      for (const plek of bezet) {
        const vertrek = nieuw.find(({ rit }) => rit === plek.rit);
        if (vertrek) Object.assign(plek, { vertrek, verwacht: Date.parse(vertrek.verwacht) });
      }
    },
    /** Elk beeld, met de tijd in milliseconden. Geeft terug wie er in een rijdende trein is en waar die nu staat. */
    ververs(sec: number, tijd: number, speler: Plaats, { oog, mensen }: Beeld): Meerijder[] {
      [nu, ik] = [tijd, speler];
      groep.visible = opzet.station.basis >= 0 || oog.y < STRAAT_Y;
      kijk();
      const mee = [...bezet].flatMap((plek) => stap(plek, sec, mensen));
      // Reed je mee, dan tellen knoppen en stoelen vanaf je nieuwe plek.
      ik = mee.find(({ wie }) => wie === null)?.plaats ?? ik;
      if (!treinen().some(({ ikBinnen }) => ikBinnen)) uit.weg();
      return mee;
    },
    /**
     * Neemt een trein over die al rijdt, met de speler erin (`onderweg.stop()`); hij rolt binnen en opent zijn deuren. Geeft de nieuwe plek
     * van de speler en hoeveel die gedraaid is. Null als het spoor hier niet op de kaart staat.
     */
    ontvang(aankomst: Aankomst, tijd: number): { plaats: Plaats; draai: number } | null {
      nu = tijd;
      const speler = sporen.neemOver(aankomst, vertrekken);
      ik = speler?.plaats ?? ik;
      return speler;
    },
    /** Hoor het fluitje en de deuren, met de plek. Geeft terug hoe je stopt met luisteren. */
    bijGebeurtenis(luister: Haltemelding) {
      luisteraars.add(luister);
      return () => void luisteraars.delete(luister);
    },
    zetLampen: sporen.zetLampen,
    beweegt: () => treinen().some(({ trein }) => trein.beweegt()),
    opruimen: sporen.opruimen,
  };
}

export type Treinen = ReturnType<typeof maakTreinen>;
