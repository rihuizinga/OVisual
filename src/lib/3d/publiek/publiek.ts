import type { Toeval } from '@/lib/rekenen/toeval';
import type { Plaats, Stand } from '../wereld/typen';
import { maakAfhaker } from './afhaken';
import { maakKlapper, type Klapper } from './klappen';
import type { Optreden, Slot, Toehoorder, Zaal } from './typen';

/** Staan er zoveel, dan komt er niemand meer bij. Tot dan komt elke paar tellen de volgende. */
const [GENOEG, ERBIJ_S] = [5, [1, 4]] as const;
/** Langer dan dit luistert niemand: iedereen moet ook weer verder. */
const LANGST_S = 100;
/** Zo lang wacht iemand als de muziek even stilvalt, en zo lang blijft die staan na het klappen. */
const [STILTE_S, NAPRATEN_S] = [5, [0.6, 2.4]] as const;
/** Wie er bijna is als het stuk uit is, blijft staan waar die is en klapt ook. */
const DICHTBIJ_M = 10;
/** Zo lang mag die nog doorlopen naar zijn plek voordat die klapt. */
const NOG_LOPEN_S = 4;
const ZEGT_IETS = 0.6;
export const COMPLIMENTEN = [
  'Mooi gespeeld!', 'Wat klonk dat fijn.', 'Bravo!', 'Daar word ik vrolijk van.', 'Prachtig, dank je wel.',
] as const;

/** Laat een klap horen op de plek van iemands handen. `hand` geeft ieder een eigen klank. */
export type Klapklank = (hand: number, hard: number, plek: Plaats) => void;

interface Opzet {
  optreden: Optreden;
  zaal: Zaal;
  /** Plekken om te staan, de beste eerst. */
  plekken: readonly Stand[];
  klank: Klapklank;
  toeval: Toeval;
  /** Er wordt geklapt, door zoveel mensen; ook voor wie het niet hoort. */
  bijApplaus?: (aantal: number) => void;
}

interface Lid {
  wie: Toehoorder;
  luistert: number;
  klapper: Klapper | null;
  geklapt: number;
  /** Seconden dat die nog mag doorlopen voor het klappen. */
  looptNog: number;
  /** Seconden tot die weer verdergaat; null zolang die blijft. */
  gaat: number | null;
  /** Heeft er genoeg van en loopt zo weg. */
  boos: boolean;
}

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
const kiesUit = <T>(lijst: readonly T[], toeval: Toeval): T => lijst[Math.floor(toeval() * lijst.length)]!;
const NIEUW: Omit<Lid, 'wie'> = { luistert: 0, klapper: null, geklapt: 0, looptNog: 0, gaat: null, boos: false };

const HANDEN_M = 1.15;
const bijHanden = ({ x, y, z }: Plaats): Plaats => ({ x, y: y + HANDEN_M, z });
/** De een klapt altijd harder dan de ander. */
const hardVan = (wie: number, hoe: Slot['hoe']) => (hoe === 'vol' ? 0.6 + (wie % 5) * 0.1 : 0.35);

/** Mensen die blijven staan bij muziek, na afloop klappen en dan weer verdergaan. Zonder mensen is er ook geen applaus. */
export function maakPubliek({ optreden, zaal, plekken, klank, toeval, bijApplaus }: Opzet) {
  const leden = new Set<Lid>();
  let [erbij, stil, gezien]: [number, number, number] = [0, 0, optreden.slot()?.nr ?? 0];
  let hoe: Slot['hoe'] = 'vol';
  const haakAf = maakAfhaker(zaal, toeval);
  const tussen = ([van, tot]: readonly [number, number]) => van + toeval() * (tot - van);
  const isEr = ({ wie }: Lid) => wie.stand() === 'luistert' || (wie.stand() === 'komt' && ver(wie.plek(), optreden.plek) < DICHTBIJ_M);

  function laatGaan(lid: Lid) {
    leden.delete(lid);
    if (lid.wie.stand() !== 'weg') lid.wie.laatGaan();
  }

  function nodigUit(sec: number) {
    erbij -= sec;
    if (erbij > 0 || leden.size >= GENOEG) return;
    erbij = tussen(ERBIJ_S);
    for (const wie of zaal.roep(optreden.plek, plekken)) leden.add({ ...NIEUW, wie });
  }

  /** Het stuk is uit: wie er is klapt, wie nog onderweg was draait weer om. */
  function sluit(slot: Slot) {
    [gezien, hoe] = [slot.nr, slot.hoe];
    const er = [...leden].filter(isEr);
    for (const lid of leden) if (!er.includes(lid)) laatGaan(lid);
    // Voor een voorzichtig klapje komt niet iedereen in beweging.
    const klappers = er.filter(({ wie }) => wie.kanKlappen).slice(0, slot.hoe === 'vol' ? Infinity : 2);
    for (const lid of er) Object.assign(lid, { klapper: null, geklapt: 0, looptNog: NOG_LOPEN_S, gaat: null, boos: false });
    for (const lid of klappers) lid.klapper = maakKlapper(slot.hoe, toeval);
    if (klappers.length > 0) bijApplaus?.(klappers.length);
    const zegt = er.length > 0 && slot.hoe === 'vol' && toeval() < ZEGT_IETS;
    if (zegt) zaal.zeg(kiesUit(er, toeval).wie, kiesUit(COMPLIMENTEN, toeval));
  }

  function klap(lid: Lid, sec: number) {
    if (lid.geklapt === 0 && lid.looptNog > 0 && lid.wie.stand() === 'komt') return void (lid.looptNog -= sec);
    const stand = lid.klapper!.ververs(sec);
    // Hapert het beeld, dan vallen er klappen samen; je hoort er dan één.
    if (stand.geklapt > lid.geklapt) klank(lid.wie.wie, hardVan(lid.wie.wie, hoe), bijHanden(lid.wie.plek()));
    lid.geklapt = stand.geklapt;
    lid.wie.toon('blij', stand.open);
    if (stand.klaar) [lid.klapper, lid.gaat] = [null, tussen(NAPRATEN_S)];
  }

  function volg(lid: Lid, sec: number, speelt: boolean) {
    if (lid.wie.stand() === 'weg') return void leden.delete(lid);
    lid.luistert += sec;
    if (lid.klapper) return klap(lid, sec);
    lid.wie.toon(lid.boos ? 'boos' : speelt ? 'neutraal' : 'blij', null);
    // Komt er meteen nog een stuk, dan blijft iemand staan; anders gaat ieder op zijn eigen moment.
    if (lid.luistert > LANGST_S || (!speelt && stil > STILTE_S)) return laatGaan(lid);
    if (lid.gaat === null) return;
    lid.gaat = speelt && !lid.boos ? null : lid.gaat - sec;
    if (lid.gaat !== null && lid.gaat <= 0) laatGaan(lid);
  }

  return {
    ververs(sec: number) {
      const [speelt, slot] = [optreden.speelt(), optreden.slot()];
      stil = speelt ? 0 : stil + sec;
      if (slot && slot.nr !== gezien) sluit(slot);
      if (speelt && optreden.slecht?.()) haakAf(sec, [...leden].filter(isEr));
      else if (speelt) nodigUit(sec);
      for (const lid of leden) volg(lid, sec, speelt);
    },
    /** Hoeveel mensen er nu luisteren of klappen, en hoeveel er klappen. */
    aantal: () => ({ luistert: leden.size, klapt: [...leden].filter(({ klapper }) => klapper).length }),
    /** Iedereen gaat verder, bijvoorbeeld als jij wegrijdt. */
    stop: () => leden.forEach(laatGaan),
  };
}

export type Publiek = ReturnType<typeof maakPubliek>;
