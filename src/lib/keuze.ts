/** Leest een keuze die op dit toestel is bewaard. Mag de app niets bewaren, dan is er gewoon geen keuze. */
export function leesKeuze(sleutel: string): string | null {
  try {
    return localStorage.getItem(sleutel);
  } catch {
    return null;
  }
}

export function bewaarKeuze(sleutel: string, keuze: string) {
  try {
    localStorage.setItem(sleutel, keuze);
  } catch {
    // Zonder opslag geldt de keuze alleen voor nu.
  }
}
