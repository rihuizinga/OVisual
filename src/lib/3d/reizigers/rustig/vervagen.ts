import { klem } from '@/lib/rekenen/getal';
import type { Reiziger } from '../typen';

/** Zo lang duurt het om weg te vervagen, en daarna om weer te verschijnen. */
export const VERVAAG_SEC = 0.45;

interface Wissel {
  r: Reiziger;
  wie: number;
  sec: number;
  /** Zet iemand ergens anders neer; `null` als dat al gebeurd is. */
  verplaats: (() => void) | null;
}

/** Laat iemand op de ene plek vervagen en op de andere verschijnen, zonder een stap te zetten. */
export function maakVervagen() {
  const wissels = new Map<number, Wissel>();

  function werkBij(wissel: Wissel, sec: number) {
    const { r, wie } = wissel;
    if (!r.aanwezig || r.wie !== wie) return void wissels.delete(r.nr);
    wissel.sec += sec;
    if (wissel.verplaats && wissel.sec >= VERVAAG_SEC) {
      wissel.verplaats();
      [wissel.verplaats, wissel.sec] = [null, 0];
    }
    const deel = klem(wissel.sec / VERVAAG_SEC, 0, 1);
    r.houding.zichtbaar = wissel.verplaats ? 1 - deel : deel;
    if (!wissel.verplaats && deel === 1) wissels.delete(r.nr);
  }

  return {
    bezig: ({ nr }: Reiziger) => wissels.has(nr),
    wissel: (r: Reiziger, verplaats: () => void) => void wissels.set(r.nr, { r, wie: r.wie, sec: 0, verplaats }),
    ververs(sec: number) {
      for (const wissel of [...wissels.values()]) werkBij(wissel, sec);
    },
  };
}

export type Vervagen = ReturnType<typeof maakVervagen>;
