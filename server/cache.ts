/**
 * Bewaart een antwoord een tijdje en deelt lopende verzoeken, zodat veel
 * reizigers samen maar één verzoek aan de bron veroorzaken.
 */
export function metCache<T>(haal: (sleutel: string) => Promise<T>, geldigMs: number, max = 500) {
  const cache = new Map<string, { waarde: Promise<T>; tot: number }>();

  return (sleutel = ''): Promise<T> => {
    const bekend = cache.get(sleutel);
    if (bekend && bekend.tot > Date.now()) return bekend.waarde;

    const waarde = haal(sleutel);
    cache.delete(sleutel);
    cache.set(sleutel, { waarde, tot: Date.now() + geldigMs });
    const oudste = cache.keys().next();
    if (cache.size > max && !oudste.done) cache.delete(oudste.value);

    waarde.catch(() => {
      if (cache.get(sleutel)?.waarde === waarde) cache.delete(sleutel);
    });
    return waarde;
  };
}
