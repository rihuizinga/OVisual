import type { Plaats } from '../typen';

export const AFVALSOORTEN = {
  beker: { naam: 'koffiebeker', bak: 'rest' },
  blikje: { naam: 'blikje', bak: 'plastic' },
  flesje: { naam: 'flesje', bak: 'plastic' },
  krant: { naam: 'krant', bak: 'papier' },
  bonnetje: { naam: 'bonnetje', bak: 'papier' },
  zakje: { naam: 'broodzakje', bak: 'papier' },
  wikkel: { naam: 'snoepwikkel', bak: 'plastic' },
} as const;

export type Afvalsoort = keyof typeof AFVALSOORTEN;
export type Baksoort = 'rest' | 'plastic' | 'papier';

export interface Stukje {
  id: number;
  soort: Afvalsoort;
  /** Ligt ergens, of zit bij iemand in de hand. */
  plek: Plaats | { bij: string };
}

export interface Bak {
  id: string;
  /** Zonder soort mag alles erin, zoals in de trein. */
  soort?: Baksoort;
  plek: Plaats;
  /** Zoveel stukjes passen erin. */
  ruimte: number;
}

export type Weggooien = 'goed' | 'verkeerde bak' | 'vol' | 'niets in de hand';

const PAK_M = 1.4;
const MEEST = 60;

const ligt = (stukje: Stukje): stukje is Stukje & { plek: Plaats } => !('bij' in stukje.plek);
/** Hoogte telt mee: afval op het perron pak je niet op vanaf de verdieping erboven. */
const afstand = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, (a.y - b.y) * 2, a.z - b.z);

/** Al het zwerfafval en alle bakken; spelers, reizigers en schoonmakers gebruiken dezelfde. */
export function maakAfval() {
  const stukjes = new Map<number, Stukje>();
  const bakken = new Map<string, Bak & { inhoud: number }>();
  let volgend = 1;

  const inHand = (wie: string) => [...stukjes.values()].find(({ plek }) => 'bij' in plek && plek.bij === wie) ?? null;
  const liggend = () => [...stukjes.values()].filter(ligt);

  return {
    /** Er valt iets op de grond; bij heel veel afval verdwijnt het oudste. */
    laatVallen(soort: Afvalsoort, plek: Plaats): number {
      const oudste = liggend()[0];
      if (stukjes.size >= MEEST && oudste) stukjes.delete(oudste.id);
      stukjes.set(volgend, { id: volgend, soort, plek });
      return volgend++;
    },
    liggend,
    inHand,
    dichtbij(plek: Plaats, bereik = PAK_M) {
      const ver = (stukje: { plek: Plaats }) => afstand(stukje.plek, plek);
      return liggend().filter((stukje) => ver(stukje) <= bereik).sort((a, b) => ver(a) - ver(b))[0] ?? null;
    },
    /** Je houdt één ding tegelijk vast. */
    pak(id: number, wie: string): boolean {
      const stukje = stukjes.get(id);
      if (!stukje || !ligt(stukje) || inHand(wie)) return false;
      stukjes.set(id, { ...stukje, plek: { bij: wie } });
      return true;
    },
    zetBak(bak: Bak) {
      bakken.set(bak.id, { ...bak, inhoud: bakken.get(bak.id)?.inhoud ?? 0 });
      return () => void bakken.delete(bak.id);
    },
    /** Hoe vol, van 0 tot 1. */
    vulling: (id: string) => {
      const bak = bakken.get(id);
      return bak ? bak.inhoud / bak.ruimte : 0;
    },
    gooiWeg(wie: string, bakId: string): Weggooien {
      const [stukje, bak] = [inHand(wie), bakken.get(bakId)];
      if (!stukje || !bak) return 'niets in de hand';
      if (bak.inhoud >= bak.ruimte) return 'vol';
      stukjes.delete(stukje.id);
      bak.inhoud++;
      return !bak.soort || bak.soort === AFVALSOORTEN[stukje.soort].bak ? 'goed' : 'verkeerde bak';
    },
    /** Naar de dichtstbijzijnde bak met plek, liefst de goede soort. */
    besteBak(soort: Afvalsoort, plek: Plaats): Bak | null {
      const past = [...bakken.values()].filter(({ inhoud, ruimte }) => inhoud < ruimte);
      const score = (bak: Bak) => afstand(bak.plek, plek) + (bak.soort && bak.soort !== AFVALSOORTEN[soort].bak ? 25 : 0);
      return past.sort((a, b) => score(a) - score(b))[0] ?? null;
    },
    volste() {
      const gebruikt = [...bakken.values()].filter(({ inhoud }) => inhoud > 0);
      return gebruikt.sort((a, b) => b.inhoud / b.ruimte - a.inhoud / a.ruimte)[0] ?? null;
    },
    leeg(bakId: string) {
      const bak = bakken.get(bakId);
      if (bak) bak.inhoud = 0;
    },
  };
}

export type Afval = ReturnType<typeof maakAfval>;
