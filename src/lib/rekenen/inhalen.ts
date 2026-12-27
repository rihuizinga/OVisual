/** Eén stapje: hoeveel seconden het duurt, en hoe laat het daarna is in milliseconden. */
export type Tijdstap = readonly [sec: number, nu: number];

/**
 * Laat iets op de echte klok rijden, ook als er maar een paar beelden per seconde zijn. De wereld zet per beeld hooguit een tiende
 * seconde: op een trage telefoon raakt alles dan achter. Dit geeft de tijd die echt verstreek, in stapjes van hooguit `stap`.
 * Duurde een beeld langer dan `hoogst`, zoals na een pauze, dan slaan we de rest over: niets schiet ineens een straat verder.
 */
export function maakInhaler(stap = 0.1, hoogst = 2) {
  let vorige: number | null = null;
  return (sec: number, nu: number): Tijdstap[] => {
    const echt = vorige === null ? sec : (nu - vorige) / 1000;
    vorige = nu;
    const totaal = Math.max(sec, Math.min(echt, hoogst));
    const aantal = Math.max(1, Math.ceil(totaal / stap - 1e-6));
    const deel = totaal / aantal;
    return Array.from({ length: aantal }, (_, i) => [deel, nu - (aantal - 1 - i) * deel * 1000]);
  };
}
