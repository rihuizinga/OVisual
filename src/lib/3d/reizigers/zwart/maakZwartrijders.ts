import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander } from '../../navigatie';
import type { Plaats, Vloer } from '../../wereld/typen';
import { begin as beginStap, type Loopwereld } from '../gang/lopen';
import type { Zicht } from '../plek/zicht';
import type { Reiziger } from '../typen';
import { gaVerder } from './gang';
import { begin, kiesZwartrijder } from './kiezen';
import { maakOmkijken } from './omkijken';
import type { Zwartrit, Zwartsoort } from './typen';

/** Eens in de vier tot acht minuten, en alleen als jij het kunt zien. */
const OM_DE_SEC = [240, 480] as const;
const DICHTBIJ_M = 25;
/** Lukt de ene manier zo lang niet, dan de andere. */
const ANDERS_SEC = 40;
/** Soms krijgt iemand spijt en checkt alsnog in. */
const [SPIJT, SPIJT_NA_M, STEVIG] = [0.25, 1.7, 1.25];

/** Er ging iemand zonder kaart door een poortje. */
export interface Poortalarm {
  soort: 'poortalarm';
  plek: Plaats;
}

/** Om het na te kijken: hoe vaak, op welke manier en hoe vaak iemand spijt krijgt. */
export interface Zwartproef {
  omDe?: readonly [minst: number, meest: number];
  soort?: Zwartsoort;
  spijt?: number;
}

interface Opzet {
  wereld: Loopwereld;
  zicht: Zicht;
  speler: Omstander;
  /** Laat het poortje rood worden. */
  zetAlarm: (poort: Vloer) => void;
  bijAlarm?: (alarm: Poortalarm) => void;
  proef?: Zwartproef;
}

/** Wanneer de volgende komt, en hoe die het doet. */
const loot = ({ omDe: [minst, meest] = OM_DE_SEC, soort }: Zwartproef, toeval: Toeval): [wacht: number, soort: Zwartsoort] =>
  [minst + toeval() * (meest - minst), soort ?? (toeval() < 0.5 ? 'springt' : 'glipt mee')];

/** Heel af en toe gaat er iemand zonder kaart door een poortje. Nooit twee tegelijk. */
export function maakZwartrijders({ wereld, zicht, speler, zetAlarm, bijAlarm, proef = {} }: Opzet) {
  const { soort: altijd, spijt = SPIJT } = proef;
  const { navigatie, toeval, wegwijzer } = wereld;
  const omkijken = maakOmkijken();
  let [nog, soort] = loot(proef, toeval);
  let wie: Reiziger | null = null;
  let anderen: readonly Omstander[] = [];

  const ziet = ({ loper: { poort, plek } }: Reiziger) => {
    if (!poort || Math.abs(plek.y - speler.plek.y) > 1.5) return false;
    const { x, z } = poort.poort.maat;
    return Math.hypot(x - speler.plek.x, z - speler.plek.z) < DICHTBIJ_M && zicht({ x, y: plek.y, z });
  };

  function meld({ poort: { poort: { vloer, maat } } }: Zwartrit, y: number) {
    const plek = { x: maat.x, y, z: maat.z };
    zetAlarm(vloer);
    omkijken.begin(plek);
    bijAlarm?.({ soort: 'poortalarm', plek });
  }

  /** Loopt weer gewoon door; soms eerst terug, om alsnog in te checken. */
  function rondAf(r: Reiziger, { gemeld, poort: { poort: { maat }, beurt: { kant } } }: Zwartrit) {
    r.houding.sprong = undefined;
    r.zwart = wie = null;
    if (!gemeld) return;
    [nog, soort] = loot(proef, toeval);
    r.tempo *= STEVIG;
    // Een nieuwe lijst: dan weet het poortje dat deze beurt voorbij is.
    r.loper.route = [...r.loper.route];
    if (toeval() > spijt) return;
    const verder = -kant * (maat.diep + SPIJT_NA_M);
    const doel = { x: maat.x + maat.rx * verder, y: r.loper.plek.y, z: maat.z + maat.rz * verder, hoek: r.loper.hoek };
    beginStap(r, { naam: 'checkt toch maar in', gebied: wegwijzer.gebiedVan(doel) ?? '', doel, duur: 0.5, gebaren: ['kijken'] }, wereld);
  }

  return {
    /** Elk beeld, voordat iedereen loopt. */
    ververs(sec: number, er: readonly Reiziger[]) {
      anderen = [...er.map(({ loper }) => loper), speler];
      if (wie && !wie.aanwezig) wie = null;
      if (wie) return;
      nog -= sec;
      if (nog > 0) return;
      const kansen = er.filter(ziet);
      if (kansen.length === 0) return void (nog = 0);
      if (nog < -ANDERS_SEC && !altijd) [nog, soort] = [0, soort === 'springt' ? 'glipt mee' : 'springt'];
      wie = kiesZwartrijder(kansen, soort, toeval) ?? null;
      if (wie) wie.zwart = begin(wie, soort);
    },
    /** Geeft waar als iemand nu buiten de gewone regels om loopt. */
    stuur(r: Reiziger, sec: number): boolean {
      const rit = r.zwart;
      if (!rit) return false;
      const isBezig = r.loper.poort === rit.poort && rit.poort.route === r.loper.route;
      const stand = isBezig ? gaVerder(r, rit, sec, { navigatie, anderen, speler }) : 'klaar';
      if (stand === 'poortje over' && !rit.gemeld) {
        rit.gemeld = true;
        meld(rit, r.loper.plek.y);
      }
      if (stand === 'klaar') rondAf(r, rit);
      return stand === 'bezig' || stand === 'poortje over';
    },
    schrik: omkijken.begin,
    kijkOm: omkijken.ververs,
  };
}

export type Zwartrijders = ReturnType<typeof maakZwartrijders>;
