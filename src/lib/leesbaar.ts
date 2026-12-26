const [DONKER, LICHT] = ['#000000', '#ffffff'];

/** Helderheid zoals WCAG die berekent, van 0 (zwart) tot 1 (wit). */
function helderheid(kleur: string): number {
  const [rood, groen, blauw] = [1, 3, 5].map((plek) => {
    const deel = parseInt(kleur.slice(plek, plek + 2), 16) / 255;
    return deel <= 0.04045 ? deel / 12.92 : ((deel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * rood + 0.7152 * groen + 0.0722 * blauw;
}

/** Zwarte of witte letters, wat het best te lezen is op deze kleur. Altijd minstens 4,5 op 1. */
export function leesbaarOp(kleur: string): string {
  const licht = helderheid(kleur);
  return (licht + 0.05) / 0.05 > 1.05 / (licht + 0.05) ? DONKER : LICHT;
}
