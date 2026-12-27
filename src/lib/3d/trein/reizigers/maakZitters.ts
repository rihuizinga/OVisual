import * as THREE from 'three';
import { maakToeval, type Toeval } from '@/lib/rekenen/toeval';
import type { Plaats } from '../../wereld/typen';
import type { Spoorbocht, TreinPlek } from '../vorm/spoorbocht';
import { maakBinnenkaart, maakStoelbeheer, type Binnenkaart, type Binnenruimte } from './binnenkaart';
import { maakFiguren, maakVasten, ZICHT_M, type Inzittende } from './figuren';
import { garderobe, type Garderobe } from './garderobe';
import { kiesZitters } from './kiesZitters';
import { maakMeereizigers, type Instapper, type Meereizigers } from './meereizigers';
import type { Passagier } from './passagier';

export interface Zittersopzet {
  /** Van 0 (nacht) tot 1 (spits); een schatting. */
  drukte: number;
  /** Dezelfde trein heeft altijd dezelfde mensen. */
  zaad: number;
  /** Dragen ze een jas? */
  koud?: boolean;
}

/** Vanaf deze drukte staan er ook mensen, en zo groot is dan hooguit de kans per plek bij een paal; een schatting. */
const [SPITS, STAAT_KANS] = [0.6, 0.35];
/** Staande mensen krijgen nummers na alle stoelen. */
const NA_DE_STOELEN = 900;

function zetStaanders(
  { zetNeer }: Meereizigers, { staplekken }: Binnenkaart, { drukte, zaad }: Zittersopzet, { kleren }: Garderobe, toeval: Toeval,
) {
  const kans = ((drukte - SPITS) / (1 - SPITS)) * STAAT_KANS;
  staplekken.forEach((plek, i) => {
    if (toeval() < kans) zetNeer((zaad % 1_000) * 1_000 + NA_DE_STOELEN + i, kleren[Math.floor(toeval() * kleren.length)]!, plek);
  });
}

/** Iedereen in de trein: op een vaste stoel, staand, en wie onderweg instapt. Alleen wie dichtbij is wordt getekend. */
export function maakZitters(bocht: Spoorbocht, ruimte: Binnenruimte, opzet: Zittersopzet) {
  const { drukte, zaad, koud = false } = opzet;
  const zitters = kiesZitters(ruimte.stoelen, drukte, maakToeval(zaad));
  const bezet = maakStoelbeheer(zitters.map(({ stoel }) => stoel));
  const kast = garderobe(koud);
  const groep = new THREE.Group();
  let vasten: readonly Inzittende[] = [];
  let figuren: ReturnType<typeof maakFiguren> | null = null;
  let lopers: Meereizigers | null = null;
  let tijd = 0;
  const mensen = () => (lopers ? [...vasten, ...lopers.mensen] : vasten);

  /** Pas als er iemand loopt of staat, hoeven we te weten waar dat kan. */
  function maakLopers(): Meereizigers {
    if (lopers) return lopers;
    const kaart = maakBinnenkaart(ruimte, bezet);
    lopers = maakMeereizigers(bocht, kaart);
    if (drukte > SPITS) zetStaanders(lopers, kaart, opzet, kast, maakToeval(zaad + 1));
    return lopers;
  }

  /** Waar iemand in beeld komt; null zolang de kleren nog gemaakt worden. */
  function klaar() {
    if (!figuren) {
      if (!kast.isKlaar()) return null;
      vasten = maakVasten(bocht, ruimte.stoelen, zitters, kast.kleren, zaad);
      figuren = maakFiguren(bocht, mensen, kast.kleren);
      return null;
    }
    if (!figuren.groep.parent) {
      if (!figuren.pas()) return null;
      groep.add(figuren.groep);
    }
    return figuren;
  }

  return {
    groep,
    bezet,
    /** Iedereen die je hier ziet zitten of staan. */
    passagiers: (): Passagier[] => (figuren?.groep.parent && groep.visible ? figuren.passagiers() : []),
    /**
     * Neemt iemand over die op het station is ingestapt; vanaf dit beeld tekent de trein die. `anderen` zijn de stoelen van wie nog volgt.
     * Null als dat nu niet kan, of als iemand te ver weg is om hier te tekenen; met `altijd` telt die afstand niet.
     */
    neemMee(wie: Instapper, ik: Plaats, anderen: readonly TreinPlek[], altijd = false): Passagier | null {
      if (!figuren?.groep.parent) return null;
      const speler = bocht.naarTrein(ik);
      if (!altijd && Math.abs(speler.langs - wie.plek.langs) > ZICHT_M) return null;
      const mens = maakLopers().neemMee(wie, speler, anderen);
      figuren.zetNu(mens, ik);
      return mens.passagier;
    },
    /** Elk beeld. `ik` is waar de speler is, in de wereld. */
    ververs(sec: number, ik: Plaats) {
      const beeld = klaar();
      if (!beeld) return;
      const hier = bocht.naarTrein(ik);
      groep.visible = hier.langs > -ZICHT_M && hier.langs < bocht.lengte + ZICHT_M && Math.abs(hier.opzij) < ZICHT_M;
      if (!groep.visible) return;
      if (drukte > SPITS) maakLopers();
      tijd += sec;
      lopers?.ververs(sec, hier);
      beeld.ververs(sec, tijd, ik);
    },
    opruimen: () => figuren?.opruimen(),
  };
}

export type Zitters = ReturnType<typeof maakZitters>;
