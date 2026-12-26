/** Haalt alles weg wat niet in beeld mag: paden op deze computer, adressen, sleutels en nummers van sessies. */
const VERBODEN: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '…'],
  [/https?:\/\/\S+/g, '…'],
  [/(?<![\w.])(~|\/(?:home|root|tmp|Users|var|etc))\/\S*/g, '…'],
  [/\b(session|toolu|msg|cse|env|trig)_\w{6,}/g, '…'],
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, '…'],
  [/\b(sk|ghp|gho|pat|xox[bp])[-_][\w-]{8,}/g, '…'],
  [/\b[\w-]*(key|token|secret|wachtwoord|password)\s*[=:]\s*\S+/gi, '…'],
];

export function schoneTekst(tekst: string, max = 140): string {
  const schoon = VERBODEN.reduce((t, [patroon, door]) => t.replace(patroon, door), tekst.replace(/\s+/g, ' ')).trim();
  return schoon.length > max ? `${schoon.slice(0, max - 1)}…` : schoon;
}

/** Vindt wat er niet in een deelbaar bestand hoort. Leeg is goed. */
export function vindGevoelig(tekst: string): string[] {
  const patronen = [
    /[\w.+-]+@[\w-]+\.[a-z]{2,}/gi,
    /\/(home|root|Users)\/[\w.-]+/g,
    /\b(session|toolu|msg|cse)_\w{6,}/g,
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g,
    /\bagent-[0-9a-f]{12,}/g,
  ];
  return patronen.flatMap((patroon) => tekst.match(patroon) ?? []);
}
