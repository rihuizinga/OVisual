import type { Reisopties } from '@/services/ov/types';

type Voorkeur = Pick<Reisopties, 'zonderTrappen' | 'extraOverstaptijd'>;

const SLEUTEL = 'ovisual.voorkeur';

/** Wie geen trap kan nemen, kan dat morgen ook niet: kies het één keer. Alleen op dit toestel. */
export function leesVoorkeur(): Voorkeur {
  try {
    const { zonderTrappen, extraOverstaptijd } = JSON.parse(localStorage.getItem(SLEUTEL) ?? '{}') as Partial<Voorkeur>;
    return { zonderTrappen: zonderTrappen === true, extraOverstaptijd: extraOverstaptijd === true };
  } catch {
    return { zonderTrappen: false, extraOverstaptijd: false };
  }
}

export function bewaarVoorkeur({ zonderTrappen, extraOverstaptijd }: Voorkeur) {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify({ zonderTrappen, extraOverstaptijd }));
  } catch {
    // Zonder opslag geldt de keuze alleen voor nu.
  }
}
