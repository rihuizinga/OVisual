const SNELHEID = 1;
const DEURTIJD_S = 1.4;
const WACHT_S = 6;

/**
 * Rijdt een lift langs zijn verdiepingen. Zonder oproep gaat hij rustig op en neer, zoals op een druk station.
 * De deur gaat pas open als de cabine stilstaat, en de cabine rijdt pas als de deur dicht is.
 */
export function maakLiftverkeer(hoogtes: readonly number[]) {
  let hier = 0;
  let doel = 0;
  let y = hoogtes[0]!;
  let deur = 1;
  let wacht = WACHT_S;
  let stap = 1;
  let geroepen: number | null = null;

  function kiesDoel() {
    if (geroepen !== null) {
      [doel, geroepen] = [geroepen, null];
      return;
    }
    if (hier + stap < 0 || hier + stap >= hoogtes.length) stap = -stap;
    doel = hier + stap;
  }

  return {
    hoogte: () => y,
    /** Hoe ver de deur op verdieping `i` open staat, van 0 tot 1. */
    opening: (i: number) => (i === hier && doel === hier ? deur : 0),
    roep(hoogte: number) {
      const dichtst = hoogtes.reduce((best, h, i) => (Math.abs(h - hoogte) < Math.abs(hoogtes[best]! - hoogte) ? i : best), 0);
      if (dichtst === hier && doel === hier) wacht = Math.max(wacht, WACHT_S);
      else [geroepen, wacht] = [dichtst, Math.min(wacht, 1)];
    },
    /** Geeft terug of er iets bewoog. */
    ververs(sec: number): boolean {
      if (doel !== hier) {
        const eind = hoogtes[doel]!;
        const rest = Math.abs(eind - y);
        // Rustig optrekken en remmen vlak bij een verdieping.
        const tempo = SNELHEID * Math.max(0.12, Math.min(1, rest / 0.8, (Math.abs(y - hoogtes[hier]!) + 0.1) / 0.6));
        y += Math.sign(eind - y) * Math.min(rest, tempo * sec);
        if (Math.abs(eind - y) < 1e-3) [y, hier] = [eind, doel];
        return true;
      }
      if (wacht > 0) {
        wacht -= sec;
        if (deur >= 1) return false;
        deur = Math.min(1, deur + sec / DEURTIJD_S);
        return true;
      }
      deur = Math.max(0, deur - sec / DEURTIJD_S);
      if (deur === 0) {
        kiesDoel();
        wacht = WACHT_S;
      }
      return true;
    },
  };
}
