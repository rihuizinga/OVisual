const SNELHEID = 1;
const DEURTIJD_S = 1.4;
/** Zo lang staat de deur open als niemand anders wacht. */
const WACHT_S = 6;
/** Wacht er iemand op een andere verdieping, dan sluit de deur zo snel na de laatste instapper. */
const NA_LAATSTE_S = 1.5;
const MINSTENS_OPEN_S = 4;
/** Langer houdt niemand de lift vast voor wie op een andere verdieping wacht. */
const VASTHOUDEN_S = 8;

/** De verdieping van wie het langst wacht, of een oproep die onderweg daarheen ligt. */
function volgendeStop(rij: readonly number[], hier: number): number {
  const eerste = rij[0]!;
  const richting = Math.sign(eerste - hier);
  const onderweg = rij.filter((i) => (i - hier) * richting > 0 && (eerste - i) * richting >= 0);
  return onderweg.reduce((a, b) => (Math.abs(b - hier) < Math.abs(a - hier) ? b : a), eerste);
}

/**
 * Rijdt een lift langs zijn verdiepingen, op volgorde van oproep; wie onderweg wacht stapt meteen mee in.
 * Zonder oproep gaat hij rustig op en neer, zoals op een druk station.
 * De deur gaat pas open als de cabine stilstaat, en de cabine rijdt pas als de deur dicht is.
 */
export function maakLiftverkeer(hoogtes: readonly number[]) {
  let hier = 0;
  let doel = 0;
  let y = hoogtes[0]!;
  let deur = 1;
  let stap = 1;
  /** Verdiepingen waar iemand wacht of heen wil, de langst wachtende voorop. */
  const rij: number[] = [];
  /** Seconden stil op deze verdieping, en wanneer hier voor het laatst iemand op de knop drukte. */
  let stil = 0;
  let gedrukt = 0;
  /** Vanaf wanneer er tijdens deze stop iemand ergens anders wacht. */
  let elders: number | null = null;

  function kiesDoel() {
    if (rij.length > 0) {
      doel = volgendeStop(rij, hier);
      return;
    }
    if (hier + stap < 0 || hier + stap >= hoogtes.length) stap = -stap;
    doel = hier + stap;
  }

  function komAan() {
    [y, hier, stil, gedrukt] = [hoogtes[doel]!, doel, 0, 0];
    if (rij.includes(hier)) rij.splice(rij.indexOf(hier), 1);
    elders = rij.length > 0 ? 0 : null;
  }

  const sluitOp = () =>
    elders === null
      ? gedrukt + WACHT_S
      : Math.min(Math.max(Math.max(gedrukt, elders) + NA_LAATSTE_S, MINSTENS_OPEN_S), elders + VASTHOUDEN_S);

  return {
    hoogte: () => y,
    /** Hoe ver de deur op verdieping `i` open staat, van 0 tot 1. */
    opening: (i: number) => (i === hier && doel === hier ? deur : 0),
    /** Laat de lift naar deze verdieping komen; 0 is de bovenste. Vaker drukken helpt niet. */
    roep(niveau: number) {
      if (!(niveau in hoogtes)) return;
      if (doel === hier && niveau === hier) gedrukt = stil;
      else if (niveau !== doel && !rij.includes(niveau)) {
        rij.push(niveau);
        if (doel === hier) elders ??= stil;
      }
    },
    /** Geeft terug of er iets bewoog. */
    ververs(sec: number): boolean {
      if (doel !== hier) {
        const eind = hoogtes[doel]!;
        const rest = Math.abs(eind - y);
        // Rustig optrekken en remmen vlak bij een verdieping.
        const tempo = SNELHEID * Math.max(0.12, Math.min(1, rest / 0.8, (Math.abs(y - hoogtes[hier]!) + 0.1) / 0.6));
        y += Math.sign(eind - y) * Math.min(rest, tempo * sec);
        if (Math.abs(eind - y) < 1e-3) komAan();
        return true;
      }
      stil += sec;
      if (stil < sluitOp()) {
        if (deur >= 1) return false;
        deur = Math.min(1, deur + sec / DEURTIJD_S);
        return true;
      }
      deur = Math.max(0, deur - sec / DEURTIJD_S);
      if (deur === 0) kiesDoel();
      return true;
    },
  };
}
