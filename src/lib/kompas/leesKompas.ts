export interface Kijkrichting {
  /** Graden vanaf het noorden, met de klok mee. */
  koers: number;
  /** Mogelijke afwijking in graden; null als het toestel die niet meldt. */
  onzekerheid: number | null;
}

export interface KompasMeting {
  alpha: number | null;
  absolute?: boolean;
  /** Alleen op iPhone en iPad. */
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

/** Zet een meting om naar een kijkrichting, of null als die niet betrouwbaar is. */
export function leesKompas(meting: KompasMeting, schermhoek: number): Kijkrichting | null {
  const { webkitCompassHeading: ios, webkitCompassAccuracy: afwijking = -1, alpha, absolute } = meting;
  if (ios !== undefined) {
    return afwijking < 0 ? null : { koers: (ios + schermhoek) % 360, onzekerheid: afwijking };
  }
  // Zonder "absolute" is alpha een draaiing vanaf een willekeurig beginpunt.
  if (alpha === null || !absolute) return null;
  return { koers: (360 - alpha + schermhoek) % 360, onzekerheid: null };
}
