const SLEUTEL = 'ovisual.rondleiding';

/** Bij welke halte je bent. Alleen zolang de app open is: zo ga je verder na een blik op de grote kaart, maar niet pas morgen. */
export function leesVoortgang(station: string, haltes: number): number | null {
  try {
    const [waar, nummer] = (sessionStorage.getItem(SLEUTEL) ?? '').split(':');
    const halte = Number(nummer);
    return waar === station && nummer && Number.isInteger(halte) && halte >= 0 && halte < haltes ? halte : null;
  } catch {
    return null;
  }
}

/** Met null vergeten we de rondleiding. */
export function bewaarVoortgang(station: string, halte: number | null) {
  try {
    if (halte === null) sessionStorage.removeItem(SLEUTEL);
    else sessionStorage.setItem(SLEUTEL, `${station}:${halte}`);
  } catch {
    // Zonder opslag begin je na de grote kaart opnieuw.
  }
}
