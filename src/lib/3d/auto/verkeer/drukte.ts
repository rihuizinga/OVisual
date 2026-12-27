/** Hoe druk het op straat is per uur, van middernacht tot elf uur 's avonds. Een schatting: het druktst in de spits. */
const PER_UUR = [
  0.12, 0.08, 0.06, 0.06, 0.08, 0.18, 0.4, 0.75, 1, 0.8, 0.65, 0.65, 0.7, 0.7, 0.7, 0.8, 0.95, 1, 0.85, 0.65, 0.5, 0.4, 0.3, 0.2,
] as const;
/** In het weekend is er geen ochtendspits. */
const WEEKEND = 0.65;
/** Zoveel auto's rijden er hooguit bij jou in de buurt. */
export const MEESTE = 12;

/** Hoeveel auto's er nu rondrijden, naar uur en dag. */
export function aantalAutos(nu: Date): number {
  const [uur, weekend] = [PER_UUR[nu.getHours()]!, nu.getDay() % 6 === 0];
  return Math.max(1, Math.round(MEESTE * (weekend ? Math.min(uur, WEEKEND) : uur)));
}
