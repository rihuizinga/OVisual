import type { LosseZin } from '@/lib/gesprek';

const OCHTEND = { uur: [5, 12] } as const;
const MIDDAG = { uur: [12, 18] } as const;
const AVOND = { uur: [18, 23] } as const;
const NACHT = { uur: [23, 5] } as const;

/** Wat de conducteur tegen de hele coupé zegt bij binnenkomst, voor de kaartcontrole begint. Er past er op elk uur een. */
export const CONTROLEZINNEN: readonly LosseZin[] = [
  { tekst: 'Goedemorgen allemaal! Mag ik de kaartjes even zien?', als: OCHTEND },
  { tekst: 'Goedemorgen! Kaartjes graag. Ogen open mag, maar hoeft nog niet.', als: OCHTEND },
  { tekst: 'Morgen! Ik kom langs voor de kaartjes. Drink rustig uw koffie, ik wacht wel even.', als: OCHTEND },
  { tekst: 'Goedemiddag! De kaartjes, alstublieft.', als: MIDDAG },
  { tekst: 'Goedemiddag allemaal. Kaartcontrole. De broodjes mogen blijven liggen.', als: MIDDAG },
  { tekst: 'Middag! Ik kijk even naar de kaartjes. En stiekem naar het uitzicht.', als: MIDDAG },
  { tekst: 'Goedenavond! Nog even de kaartjes, en dan laat ik u weer met rust.', als: AVOND },
  { tekst: 'Goedenavond allemaal. Kaartjes graag. Bijna iedereen is op weg naar een bank.', als: AVOND },
  { tekst: 'Avond! Mag ik de kaartjes zien? Schoenen uit is prima, sokken aan ook.', als: AVOND },
  { tekst: 'Goedenacht, moet ik bijna zeggen. Mag ik de kaartjes nog even zien?', als: NACHT },
  { tekst: 'Zachtjes, er slaapt er een. Kaartjes, alstublieft.', als: NACHT },
  { tekst: 'Goedenavond, laatkomers. Of vroegkomers. Mag ik uw kaartje zien?', als: NACHT },
];
