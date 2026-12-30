import type { Punt } from '../../../spoor/spoorpad';

const STAPPEN = 6;
/** Om de zoveel meter een punt; in een rechte wand alleen omdat hij onderweg schuiner kan gaan staan. */
const [STUK_M, RECHT_M] = [0.95, 1.5];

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

/** Vloeiende lijn van `van` naar `tot`; zonder stuurpunten is hij recht. */
export function boog(van: Punt, ...rest: [Punt] | [Punt, Punt, Punt]): Punt[] {
  const tot = rest.at(-1)!;
  const [c1, c2] = rest.length === 3 ? [rest[0], rest[1]] : [van, tot];
  const ver = (a: Punt, b: Punt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const lang = ver(van, c1) + ver(c1, c2) + ver(c2, tot);
  const stappen = Math.max(1, Math.round(lang / (rest.length === 1 ? RECHT_M : STUK_M)));
  return Array.from({ length: stappen + 1 }, (_, i): Punt => {
    const t = i / stappen;
    if (rest.length === 1) return [van[0] + (tot[0] - van[0]) * t, van[1] + (tot[1] - van[1]) * t];
    const [a, b, c, d] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3];
    return [van[0] * a + c1[0] * b + c2[0] * c + tot[0] * d, van[1] * a + c1[1] * b + c2[1] * c + tot[1] * d];
  });
}

/** Ronde hoek van `van` naar `tot`, met de scherpe hoek ertussen. */
export const hoek = (van: Punt, punt: Punt, tot: Punt): Punt[] => {
  const naar = (a: Punt): Punt => [a[0] + (punt[0] - a[0]) * 0.55, a[1] + (punt[1] - a[1]) * 0.55];
  return boog(van, naar(van), naar(tot), tot);
};
