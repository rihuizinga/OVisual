/** Zo zien sleutels van bekende diensten eruit. */
const SLEUTELVORMEN = new RegExp(
  [
    /\b(?:github_pat_|gh[pousr]_|glpat-|npm_|hf_|sk[-_]|pat[-_]|xox[abeprs]-|AKIA|AIza)[\w-]{8,}/,
    /\bBearer\s+[\w.~+/-]{8,}=*/,
    /\beyJ[\w-]{6,}\.[\w-]+(?:\.[\w-]+)?/,
    /-----BEGIN [A-Z ]+-----/,
  ]
    .map(({ source }) => source)
    .join('|'),
  'gi',
);
/** Een lange reeks met letters en cijfers door elkaar. In gewone zinnen komt dat niet voor. */
const SLEUTEL = /\b(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{20,}\b/gi;
/** Strenger, voor een heel bestand: daar staan ook lange bestandsnamen met een cijfer in. */
const LANGE_REEKS = /(?<![\w/+-])(?=[a-z_]*\d)(?=\w*[a-z])\w{32,}(?![\w/+-])/gi;

/** Haalt alles weg wat niet in beeld mag: paden op deze computer, adressen, sleutels en nummers van sessies. */
const VERBODEN: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '…'],
  [/https?:\/\/\S+/g, '…'],
  [/(?<![\w.])(~|\/(?:home|root|tmp|Users|var|etc))\/\S*/g, '…'],
  [/\b(session|toolu|msg|cse|env|trig)_\w{6,}/g, '…'],
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, '…'],
  [SLEUTELVORMEN, '…'],
  [/\b[\w-]*(key|token|secret|wachtwoord|password)\s*[=:]\s*\S+/gi, '…'],
  [SLEUTEL, '…'],
];

export function schoneTekst(tekst: string, max = 140): string {
  const schoon = VERBODEN.reduce((t, [patroon, door]) => t.replace(patroon, door), tekst.replace(/\s+/g, ' ')).trim();
  return schoon.length > max ? `${schoon.slice(0, max - 1)}…` : schoon;
}

/** Staat er in deze korte tekst iets dat op een sleutel lijkt? */
export const heeftSleutel = (tekst: string) => tekst.search(SLEUTELVORMEN) >= 0 || tekst.search(SLEUTEL) >= 0;

/** Vindt wat er niet in een deelbaar bestand hoort. Leeg is goed. */
export function vindGevoelig(tekst: string): string[] {
  const patronen = [
    /[\w.+-]+@[\w-]+\.[a-z]{2,}/gi,
    /\/(home|root|Users)\/[\w.-]+/g,
    /\b(session|toolu|msg|cse)_\w{6,}/g,
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g,
    /\bagent-[0-9a-f]{12,}/g,
    SLEUTELVORMEN,
    LANGE_REEKS,
  ];
  return patronen.flatMap((patroon) => tekst.match(patroon) ?? []);
}
