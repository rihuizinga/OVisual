/** Oost en zuid in meters. */
type Plek = readonly [number, number];

const BOCHT_M = 1;
/** Zo ver naar het snijpunt van de twee wegen trekt de bocht. */
const TREK = 0.55;

const richting = ([ax, az]: Plek, [bx, bz]: Plek): Plek => {
  const lang = Math.hypot(bx - ax, bz - az) || 1;
  return [(bx - ax) / lang, (bz - az) / lang];
};

/** Een vloeiende bocht van het eind van de ene rijstrook naar het begin van de volgende, met om de meter een punt. */
export function maakBocht(van: readonly Plek[], naar: readonly Plek[]): [number, number][] {
  const [a, b] = [van.at(-1)!, naar[0]!];
  const [ra, rb] = [richting(van.at(-2)!, a), richting(b, naar[1]!)];
  const trek = Math.hypot(b[0] - a[0], b[1] - a[1]) * TREK;
  const [p, q]: Plek[] = [[a[0] + ra[0] * trek, a[1] + ra[1] * trek], [b[0] - rb[0] * trek, b[1] - rb[1] * trek]] as const;
  const aantal = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / BOCHT_M));
  return Array.from({ length: aantal + 1 }, (_, i): [number, number] => {
    const t = i / aantal;
    const [w, x, y, z] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
    return [w * a[0] + x * p![0] + y * q![0] + z * b[0], w * a[1] + x * p![1] + y * q![1] + z * b[1]];
  });
}
