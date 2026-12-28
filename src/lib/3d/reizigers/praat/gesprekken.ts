import {
  antwoord, begin, bewaarGeheugen, kiesGesprek, kiesNaastElkaar, laadGeheugen, leestijd, leegGeheugen, onthoud, stop,
  type Aanbod, type Aard, type Gesprek, type Omgeving, type Stand,
} from '@/lib/gesprek';
import type { Toeval } from '@/lib/rekenen/toeval';
import type { Plaats } from '../../wereld/typen';
import { groepVan } from '../gang/gezelschap';
import { laatGaan } from '../gang/aandacht';
import type { Reiziger } from '../typen';
import { naamVan, persoonVan } from './wie';
import type { Wolkjes } from './wolkje';

/** Een lopend gesprek zoals het scherm het toont. */
export interface Praatstand {
  naam: string;
  /** Wat jij net zei, en wat de ander daarop zegt. */
  jij: string | null;
  bellen: readonly string[];
  /** Je antwoorden; leeg als het gesprek klaar is. */
  keuzes: readonly string[];
}

export interface Gespreksopzet {
  wolkjes: Wolkjes;
  omgeving: (r: Reiziger) => Omgeving;
  toeval: Toeval;
  meld: (stand: Praatstand | null) => void;
}

/** Loop je verder weg, dan is het gesprek voorbij. */
const WEG_M = 3;
const HALLO = 'Hallo!';

function toonStand({ gezegd, bellen, keuzes }: Stand, r: Reiziger): Praatstand {
  return { naam: naamVan(r), jij: gezegd.at(-1) ?? null, bellen, keuzes: keuzes.map(({ tekst }) => tekst) };
}

/** Wat je van iedereen onthoudt, ook als je de app sluit. */
function maakHerinnering() {
  let geheugen = laadGeheugen();
  return {
    ververs: () => void (geheugen = laadGeheugen()),
    alles: () => geheugen,
    bewaar(stand: Stand) {
      geheugen = onthoud(geheugen, stand);
      bewaarGeheugen(geheugen);
    },
  };
}

export interface Lopend {
  r: Reiziger;
  /** Null als de ander alleen nog iets zegt en dan weggaat. */
  stand: Stand | null;
  /** Seconden dat de ander nog aan het woord is. */
  praat: number;
}

const isTeVer = ({ houding: { x, y, z } }: Reiziger, ik: Plaats) => Math.hypot(ik.x - x, ik.z - z) > WEG_M || Math.abs(ik.y - y) > 1.5;

/** Houdt bij met wie je praat, en laat die persoon zo kijken en doen. */
function maakBeurt({ wolkjes, meld }: Pick<Gespreksopzet, 'wolkjes' | 'meld'>, bewaar: (stand: Stand) => void) {
  let nu: Lopend | null = null;
  function laatLos() {
    if (nu) laatGaan(groepVan(nu.r));
    nu = null;
  }
  /** De gids zegt het laatste boven zijn hoofd en gaat meteen op weg: gedag zeggen hoeft niet. */
  function rondTaakAf(r: Reiziger, { knoop, bellen }: Stand) {
    wolkjes.zeg(r, bellen.join(' '), true);
    r.taak!.bijEinde(knoop);
    laatLos();
    meld(null);
  }
  return {
    nu: () => nu,
    zetNu: (lopend: Lopend | null) => void (nu = lopend),
    /** Dezelfde persoon hoort vanaf nu bij de trein. */
    wissel: (r: Reiziger) => void (nu && (nu.r = r)),
    /** Geeft het lopende gesprek uit handen, voor het volgende station. */
    geefDoor(): Lopend | null {
      const lopend = nu;
      nu = null;
      return lopend;
    },
    laatLos,
    begin(r: Reiziger, ik: Plaats) {
      laatLos();
      wolkjes.stil();
      r.aandacht = { voor: ik, gebaar: 'praten', gezicht: 'neutraal' };
      nu = { r, stand: null, praat: 0 };
    },
    /** `eerst` is hoe je begon toen je naast elkaar zat. */
    zet(stand: Stand, eerst?: readonly [jij: string, ander: string]) {
      if (!nu) return;
      Object.assign(nu, { stand, praat: stand.bellen.reduce((som, tekst) => som + leestijd(tekst), 0) });
      Object.assign(nu.r.aandacht!, { gebaar: stand.gebaar, gezicht: stand.gezicht });
      bewaar(stand);
      const beeld = toonStand(stand, nu.r);
      if (eerst) Object.assign(beeld, { jij: eerst[0], bellen: [eerst[1], ...beeld.bellen] });
      if (stand.klaar && nu.r.taak) return rondTaakAf(nu.r, stand);
      wolkjes.klink(nu.r, beeld.bellen.join(' '));
      meld(beeld);
    },
    /** De ander zegt nog iets boven zijn hoofd, en dan gaat ieder zijn eigen weg. */
    rondAf(zin: string) {
      if (!nu) return;
      Object.assign(nu, { stand: null, praat: wolkjes.zeg(nu.r, zin, true) });
      // Wie haast heeft, blijft daar niet voor staan.
      if (nu.r.haast) laatLos();
      else nu.r.aandacht!.gebaar = 'praten';
      meld(null);
    },
  };
}

/** Wie een taak heeft, zoals de gids, vertelt altijd dat ene verhaal, vanaf het begin. */
function eigenVerhaal({ taak }: Reiziger, verhalen: readonly Gesprek[]): Aanbod | null {
  const gesprek = taak && verhalen.find(({ id }) => id === taak.verhaal);
  return gesprek ? { soort: 'gesprek', gesprek, vanaf: 'begin', inleiding: [] } : null;
}

/** Eén gesprek tegelijk: jij kiest antwoorden, de ander kijkt je aan en onthoudt je. */
export function maakGesprekken({ wolkjes, omgeving, toeval, meld }: Gespreksopzet) {
  const { alles, bewaar, ververs: herinner } = maakHerinnering();
  const { nu, zetNu, wissel, geefDoor, laatLos, begin: beginMet, zet, rondAf } = maakBeurt({ wolkjes, meld }, bewaar);

  function stopNu() {
    const stand = nu()?.stand;
    if (!stand) return;
    if (stand.klaar) {
      laatLos();
      return meld(null);
    }
    const einde = stop(stand, toeval);
    bewaar(einde);
    rondAf(einde.bellen[0]!);
  }

  return {
    met: () => nu()?.r ?? null,
    geefDoor,
    wissel,
    neemOver: (lopend: Lopend | null) => void [herinner(), zetNu(lopend)],
    spreekAan(r: Reiziger, ik: Plaats, verhalen: readonly Gesprek[], naastElkaar = false) {
      beginMet(r, ik);
      const [persoon, hier] = [persoonVan(r), omgeving(r)];
      const aanbod = eigenVerhaal(r, verhalen)
        ?? kiesGesprek(verhalen, hier, persoon, alles(), toeval) ?? kiesGesprek(verhalen, hier, persoon, leegGeheugen(), toeval);
      if (aanbod?.soort === 'gesprek') zet(begin(aanbod, hier, persoon), naastElkaar && !r.dienst ? kiesNaastElkaar(toeval) : undefined);
      else rondAf(aanbod?.zegt ?? HALLO);
    },
    antwoord(nummer: number) {
      const stand = nu()?.stand;
      if (stand) zet(antwoord(stand, nummer));
    },
    stop: stopNu,
    /** De ander moet weg: die zegt dat, en loopt meteen door. */
    breekAf(zin: string) {
      rondAf(zin);
      laatLos();
    },
    ververs(sec: number, ik: Plaats) {
      const bezig = nu();
      if (!bezig) return;
      const { r, stand } = bezig;
      if (!r.aanwezig || !r.aandacht) {
        laatLos();
        return meld(null);
      }
      r.aandacht.voor = ik;
      bezig.praat -= sec;
      if (stand && isTeVer(r, ik)) return stopNu();
      if (bezig.praat > 0) return;
      if (!stand) return laatLos();
      r.aandacht.gebaar = 'luisteren';
    },
  };
}

export type Botszinnen = Readonly<Record<Aard, readonly string[]>>;
