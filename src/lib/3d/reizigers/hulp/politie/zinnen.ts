/** Als je een fiets van een ander hebt: eerst een gewone vraag, en later weten ze het nog. */
export const VRAAG = ['Goedendag! Is dit wel uw eigen fiets?', 'Daar bent u weer. Deze fiets is niet van u, hè?'] as const;
/** Verderop, als je doorfietst of doorloopt. */
export const ROEPT = [
  'Hallo! Mogen we u even spreken?', 'Blijft u even staan, met de fiets?', 'Joehoe! Wij zijn te voet, hoor!',
] as const;
export const AL_TERUG = 'De fiets staat weer op zijn plek. Dank u wel!';
export const GEEFT_OP = 'Breng hem straks wel terug, hè!';

interface Antwoord {
  naam: string;
  zegt: string;
  /** Wat er in beeld staat; zonder bericht houd je de fiets. */
  bericht?: string;
}

/** Wat je kunt kiezen en wat er dan gebeurt. Het geld is speelgeld; we noemen geen bedrag. */
export const KEUZES = {
  teruggeven: {
    naam: 'Fiets teruggeven', zegt: 'Fijn, dank u wel. Wij zetten hem terug.', bericht: 'De fiets gaat terug naar zijn plek.',
  },
  geleend: {
    naam: 'Ik leende hem even', zegt: 'Zonder te vragen heet dat anders. Dit is een waarschuwing.',
    bericht: 'Je krijgt een waarschuwing. De fiets gaat terug.',
  },
  boete: {
    naam: 'Boete betalen', zegt: 'Dank u wel. De fiets gaat terug, en u kunt weer verder.',
    bericht: 'Je boete is betaald met speelgeld. De fiets gaat terug.',
  },
  doorfietsen: { naam: 'Toch doorgaan', zegt: 'Hé! We waren nog niet uitgepraat!' },
} as const satisfies Record<string, Antwoord>;
export type Keuze = keyof typeof KEUZES;
