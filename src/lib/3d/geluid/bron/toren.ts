import { klok as kloktijd } from '@/lib/nederlandseTijd';
import type { Klanknaam } from '../klank/voorraad';
import type { Lusbron } from '../typen';
import { speelKort, type Kist, type Speler } from './speler';

export const TOREN_NODIG: readonly Klanknaam[] = ['bronsklok', 'carillonklok'];

/** Eigen wijsjes, in halve tonen boven de laagste klok. Echte carillons hebben hun eigen muziek; die spelen we niet na. */
const WIJS = {
  0: [0, 4, 7, 12, 11, 7, 9, 5, 7, 4, 2, 0], 15: [7, 4, 5, 2, 0], 30: [0, 2, 4, 7, 5, 4, 2, 7], 45: [12, 7, 9, 5, 4, 2],
} as const;
const [NOOT_S, SLAG_S, RUST_S, UITKLINK_S] = [0.4, 1.9, 1.4, 5];
/** 's Nachts slaan de klokken nog wel, maar zwijgt het carillon. */
const [WIJS_VAN, WIJS_TOT] = [8, 22];
/** Kom je iets te laat, dan hoor je de slag nog; daarna wachten we op het volgende kwartier. */
const TE_LAAT_S = 3;

export interface Slag {
  na: number;
  klank: 'bronsklok' | 'carillonklok';
  tempo: number;
  volume: number;
}

/** Wat de toren slaat op deze tijd ("14:30"). Het halve uur telt al het volgende uur, op een hogere klok, zoals in Nederland. */
export function torenslagen(tijd: string): Slag[] {
  const [uur, minuut] = tijd.split(':').map(Number) as [number, number];
  if (!(minuut in WIJS)) return [];
  const noten = uur >= WIJS_VAN && uur < WIJS_TOT ? WIJS[minuut as keyof typeof WIJS] : [];
  const wijs = noten.map((toon, nr): Slag => ({ na: nr * NOOT_S, klank: 'carillonklok', tempo: 2 ** ((toon - 5) / 12), volume: 0.5 }));
  if (minuut % 30 !== 0) return wijs;
  const half = minuut === 30;
  const aantal = ((uur + (half ? 1 : 0) + 11) % 12) + 1;
  const begin = noten.length > 0 ? noten.length * NOOT_S + RUST_S : 0;
  return [...wijs, ...Array.from({ length: aantal }, (_, nr): Slag =>
    ({ na: begin + nr * SLAG_S, klank: 'bronsklok', tempo: half ? 1.335 : 1, volume: 0.9 }))];
}

const KWARTIER_MS = 15 * 60_000;
const sinds = (nu: number) => (nu % KWARTIER_MS) / 1000;

/** Klinkt de toren nu? Zo kost hij de rest van het kwartier niets. */
export function slaatNu(nu: number): boolean {
  const laatste = torenslagen(kloktijd(new Date(nu - (nu % KWARTIER_MS)).toISOString())).at(-1);
  return laatste !== undefined && sinds(nu) < laatste.na + UITKLINK_S;
}

export function maakToren(kist: Kist, { klok = Date.now }: Lusbron): Speler {
  const uit = kist.ctx.createGain();
  let geslagen = -1;
  let rest: { slag: Slag; op: number }[] = [];
  return {
    uit,
    zet({ nu }) {
      const tijd = klok();
      const kwartier = Math.floor(tijd / KWARTIER_MS);
      if (kwartier !== geslagen && sinds(tijd) < TE_LAAT_S) {
        const begin = nu - sinds(tijd) + 0.05;
        rest = torenslagen(kloktijd(new Date(kwartier * KWARTIER_MS).toISOString()))
          .map((slag) => ({ slag, op: Math.max(nu + 0.01, begin + slag.na) }));
      }
      geslagen = kwartier;
      // Pas vlak van tevoren klaarzetten: loop je weg, dan blijft er niets hangen.
      while (rest[0] && rest[0].op < nu + 0.2) {
        const { slag: { klank, tempo, volume }, op } = rest.shift()!;
        speelKort(kist, klank, uit, { begin: Math.max(nu, op), tempo, volume });
      }
    },
    stop: () => void (rest = []),
  };
}
