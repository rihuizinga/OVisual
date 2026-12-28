import type { Vloer } from '../../wereld/typen';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import type { Punt } from '../../spoor/spoorpad';
import type { Drie } from '../basis/vormen';
import type { Deurwerk } from '../bewegend/deuren';
import { LEZER, PLATTE_LEZER } from '../onderdelen/toegang';
import { maakPandmaat } from '../winkels/pand';
import { KAST_M, POORT_DIEP_M } from './maten';
import { maakPoortstand, type Kant, type Poortstand } from './stand';

const VOET_M = 1.6;
/** Voorkant van een kast, waar het licht met de pijl of het kruis zit. */
const KOP_M = 0.884;
/**
 * Zo ziet een rij eruit: brede kasten met glazen deurtjes en grote schermen, of slanke kasten met stalen beugels en een gele pijl
 * schuin naar de doorgang.
 */
const STIJLEN = {
  glas: { kast: 'poortkast', lezer: 'poortlezer', maat: LEZER, pijl: 'pijl', deur: { onder: 0.22, hoog: 0.92, klap: 'klap' } },
  beugel: {
    kast: 'slankeKast', lezer: 'slankeLezer', maat: PLATTE_LEZER, pijl: 'schuinepijl',
    deur: { onder: 0.44, hoog: 0.64, klap: 'beugel' },
  },
} as const;
const LICHT = { onder: 0.76, hoog: 0.14, half: 0.07 };

/** Eén rij: midden op de lijn van de deurtjes, `graden` kijkt naar buiten. Opzij is gemeten zoals bij een winkelpand. */
export interface Poortrij {
  id: string;
  v: number;
  u: number;
  y: number;
  graden: number;
  /** Van het midden van de ene kast tot het midden van de volgende. */
  doorgangen: readonly (readonly [van: number, tot: number])[];
  /** Vloer waar je op uitkomt. */
  vloer: string;
  /** Zonder opgave de verdieping op straathoogte. */
  laag?: Laag;
  /** Zonder opgave glazen deurtjes. */
  stijl?: keyof typeof STIJLEN;
  /** Welke kanten elke doorgang op werkt, als een bron dat laat zien. */
  kanten?: readonly (readonly Kant[])[];
}

/** Eén kant van een poortje. Alleen waar je erin mag zit een lezer met een scherm. */
export interface Poortkant {
  kant: Kant;
  pijl: 'pijl' | 'schuinepijl';
  licht: readonly [Drie, Drie, Drie, Drie];
  scherm: readonly [Drie, Drie, Drie, Drie];
  /** De lezer, en waar je staat om je kaart ervoor te houden. */
  lezer: Punt;
  sta: Punt;
  graden: number;
}

export interface Poortplan {
  id: string;
  y: number;
  stand: Poortstand;
  kanten: readonly Poortkant[];
}

/**
 * Welke kant elk poortje op werkt. Dat weet de kaart niet, dus dit is onze keuze: rechts houden, en het brede poortje werkt twee
 * kanten op. In een rij van een of twee werken ze allemaal twee kanten op, zodat je er altijd in en uit kunt.
 */
export function kiesKanten(doorgangen: Poortrij['doorgangen']): (readonly Kant[])[] {
  const breed = Math.max(...doorgangen.map(([a, b]) => b - a));
  const smal = doorgangen.filter(([a, b]) => b - a < breed - 0.05);
  const gewoon = smal.length > 0 ? smal : doorgangen;
  // Laag is rechts voor wie het station in loopt.
  const rechts = [...gewoon].sort((a, b) => a[0] - b[0]).slice(0, Math.ceil(gewoon.length / 2));
  return doorgangen.map((een) => {
    if (doorgangen.length <= 2 || !gewoon.includes(een)) return ['in', 'uit'];
    return rechts.includes(een) ? ['in'] : ['uit'];
  });
}

const maatVan = (plaats: Bouwplaats, { laag = 'boven', ...rij }: Poortrij) =>
  maakPandmaat(plaats, { ...rij, laag, breed: 0, diep: 0, hoog: 0 });

/** Zet een rij poortjes neer: kasten, deurtjes, lezers en vloeren. Geeft de vloeren terug: daar moet de halvloer open. */
export function bouwPoortrij(plaats: Bouwplaats, deurwerk: Deurwerk, rij: Poortrij): Punt[][] {
  const maat = maatVan(plaats, rij);
  const { kast } = STIJLEN[rij.stijl ?? 'glas'];
  for (const opzij of new Set(rij.doorgangen.flat().map((m) => Number(m.toFixed(3))))) maat.zet(kast, 0, opzij);
  const kanten = rij.kanten ?? kiesKanten(rij.doorgangen);
  return rij.doorgangen.map((doorgang, i) => zetPoortje(plaats, deurwerk, rij, doorgang, `${rij.id}-${i + 1}`, kanten[i]!));
}

function maakStand(plaats: Bouwplaats, { v, u, y, graden }: Poortrij, [a, b]: readonly [number, number], mag: readonly Kant[]) {
  const hoek = (graden * Math.PI) / 180;
  const [voorV, voorU] = [Math.sin(hoek), -Math.cos(hoek)];
  return maakPoortstand({
    mag,
    half: [POORT_DIEP_M, (b - a) / 2],
    ligging(plek) {
      if (Math.abs(plek.y - y) > 1.5) return null;
      const [pv, pu] = plaats.stelsel.naarLokaal([plek.x, plek.z]);
      const [dv, du] = [pv - v, pu - u];
      return { diep: -(dv * voorV + du * voorU), opzij: -dv * voorU + du * voorV - (a + b) / 2 };
    },
  });
}

function zetPoortje(
  plaats: Bouwplaats, deurwerk: Deurwerk, rij: Poortrij, doorgang: readonly [number, number], id: string, mag: readonly Kant[],
): Punt[] {
  const [a, b] = doorgang;
  const { y, graden } = rij;
  const maat = maatVan(plaats, rij);
  const { onder, hoog, klap } = STIJLEN[rij.stijl ?? 'glas'].deur;
  const stand = maakStand(plaats, rij, doorgang, mag);
  for (const kant of [-1, 1] as const) {
    const [v, u] = maat.op(0, kant > 0 ? a + KAST_M / 2 : b - KAST_M / 2);
    deurwerk.voeg(rij.laag ?? 'boven', {
      v, u, y: y + onder, graden: graden + 180, soort: klap, kant, bereik: 1.15,
      maat: [(b - a - KAST_M) / 2 - 0.04, hoog],
      ...(plaats.poortjesDicht && { open: stand.deurOpen }),
      // De deurtjes draaien met je mee, nooit naar je toe.
      terug: () => stand.beurt()?.kant === 'uit',
    });
  }
  const vlak = maat.vlak(-POORT_DIEP_M, POORT_DIEP_M, a + KAST_M / 2, b - KAST_M / 2);
  const midden = (a + b) / 2;
  const [[v0, u0], [v1, u1]] = [maat.op(0, 0), maat.op(mag.includes('in') ? 1 : -1, 0)];
  const poort: NonNullable<Vloer['poort']> = { richting: [v1 - v0, u1 - u0], ...(mag.length === 2 && { beide: true }) };
  plaats.vloer({ id, soort: 'deur', laag: 'steen', vlak, hoogte: () => y, ...(plaats.poortjesDicht && { open: stand.open, poort }) });
  const buiten = mag.includes('in') ? -1 : 1;
  const [v, u] = maat.op(buiten * VOET_M, midden);
  plaats.plek({ id, soort: 'poortje', v, u, y, graden: buiten < 0 ? graden + 180 : graden, vloer: rij.vloer });
  const kanten = (['in', 'uit'] as const).map((kant) => zetKant(plaats, rij, doorgang, kant, mag.includes(kant)));
  plaats.poorten.push({ id, y, stand, kanten });
  return vlak;
}

/** Het licht en de lezer zitten op de kast rechts van wie eraan komt, dus elke kop hoort bij één poortje. */
function zetKant(plaats: Bouwplaats, rij: Poortrij, [a, b]: readonly [number, number], kant: Kant, mag: boolean): Poortkant {
  const maat = maatVan(plaats, rij);
  // `voor` is de kant waar je vandaan komt, `rechts` de kast aan je rechterhand.
  const [voor, rechts, naarRechts] = kant === 'in' ? [-1, a, -1] : [1, b, 1];
  const punt = (diep: number, opzij: number, hoog: number): Drie => {
    const [v, u] = maat.op(voor * diep, rechts + naarRechts * opzij);
    return [v, rij.y + hoog, u];
  };
  const { onder, hoog, half } = LICHT;
  const stijl = STIJLEN[rij.stijl ?? 'glas'];
  const { midden: [lh, ld], half: [sb, sh], kantel, dik } = stijl.maat;
  const [cos, sin] = [Math.cos(kantel) * sh, Math.sin(kantel) * sh];
  const voorkant = ld + dik * Math.cos(kantel);
  const boven = lh + dik * Math.sin(kantel);
  if (mag) maat.zet(stijl.lezer, 0, rechts, kant === 'in' ? 0 : 180);
  return {
    kant, pijl: stijl.pijl,
    licht: [punt(KOP_M, -half, onder), punt(KOP_M, half, onder), punt(KOP_M, half, onder + hoog), punt(KOP_M, -half, onder + hoog)],
    scherm: [
      punt(voorkant + sin, -sb, boven - cos), punt(voorkant + sin, sb, boven - cos),
      punt(voorkant - sin, sb, boven + cos), punt(voorkant - sin, -sb, boven + cos),
    ],
    lezer: maat.op(voor * ld, rechts),
    sta: maat.op(voor * (POORT_DIEP_M + 0.35), (a + b) / 2),
    graden: kant === 'in' ? rij.graden + 180 : rij.graden,
  };
}
