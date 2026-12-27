/** Hoe je zonder kaart door het poortje kwam. */
export type Zonderkaart = 'sprong' | 'glippen';

/** Verderop, als je nog doorloopt. */
export const ROEPT = ['Hallo! Mag ik je even spreken?', 'Wacht even, alsjeblieft!', 'Hé, blijf je even staan?'] as const;
export const VRAAG: Readonly<Record<Zonderkaart, string>> = {
  sprong: 'Hoi! Ik zag je over het poortje springen. Hoe lossen we dat op?',
  glippen: 'Hoi! Ik zag je achter iemand aan door het poortje gaan. Hoe lossen we dat op?',
};
export const AL_GOED = 'Ah, je hebt al ingecheckt. Dank je wel!';
export const GEEFT_OP = 'Nou, denk er even aan: check de volgende keer in!';

/** Wat je kunt kiezen, wat de medewerker dan zegt en wat er in beeld staat. Het geld is speelgeld; we noemen geen bedrag. */
export const KEUZES = {
  inchecken: { naam: 'Alsnog inchecken', zegt: 'Top, je bent nu ingecheckt. Goede reis!', bericht: 'Je bent ingecheckt.' },
  kaartje: { naam: 'Kaartje kopen', zegt: 'Alsjeblieft, je kaartje. Goede reis!', bericht: 'Je kaartje is betaald met speelgeld.' },
  boete: { naam: 'Boete betalen', zegt: 'Dank je. Volgende keer gewoon inchecken, hè?', bericht: 'Je boete is betaald met speelgeld.' },
} as const;
export type Keuze = keyof typeof KEUZES;
