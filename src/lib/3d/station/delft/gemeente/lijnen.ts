import type { Punt } from '../../../spoor/spoorpad';

const STAPPEN = 6;

/** Maakt van scherpe hoeken ronde bochten. */
export function rondAf(hoeken: readonly Punt[], straal: number): Punt[] {
  return hoeken.flatMap((hoek, i) => {
    const [a, b] = [hoeken[i - 1], hoeken[i + 1]];
    if (!a || !b) return [hoek];
    const naar = ([v, u]: Punt): Punt => {
      const ver = Math.hypot(v - hoek[0], u - hoek[1]);
      const r = Math.min(straal, ver * 0.45);
      return [hoek[0] + ((v - hoek[0]) / ver) * r, hoek[1] + ((u - hoek[1]) / ver) * r];
    };
    const [van, tot] = [naar(a), naar(b)];
    return Array.from({ length: STAPPEN + 1 }, (_, k): Punt => {
      const t = k / STAPPEN;
      const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
      return [van[0] * p + hoek[0] * q + tot[0] * r, van[1] * p + hoek[1] * q + tot[1] * r];
    });
  });
}

/** Schuift een lijn opzij, naar links van de looprichting. */
export function schuif(lijn: readonly Punt[], ver: (i: number) => number): Punt[] {
  return lijn.map(([v, u], i) => {
    const [a, b] = [lijn[Math.max(0, i - 1)]!, lijn[Math.min(lijn.length - 1, i + 1)]!];
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [v + ((b[1] - a[1]) / lang) * ver(i), u - ((b[0] - a[0]) / lang) * ver(i)];
  });
}
