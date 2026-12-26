import type { Aard, Afstand } from './typen';

/** Vaste zinnen van de motor: weigeren, afscheid, weggaan voor de trein, verdergaan en van onderwerp wisselen. */
export const WEIGERT: Record<Afstand, readonly string[]> = {
  haast: [
    'Sorry, ik moet rennen!',
    'Kan niet, geen tijd. Volgende keer!',
    'Loop maar mee als je wat wilt zeggen. Nee? Doei!',
    'Ik ben er al bijna te laat voor. Waarvoor? Voor alles.',
    'Eén seconde. Nee, zelfs die heb ik niet.',
  ],
  rust: [
    'Liever even niet. Niks persoonlijks, mijn hoofd zit vol.',
    'Ik wil gewoon een beetje voor me uit kijken, als dat mag.',
    'Vandaag even niet praten. Dank je.',
    'Sorry, dit is mijn enige stille kwartier van de dag.',
    'Ik luister liever naar niks. Lukt net zo goed.',
  ],
  koptelefoon: [
    'Hm? Sorry, ik zit midden in een luisterboek. Ze staan op het punt de dader te noemen.',
    'Wat zei je? O. Nee, ik ga weer verder luisteren.',
    'Eén oortje eruit, meer krijg je niet. Dag!',
    'Sorry, ik hoor je niet. Nou ja, wel, maar ik zit in een liedje.',
    'Dit is het mooiste stuk. Straks misschien.',
  ],
};

/** Antwoord als de speler er zelf mee ophoudt. */
export const AFSCHEID: Record<Aard, readonly string[]> = {
  vriendelijk: ['Natuurlijk, ga maar. Leuk je gesproken te hebben.', 'Geeft niks. Goede reis, hè.', 'Fijn dat je even bleef staan. Dag!'],
  verlegen: ['O, ja. Dag. Bedankt dat je iets zei.', 'Dit ging eigenlijk best goed, toch?', 'Is goed. Dag.'],
  kortaf: ['Prima.', 'Ja. Dag.', 'Mooi. Ik had ook wat te doen.'],
  uitbundig: ['Nu al? Het werd net leuk! Ga maar gauw.', 'Doei doei doei! Goede reis!', 'Dan bewaar ik de rest voor de volgende!'],
  dromerig: ['O. Ja. Dag. Waar hadden we het ook weer over?', 'Tot ergens.', 'Ga maar. Ik blijf nog even in dit gesprek hangen.'],
  nuchter: ['Is goed. Goede reis.', 'Moet kunnen. Dag.', 'Ja, je moet gaan als je moet gaan.'],
  grappig: ['Ik stuur de rekening wel op.', 'Prima, dan praat ik door tegen de prullenbak.', 'Ga maar. Ik doe net of ik niet huil.'],
};

/** Als de trein van de ander komt, midden in een gesprek. */
export const TREIN_KOMT: Record<Aard, readonly string[]> = {
  vriendelijk: ['O, hier moet ik in! De rest hou je van me tegoed.', 'Dat is de mijne. We praten verder als ik je weer zie!'],
  verlegen: ['Eh, sorry, ik moet mee met deze. Maar ik wilde het nog wel afmaken.', 'Dit is mijn trein. Jammer. Echt.'],
  kortaf: ['Mijn trein. Later.', 'Moet erin. Onthoud waar we waren.'],
  uitbundig: ['Neeee, precies nu! Dit is mijn trein! Wordt vervolgd!', 'Ik moet mee! Niet vergeten waar ik was, hè!'],
  dromerig: ['O, die trein is voor mij. Dan stopt het verhaal hier even.', 'Kijk, daar rijdt mijn einde van de zin binnen.'],
  nuchter: ['Daar is mijn trein. Die wacht niet. Volgende keer verder.', 'Zo, ik moet instappen. Komt goed, die rest.'],
  grappig: ['Gered door de trein. Jij, bedoel ik. Tot het volgende deel!', 'Mijn trein. Hou deze stilte even voor me vast.'],
};

/** Verder waar jullie waren gebleven. */
export const VERDER: readonly string[] = [
  'Hé, jij! We waren nog niet klaar.',
  'Kijk nou, jou moest ik nog hebben. Waar waren we?',
  'O ja, jij. Ik zat midden in een verhaal.',
  'Daar ben je weer. Goed, ik pak de draad op.',
];

/** Bij terugzien als een gesprek zelf niets bijzonders meegaf. Het citaat is wat de speler echt zei. */
export const WEERZIEN: readonly string[] = [
  'Hé, jou ken ik! Jij zei toen: "{citaat}"',
  '"{citaat}" Dat was jij toch? Ik heb het thuis nog naverteld.',
  'Wij hebben elkaar al eens gesproken. "{citaat}", zei je. Klopt, hè?',
];
export const WEERZIEN_ZONDER: readonly string[] = ['Hé, jou ken ik ergens van!', 'Wij hebben elkaar al eens gezien, toch?'];

export const IETS_ANDERS: readonly string[] = [
  'Iets anders? Goed.',
  'Ook best. Laat me denken.',
  'Prima, ander onderwerp.',
  'Ja, genoeg daarover.',
  'Goed idee. Dan dit.',
];
export const NIETS_ANDERS = 'Weet je, volgens mij zijn we wel uitgepraat. Op een goede manier.';

export const SPELER = { anders: 'Iets anders…', stop: 'Ik moet verder. Dag!' } as const;
