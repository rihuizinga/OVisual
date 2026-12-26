/** Losse woorden zonder accenten en leestekens, om op te zoeken. */
export function woorden(tekst: string): string[] {
  return tekst
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}
