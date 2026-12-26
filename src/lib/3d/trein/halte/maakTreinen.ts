import type { Vertrek } from '@/services/ov/types';
import type { Bedienbaar, Navigatie, Plaats } from '../../wereld/typen';
import type { Aanwezige } from '../bediening/bediening';
import type { TreinZitplek } from '../loopvlakken';
import type { Haltemelding } from './haltegeluid';
import { inTrein, type Haltetrein, type Meerijder } from './haltetrein';
import { instapknop } from './instapdeur';
import { kiesTreinen } from './kiesTreinen';
import { maakSporen, type Bezet, type Treinopzet } from './sporen';

/** Verder van het station laden we geen treinen. */
const DICHTBIJ_M = 700;
/** Na zoveel meter is ook het laatste rijtuig de tunnel uit. */
const UIT_BEELD_M = 620;
/** Zo vaak kijken we of er een nieuwe trein komt. */
const KIJK_MS = 1000;
/** Vanaf de straat zie je een trein in de tunnel nooit. */
const STRAAT_Y = -1;
/** Zo ver reikt de knop van de wereld, en zo dicht bij een stoel moet je zijn om te gaan zitten. */
const [REIK_M, STOEL_M] = [7, 2];
/** Vrije hoogte boven de vloer waar je staat; een schatting die ook voor een dubbeldekker klopt. */
const PLAFOND_M = 1.9;
/** Binnenkant van de zijwand. */
const WAND_M = 1.3;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

export interface Beeld {
  /** Waar de camera is. */
  oog: Plaats;
  mensen: readonly Aanwezige[];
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

/** Wat de speler nu in handbereik heeft. */
function dingenBij({ trein, naam, ikBinnen, instappen, fase }: Haltetrein, ik: Plaats, loop: Treinopzet['loop']): Bedienbaar[] {
  const { langs } = trein.naarTrein(ik);
  if (langs < -REIK_M || langs > trein.lengte + REIK_M) return [];
  const knop = fase === 'staat' ? instapknop({ trein, naam, ikBinnen, instappen, loop }, ik) : null;
  const rond = trein.bedienbaar.filter(({ plek }) => ver(plek(), ik) < REIK_M);
  return knop ? [knop, ...rond] : rond;
}

/** Ligt deze plek buiten de trein waar de speler in is? Daar hoort de camera niet. */
function isBuiten(mijn: Haltetrein | null, ik: Plaats, plek: Plaats): boolean {
  if (!mijn) return false;
  const lokaal = inTrein(mijn.trein, plek);
  return !lokaal || Math.abs(lokaal.opzij) > WAND_M || plek.y > ik.y + PLAFOND_M;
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
  const treinen = () => bezet.flatMap(({ halte }) => (halte ? [halte.stand] : []));
  const mijn = () => treinen().find(({ ikBinnen }) => ikBinnen) ?? null;

  function kijk() {
    if (nu - gekeken < KIJK_MS || vertrekken.length === 0 || Math.hypot(ik.x, ik.z) > DICHTBIJ_M) return;
    gekeken = nu;
    begonnen ||= nu;
    for (const komend of kiesTreinen(vertrekken.filter(({ rit }) => sporen.kan(rit)), nu, isBezet)) sporen.laad(komend, nu === begonnen);
  }

  function stap(plek: Bezet, sec: number, mensen: readonly Aanwezige[]): Meerijder[] {
    if (!plek.halte) return [];
    const { stand } = plek.halte;
    const mee = plek.halte.stap(sec, nu, plek.verwacht, ik, mensen);
    plek.wacht?.(stand, meld);
    zetVloer(plek, stand, opzet.navigatie);
    if (stand.fase === 'weg' && stand.langs > UIT_BEELD_M && !stand.ikBinnen) sporen.haalWeg(plek);
    return mee;
  }

  return {
    groep, treinen, mijn,
    /** Nieuwe tijden, bijvoorbeeld elke halve minuut. */
    zetVertrekken(nieuw: readonly Vertrek[]) {
      vertrekken = nieuw;
      for (const plek of bezet) {
        const vertrek = nieuw.find(({ rit }) => rit === plek.rit);
        if (vertrek) plek.verwacht = Date.parse(vertrek.verwacht);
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
      return mee;
    },
    /** Knoppen en spullen om je heen, met "Instappen" of "Uitstappen" bij een open deur. */
    bedienbaar: (): Bedienbaar[] => treinen().flatMap((trein) => dingenBij(trein, ik, opzet.loop)),
    /** Stoelen vlak bij je in de trein waar je in staat; de dichtstbijzijnde eerst. */
    zitplekken: (): TreinZitplek[] => (mijn()?.trein.zitplekken ?? [])
      .filter((stoel) => ver(stoel, ik) < STOEL_M && Math.abs(stoel.y - ik.y) < 1).sort((a, b) => ver(a, ik) - ver(b, ik)),
    ruimte: { dicht: (x: number, y: number, z: number): boolean => isBuiten(mijn(), ik, { x, y, z }) },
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
