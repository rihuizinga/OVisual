import { klem, kortsteDraai } from '../../../../rekenen/getal';
import { maakGemengdToeval } from '../../../../rekenen/toeval';
import type { Gebaar, Plaats, Stand } from '../../../wereld/typen';
import type { Personagehouding } from '../hand/drager';
import { maakBlik } from '../wijzen/wegwijzer';

/** Midden achter de tafel, met het gezicht naar het plein; `y` is de vloer. */
export interface Kraamplek extends Stand {
  /** Zo ver kan iemand naar links en rechts lopen, in meters. */
  opzij?: number;
  /** Hoogte van wat op tafel ligt, waar een hand erbij kan. */
  waren?: number;
}

/** Wat er bij de kraam gebeurt. */
export interface Klant {
  /** Wie er voor de kraam staat; leeg als er niemand is. */
  bezoek?: Plaats | null;
  /** Is de verkoper zelf aan het woord? */
  praat?: boolean;
  /** Hier wijst de verkoper naar, zoals iets op tafel. */
  wijst?: Plaats | null;
  /** Geef iets aan de klant: pakt het van tafel en reikt het aan. Zet het weer uit als het is aangenomen. */
  geeft?: boolean;
}

interface Bezigheid {
  gebaar: Gebaar;
  duurt: number;
  armen?: 'over elkaar';
  blij?: boolean;
  /** Waar de hand heen gaat: opzij en naar voren, vanuit het lijf. */
  hand?: readonly [number, number];
  /** Hierheen lopen, in meters opzij van het midden. */
  naar?: number;
}

const [LOOPT, DRAAIT, OPZIJ_MAX] = [0.7, 4.5, 1.2];
/** Iets pakken, het verderop neerleggen, en aanreiken over de tafel. */
const [PAKT_S, LEGT_S] = [0.95, 1.05];
const [REIKT_VER, REIKT_HOOG] = [0.66, 0.12];
/** Staat een klant niet verder opzij dan dit, dan blijft de verkoper staan. */
const DICHTBIJ_M = 0.45;

/** Wat iemand uit zichzelf gaat doen als er geen klant is. */
function verzin(toeval: () => number, opzij: number): Bezigheid[] {
  const tussen = (van: number, tot: number) => van + (tot - van) * toeval();
  const kans = toeval();
  if (kans < 0.4) {
    return Array.from({ length: 1 + Math.floor(toeval() * 3) }, (): Bezigheid[] => [
      { gebaar: 'pakken', duurt: PAKT_S, hand: [tussen(0, 0.3), tussen(0.42, 0.56)] },
      { gebaar: 'weggooien', duurt: LEGT_S, hand: [tussen(-0.05, 0.32), tussen(0.42, 0.56)] },
    ]).flat();
  }
  if (kans < 0.55) return [{ gebaar: 'praten', duurt: tussen(1.6, 2.6), blij: true }];
  if (kans < 0.7) return [{ gebaar: 'staan', duurt: 0, naar: tussen(-1, 1) * opzij }];
  if (kans < 0.85) return [{ gebaar: 'wachten', duurt: tussen(4, 8), armen: 'over elkaar' }];
  return [{ gebaar: 'kijken', duurt: tussen(3, 5) }];
}

/** Een lijf dat langs de tafel loopt en erop reikt. `langs` is hoe ver het opzij van het midden staat. */
function maakLijf(plek: Kraamplek, waren: number, langs: number) {
  const [c, s] = [Math.cos(plek.hoek), Math.sin(plek.hoek)];
  const reik: Plaats = { x: 0, y: 0, z: 0 };
  const houding: Personagehouding = { x: plek.x, y: plek.y, z: plek.z, hoek: plek.hoek, snelheid: 0, gebaar: 'staan', blik: 0 };
  const lijf = {
    houding,
    langs,
    /** Hoe ver iets opzij van het midden staat. */
    opzijVan: (iets: Plaats) => c * (iets.x - plek.x) + s * (iets.z - plek.z),
    /** Draait en loopt langs de tafel; klaar als die er is en weer naar voren kijkt. */
    loop(sec: number, doel: number): boolean {
      const over = doel - lijf.langs;
      const weg = Math.abs(over) > 0.02;
      const draai = kortsteDraai(plek.hoek + (weg ? Math.sign(over) * (Math.PI / 2) : 0) - houding.hoek);
      houding.hoek += klem(draai, -DRAAIT * sec, DRAAIT * sec);
      const hard = weg && Math.abs(draai) < 0.3 ? Math.min(LOOPT, Math.abs(over) * 3 + 0.1) : 0;
      houding.snelheid = weg ? houding.snelheid + klem(hard - houding.snelheid, -3 * sec, 3 * sec) : 0;
      lijf.langs += Math.sign(over) * Math.min(Math.abs(over), houding.snelheid * sec);
      houding.gebaar = houding.snelheid > 0.05 ? 'lopen' : 'staan';
      return !weg && Math.abs(draai) < 0.02;
    },
    /** Loopt zo nodig naar wie er voor de kraam staat; klaar als die daar rustig voor de neus staat. */
    ganaar(sec: number, doel: number): boolean {
      const ver = Math.abs(doel - lijf.langs);
      const onderweg = houding.snelheid > 0 || Math.abs(kortsteDraai(plek.hoek - houding.hoek)) > 0.02;
      return (ver < DICHTBIJ_M && !onderweg) || lijf.loop(sec, ver > 0.02 ? doel : lijf.langs);
    },
    reikNaar([naast, voor]: readonly [number, number], hoog = 0) {
      reik.x = houding.x + c * naast + s * voor;
      reik.y = plek.y + waren + hoog;
      reik.z = houding.z + s * naast - c * voor;
      houding.reik = reik;
    },
    zet() {
      houding.x = plek.x + c * lijf.langs;
      houding.z = plek.z + s * lijf.langs;
    },
  };
  return lijf;
}

/** Iemand achter een marktkraam: schikt de waren, roept, wacht en loopt langs de tafel. Komt er een klant, dan gaat die erheen. */
export function maakKraamwerk(plek: Kraamplek, zaad: number) {
  const { opzij = 1.3, waren = 1.08 } = plek;
  const toeval = maakGemengdToeval(zaad);
  const lijf = maakLijf(plek, waren, (toeval() * 1.2 - 0.6) * opzij);
  const { houding } = lijf;
  const blik = maakBlik(houding);
  let plan: Bezigheid[] = [];
  let nu: Bezigheid | null = null;
  let [bezig, sinds, gaf] = [0, 0, 0];

  function alleen(sec: number) {
    if (!nu) {
      if (!plan.length) plan = verzin(toeval, opzij);
      [nu, bezig] = [plan.shift()!, 0];
    }
    bezig += sec;
    if (nu.naar !== undefined) {
      if (lijf.loop(sec, nu.naar)) nu = null;
      return;
    }
    // Wie net van een klant komt, draait eerst terug.
    if (!lijf.loop(sec, lijf.langs)) return;
    houding.gebaar = nu.gebaar;
    houding.armen = nu.armen;
    if (nu.hand) lijf.reikNaar(nu.hand);
    if (nu.blij) houding.gezicht = 'blij';
    if (bezig >= nu.duurt) nu = null;
  }

  function help(sec: number, bezoek: Plaats, praat: boolean, geeft: boolean) {
    nu = null;
    plan.length = 0;
    const naast = lijf.opzijVan(bezoek);
    if (!lijf.ganaar(sec, klem(naast, -opzij, opzij))) return;
    gaf = geeft ? gaf + sec : 0;
    if (!geeft) houding.gebaar = praat ? 'praten' : 'luisteren';
    else if (gaf < PAKT_S) {
      houding.gebaar = 'pakken';
      lijf.reikNaar([0.18, 0.5]);
    } else {
      houding.gebaar = 'weggooien';
      lijf.reikNaar([klem(naast - lijf.langs, -0.2, 0.3), REIKT_VER], REIKT_HOOG);
    }
  }

  return {
    /** Roep dit elk beeld aan en geef wat eruit komt aan `zet`. */
    volg(sec: number, { bezoek = null, praat = false, wijst = null, geeft = false }: Klant = {}): Personagehouding {
      sinds = bezoek ? sinds + sec : 0;
      houding.reik = houding.armen = undefined;
      houding.gezicht = bezoek && sinds < 3 ? 'blij' : 'neutraal';
      if (bezoek) help(sec, bezoek, praat, geeft);
      else alleen(sec);
      lijf.zet();
      const wijs = houding.snelheid === 0 ? wijst : null;
      blik.volg(sec, bezoek, wijs);
      houding.blik = klem(blik.hoek, -OPZIJ_MAX, OPZIJ_MAX);
      houding.wijst = wijs ?? undefined;
      return houding;
    },
  };
}
