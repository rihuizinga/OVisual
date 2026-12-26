import { metHoofdletter, product } from '@/lib/winkel/producten';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';

export const HANDEN_VOL = 'Je handen zijn vol. Pak een mandje of reken eerst af.';

/** Wie er pakt, uit welke voorraad, en hoe we zeggen dat het gelukt is. */
export interface Grijper {
  staat: Winkelstaat;
  wie: string;
  /** Waar je in deze winkel betaalt, zoals "bij de zelfscankassa". */
  betaalplek: string;
  zeg?: ((tekst: string) => void) | undefined;
}

/** Je hand zit vaak achter je rug: daarom zeggen we ook dat je iets hebt. */
export function pakIets({ staat, wie, betaalplek, zeg }: Grijper, vak: string, id: string) {
  if (staat.pak(wie, vak) === 'gepakt') zeg?.(`${metHoofdletter(product(id).naam)} gepakt. Betalen doe je ${betaalplek}.`);
}
