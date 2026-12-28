/** Breedte van een gang met zijn twee rekken. */
export const RIJ_M = 6.3;

export interface Rij {
  /** Het nummer op de borden, naar foto's: oneven ten noorden van de fietsroute, even ten zuiden ervan, oplopend naar het westen. */
  rij: string;
  noord: boolean;
  /** Oostkant van de rij. */
  v: number;
  van: number;
  tot: number;
  /** Hier kun je oversteken naar de volgende gang; dat deelt de rij in a, b en soms c. */
  gaten: readonly (readonly [number, number])[];
  delen: readonly string[];
}

const GAT_NOORD = [54, 57] as const;
const GAT_C = [66, 69] as const;
const GAT_ZUID = [111, 114] as const;

/** Rij 3 tot en met 9 volgen de schuine rand van de zaal. De laatste drie laten de helling naar het plein vrij. */
const NOORD = [65.5, 68.8, 71.9, 75, 78, 78, 78, 78].map((tot, i): Rij => {
  const drie = i >= 4;
  return {
    rij: String(3 + i * 2), noord: true, v: 31.7 - i * RIJ_M, van: i < 5 ? 30 : 36, tot,
    gaten: drie ? [GAT_NOORD, GAT_C] : [GAT_NOORD], delen: drie ? ['a', 'b', 'c'] : ['a', 'b'],
  };
});

/** Rij 16 begint later: daar buigt de route naar de Coenderstraat. */
const ZUID = [92.4, 91, 91, 91, 101].map((van, i): Rij => (
  { rij: String(8 + i * 2), noord: false, v: 16.7 - i * RIJ_M, van, tot: 136, gaten: [GAT_ZUID], delen: ['a', 'b'] }));

export const RIJEN: readonly Rij[] = [...NOORD, ...ZUID];

/** Alle delen in de volgorde van de borden; deel a ligt het dichtst bij de fietsroute. */
export function maakRijen(): { letter: string; v: number; van: number; tot: number }[] {
  return RIJEN.flatMap(({ rij, noord, v, van, tot, gaten, delen }) => {
    const randen = [van, ...gaten.flat(), tot];
    const stukken = delen.map((_, i) => ({ van: randen[i * 2]!, tot: randen[i * 2 + 1]! }));
    if (noord) stukken.reverse();
    return stukken.map((stuk, i) => ({ letter: rij + delen[i]!, v, ...stuk }));
  });
}
