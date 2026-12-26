/** Verzonnen reizigers. Ze zeggen nooit iets over echte treinen, tijden of sporen: daar is de app voor. */
export type Karakter = 'vriendelijk' | 'onbeschoft' | 'gehaast' | 'dromerig';

export const BOTSING: Record<Karakter, string[]> = {
  vriendelijk: ['Oeps, sorry! Mijn schuld.', 'O pardon! Gaat het?', 'Haha, zelfde kant op allebei.'],
  onbeschoft: ['Hé! Kijk eens uit je doppen.', 'Pfff. Toeristen.', 'Heb je geen ogen in je hoofd?'],
  gehaast: ['Sorry, sorry, ik moet erdoor!', 'Geen tijd, geen tijd!', 'Mag ik er even langs?'],
  dromerig: ['Hm? O. Hallo.', 'Ik liep te denken aan soep.', 'Botsten wij nou net?'],
};

export const VRAGEN = ['Alles goed?', 'Waar ga je heen?', 'Drukke dag?'] as const;
export type Vraag = (typeof VRAGEN)[number];

export const ANTWOORD: Record<Karakter, Record<Vraag, string>> = {
  vriendelijk: {
    'Alles goed?': 'Ja, heerlijk! Ik heb een krentenbol én een zitplaats in het vooruitzicht.',
    'Waar ga je heen?': 'Naar mijn oma. Ze wordt 91 en ze wint nog steeds met kaarten.',
    'Drukke dag?': 'Valt mee. Ik ben expres vroeg, dan kan ik mensen kijken.',
  },
  onbeschoft: {
    'Alles goed?': 'Ging prima, tot iemand tegen me begon te praten.',
    'Waar ga je heen?': 'Weg van hier. Tevreden?',
    'Drukke dag?': 'Zie ik eruit alsof ik een praatje wil? Oordopjes. In. Nu.',
  },
  gehaast: {
    'Alles goed?': 'Ja ja ja. Heb jij mijn koffie ergens gezien?',
    'Waar ga je heen?': 'Naar een afspraak die tien minuten geleden begon.',
    'Drukke dag?': 'Drie vergaderingen, twee telefoons, één sok. Je snapt het.',
  },
  dromerig: {
    'Alles goed?': 'Ik kijk naar de rails. Die komen nooit samen, wist je dat? Mooi eigenlijk.',
    'Waar ga je heen?': 'Tot het eindpunt. Ik wil weten wat er na het eindpunt komt.',
    'Drukke dag?': 'De duiven hebben het drukker. Die daar is de baas, denk ik.',
  },
};

export type Plaats = 'station' | 'trein';

/** Kleine dingen die af en toe gebeuren. Verzonnen, en nooit iets over de dienstregeling. */
export const VOORVALLEN: Record<Plaats, string[]> = {
  station: [
    'Een duif loopt netjes in de rij voor de trap.',
    'Iemand laat een zak pepernoten vallen. Drie mensen bukken tegelijk.',
    'Een koffer rolt er in zijn eentje vandoor. Zijn eigenaar ook.',
    'Een kind telt hardop alle lampen. Het is bij zevenenveertig.',
    'Iemand rent, kijkt op de klok, en loopt dan heel nonchalant verder.',
  ],
  trein: [
    'Iemand maakt een zakje chips open. De hele coupé hoort het.',
    'Een telefoon speelt keihard een kippenlied. Niemand kijkt op.',
    'Iemand legt een voet op de bank, ziet jou, en haalt hem weer weg.',
    'Iemand biedt zijn zitplaats aan. Er ontstaat een beleefde patstelling.',
    'Een hondje loopt het gangpad door alsof het de conducteur is.',
  ],
};

/** Gesprekken tussen twee mensen; om en om gezegd. */
export const AFGELUISTERD: string[][] = [
  ['En toen zei hij: ik neem de trap wel.', 'Nee!', 'Vier verdiepingen. Met de wasmachine.', 'Is hij er al?'],
  ['Heb jij het gas uitgedaan?', 'We koken elektrisch.', 'O ja.', '…Heb jij het licht uitgedaan?'],
  ['Mijn hond kan nu op commando niezen.', 'Waarom?', 'Dat vraagt de hond ook.'],
  ['Ik ben gestopt met uitstellen.', 'Goed zo! Sinds wanneer?', 'Morgen.'],
  ['Wie neemt er nou een cactus mee in de trein?', 'Hij heeft raamplaats nodig.', 'Hij prikt me.', 'Dan heeft hij honger.'],
  ['Volgens mij zwaait die mevrouw naar jou.', 'Ik ken haar niet.', 'Je zwaait wel terug.', 'Het zou onbeleefd zijn.'],
  ['Zij hebben het uitgemaakt via een agenda-uitnodiging.', 'Heeft hij hem geaccepteerd?', 'Misschien. Hij klikte op misschien.'],
  ['Ruik jij ook stroopwafels?', 'Nee.', 'Ik wel. Kom.', 'We hebben er net een gehad.', 'Dat was de vorige.'],
];
