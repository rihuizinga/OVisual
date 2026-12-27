import type { Toeval } from '@/lib/rekenen/toeval';
import type { Personagehouding } from '../../personage/beweging/beweger';
import type { Passagier } from '../../trein/reizigers/passagier';
import type { Treinwereld } from '../../trein/treinwereld';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Dienstpraat } from '../praat/dienst';
import { isIngecheckt, maakAnderpraat } from './ander';
import { maakSpelerbeurt } from './speler';
import { BIJNA_ER, LATER, MAG_IK_LANGS } from './zinnen';

export interface Controlewereld {
  /** De trein waarin je tussen twee stations rijdt, en hoeveel seconden dat nog duurt; null op een station. */
  rit: () => { trein: Pick<Treinwereld, 'conducteur' | 'zoektStoel'>; nogSec: number } | null;
  speler: { stand: () => Stand; zit: () => boolean };
  /** De echte stand van je kaart: heb je bij het poortje ingecheckt? */
  ingecheckt: () => boolean;
  piep: (goed: boolean, plek: Plaats) => void;
  /** Staat er een omroepbericht in beeld? Dan wacht de conducteur met zijn vraag tot dat voorbij is. */
  omroept?: () => boolean;
  praat: Dienstpraat;
  bijBericht: (tekst: string) => void;
  toeval: Toeval;
  nu?: () => number;
  /** Ging je zonder kaart door een poortje? Dan komt de conducteur deze rit zeker langs. */
  verdacht?: () => boolean;
  bijGevraagd?: () => void;
  /** Kans per rit; alleen om na te kijken kan dat altijd zijn. */
  kans?: number;
}

/** Niet elke rit. */
const KANS = 0.4;
/** Eerst zoekt iedereen een stoel. */
const [NA_S, SPREIDING_S] = [20, 25];
/** Naast het lopen heen en terug moet er zoveel tijd zijn. Zo lang voor het station is hij weer bij zijn deur. */
const [MINSTENS_S, OP_TIJD_S] = [100, 25];
/** Langer dan dit duurt een ronde nooit. */
const HOOGSTENS_S = 240;

/** Per rit één keer kijken of en wanneer hij langskomt. */
function maakRooster({ toeval, kans = KANS, verdacht = () => false }: Controlewereld) {
  let begint: number | null = null;
  return {
    /** Waar op het moment dat hij begint. */
    isTijd(sec: number, tijdOver: number, vol: boolean): boolean {
      begint ??= verdacht() || toeval() < kans ? NA_S + toeval() * SPREIDING_S : Infinity;
      begint -= sec;
      if (begint > 0 || vol) return false;
      begint = Infinity;
      return tijdOver > MINSTENS_S;
    },
    nieuweRit: () => void (begint = null),
  };
}

/** Af en toe loopt de conducteur tijdens de rit langs de kaartjes, ook die van jou. Hij houdt je nooit vast. */
export function maakControle(wereld: Controlewereld) {
  const { rit, speler, ingecheckt, piep, omroept, praat, bijBericht, bijGevraagd, toeval, nu = Date.now } = wereld;
  const rooster = maakRooster(wereld);
  const jij = maakSpelerbeurt({ praat, bijBericht, toeval, nu, zit: speler.zit });
  const ander = maakAnderpraat(praat, toeval);
  let duurt = 0;

  function begin(dienst: NonNullable<Treinwereld['conducteur']>, conducteur: Passagier) {
    duurt = 0;
    dienst.begin({
      speler: () => (praat.metAnder(conducteur) ? null : { ...speler.stand(), zit: speler.zit() }),
      toont: jij.toont,
      wacht: omroept,
      isGoed: (wie) => (wie ? isIngecheckt(wie) : ingecheckt()),
      bijVraag: (wie) => void (wie ? jij.klaar() : jij.begin(conducteur)),
      bijPiep(wie, goed, plek) {
        piep(goed, plek);
        if (!wie) {
          jij.piep(goed);
          bijGevraagd?.();
        } else if (!goed) ander.begin(conducteur, wie);
      },
      bijHinder: () => void praat.zeg(conducteur, MAG_IK_LANGS, true),
      blijft: () => (jij.gaatOverJou() ? jij.blijft() : ander.bezig()),
      bijLater: () => void praat.zeg(conducteur, LATER, true),
      bijKlaar: jij.klaar,
    });
  }

  /** Op tijd weer bij de deur, ook als er nog iemand praat. */
  function rondAf(dienst: NonNullable<Treinwereld['conducteur']>, conducteur: Passagier) {
    if (praat.met(conducteur)) praat.breekAf(BIJNA_ER);
    ander.stop();
    jij.klaar();
    dienst.stop();
  }

  return {
    ververs(sec: number) {
      const nuRit = rit();
      const [dienst, conducteur] = [nuRit?.trein.conducteur, nuRit?.trein.conducteur?.passagier()];
      if (!nuRit || !dienst || !conducteur) return rooster.nieuweRit();
      const { trein, nogSec } = nuRit;
      if (!dienst.bezig()) {
        if (praat.met(conducteur) && nogSec < OP_TIJD_S) praat.breekAf(BIJNA_ER);
        if (rooster.isTijd(sec, nogSec - 2 * dienst.looptijd(speler.stand()), trein.zoektStoel())) begin(dienst, conducteur);
        return;
      }
      duurt += sec;
      ander.ververs(sec);
      jij.ververs(sec);
      // Praat je nog met hem, dan maakt hij dat af als er tijd voor is.
      const klaar = duurt > HOOGSTENS_S && !praat.met(conducteur);
      if (klaar || nogSec < OP_TIJD_S + dienst.looptijd()) rondAf(dienst, conducteur);
    },
    /** Staat hij voor je, dan gaat alleen dat over jou; anders null. */
    dingen: jij.dingen,
    /** Is er een controle bezig? Dan gaat een gesprek met de conducteur daarover. */
    bezig: () => rit()?.trein.conducteur?.bezig() ?? false,
    /** Wat jij doet zolang je je pas laat zien. */
    houding: (): Partial<Personagehouding> | null => (jij.toont() ? rit()?.trein.conducteur?.houdingSpeler() ?? null : null),
  };
}

export type Controle = ReturnType<typeof maakControle>;
