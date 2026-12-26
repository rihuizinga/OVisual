/** Hoe elke rol eruitziet. Namen en kleding zijn versiering; wat iemand doet komt altijd uit echte gegevens. */
export interface Uiterlijk {
  naam: string;
  kleur: string;
  broek: string;
  huid: string;
  haar: string;
  kapsel: 'kort' | 'lang' | 'knot' | 'krul' | 'kaal';
  hoofddeksel?: 'pet' | 'helm' | 'baret' | 'koptelefoon' | 'doek' | 'vliegbril' | 'zonnehoed' | 'fietshelm';
  extra?: 'bril' | 'hesje' | 'schort' | 'jas' | 'das';
  gereedschap:
    | 'rol'
    | 'bol'
    | 'kompas'
    | 'meetlint'
    | 'sleutel'
    | 'troffel'
    | 'koffer'
    | 'ballon'
    | 'noot'
    | 'hamer'
    | 'bezem'
    | 'klembord'
    | 'tas'
    | 'huisje'
    | 'toren'
    | 'bus'
    | 'potlood'
    | 'mandje'
    | 'fiets'
    | 'brief';
  vak: string;
}

/** Een nieuw lid in één regel. Wat je niet noemt, krijgt een gewone waarde. */
const lid = (naam: string, kleur: string, vak: string, anders: Partial<Uiterlijk> = {}): Uiterlijk => ({
  ...{ naam, kleur, vak, broek: '#33405c', huid: '#e0a878', haar: '#5b2f1a', kapsel: 'kort', gereedschap: 'tas' },
  ...anders,
});

/** De vaste ploeg. Wie hier niet in staat, krijgt vanzelf een eigen uiterlijk. Een nieuwe agent is één regel met `lid`. */
export const ROLLEN: Record<string, Uiterlijk> = {
  Hoofdarchitect: {
    naam: 'Otto',
    kleur: '#003082',
    broek: '#26324f',
    huid: '#f0c39b',
    haar: '#6b6f7a',
    kapsel: 'kort',
    hoofddeksel: 'pet',
    extra: 'das',
    gereedschap: 'rol',
    vak: 'Verdeelt het werk en voegt het samen',
  },
  Wereld: {
    naam: 'Wies',
    kleur: '#2f8fb8',
    broek: '#5a4632',
    huid: '#e0a878',
    haar: '#7a3e1d',
    kapsel: 'lang',
    hoofddeksel: 'vliegbril',
    gereedschap: 'bol',
    vak: 'Bouwt de doorlopende wereld',
  },
  Navigatie: {
    naam: 'Nora',
    kleur: '#f07d1a',
    broek: '#33405c',
    huid: '#8d5a3a',
    haar: '#241812',
    kapsel: 'knot',
    extra: 'hesje',
    gereedschap: 'kompas',
    vak: 'Zorgt dat je veilig kunt lopen',
  },
  Personage: {
    naam: 'Pim',
    kleur: '#8a4fb0',
    broek: '#2f2b45',
    huid: '#f3cfae',
    haar: '#c97b2a',
    kapsel: 'krul',
    hoofddeksel: 'baret',
    gereedschap: 'meetlint',
    vak: 'Maakt jouw eigen figuur',
  },
  Trein: {
    naam: 'Tess',
    kleur: '#e9b200',
    broek: '#003082',
    huid: '#c98a5c',
    haar: '#33211a',
    kapsel: 'lang',
    extra: 'schort',
    gereedschap: 'sleutel',
    vak: 'Bouwt de treinen',
  },
  Station: {
    naam: 'Stan',
    kleur: '#c2452d',
    broek: '#4a4f5c',
    huid: '#f0c39b',
    haar: '#4b2e1a',
    kapsel: 'kort',
    hoofddeksel: 'helm',
    gereedschap: 'troffel',
    vak: 'Bouwt perrons en hallen',
  },
  Reizigers: {
    naam: 'Rik',
    kleur: '#3c8f5a',
    broek: '#2d3a55',
    huid: '#6f452c',
    haar: '#1b1310',
    kapsel: 'krul',
    gereedschap: 'koffer',
    vak: 'Brengt leven op het perron',
  },
  Gesprekken: {
    naam: 'Greet',
    kleur: '#d2477f',
    broek: '#3a2f4a',
    huid: '#f3cfae',
    haar: '#e2b04a',
    kapsel: 'knot',
    extra: 'bril',
    gereedschap: 'ballon',
    vak: 'Schrijft wat reizigers zeggen',
  },
  Geluid: {
    naam: 'Guus',
    kleur: '#1f8a86',
    broek: '#23323f',
    huid: '#e0a878',
    haar: '#2b211c',
    kapsel: 'kort',
    hoofddeksel: 'koptelefoon',
    gereedschap: 'noot',
    vak: 'Maakt wat je hoort',
  },
  Huiskamer: {
    naam: 'Hugo',
    kleur: '#a3672f',
    broek: '#3d4654',
    huid: '#c98a5c',
    haar: '#1f1a18',
    kapsel: 'kaal',
    extra: 'bril',
    gereedschap: 'hamer',
    vak: 'Timmert aan deze kamer',
  },
  Omgeving: {
    naam: 'Bram',
    kleur: '#7fa32b',
    broek: '#4b3a2a',
    huid: '#6f452c',
    haar: '#1f1512',
    kapsel: 'kort',
    hoofddeksel: 'zonnehoed',
    gereedschap: 'huisje',
    vak: 'Bouwt de huizen en straten rond het station',
  },
  Bouwmeester: {
    naam: 'Bas',
    kleur: '#2456c4',
    broek: '#4b3a2a',
    huid: '#e0a878',
    haar: '#5b2f1a',
    kapsel: 'kort',
    hoofddeksel: 'helm',
    extra: 'hesje',
    gereedschap: 'toren',
    vak: 'Maakt bekende gebouwen na, zoals het Huis van Delft',
  },
  Bus: lid('Bo', '#d6246e', 'Maakt het busstation en de busrit', { hoofddeksel: 'pet', huid: '#8d5a3a', gereedschap: 'bus' }),
  UX: {
    naam: 'Uma',
    kleur: '#5257c9',
    broek: '#2b2d4a',
    huid: '#e0a878',
    haar: '#a8432a',
    kapsel: 'krul',
    extra: 'bril',
    gereedschap: 'potlood',
    vak: 'Maakt de app prettig in gebruik',
  },
  Schoonmaak: {
    naam: 'Saar',
    kleur: '#59a5d8',
    broek: '#41506b',
    huid: '#8d5a3a',
    haar: '#2a1a12',
    kapsel: 'krul',
    hoofddeksel: 'doek',
    extra: 'schort',
    gereedschap: 'bezem',
    vak: 'Ruimt rommel in de code op',
  },
  Controle: {
    naam: 'Quinten',
    kleur: '#f4f6fb',
    broek: '#4a5470',
    huid: '#f0c39b',
    haar: '#8a8f99',
    kapsel: 'kort',
    extra: 'bril',
    gereedschap: 'klembord',
    vak: 'Controleert het werk van de anderen',
  },
  Winkel: {
    naam: 'Mila',
    kleur: '#2e9c4a',
    broek: '#2c3a4c',
    huid: '#f0c39b',
    haar: '#5b2f1a',
    kapsel: 'lang',
    extra: 'schort',
    gereedschap: 'mandje',
    vak: 'Maakt de winkels waar je iets kunt kopen',
  },
  Fiets: {
    naam: 'Fien',
    kleur: '#e8663c',
    broek: '#27405e',
    huid: '#8d5a3a',
    haar: '#241812',
    kapsel: 'lang',
    hoofddeksel: 'fietshelm',
    gereedschap: 'fiets',
    vak: 'Maakt de fietsenstalling en het fietsen',
  },
  Koerier: {
    naam: 'Kees',
    kleur: '#e08a1e',
    broek: '#33405c',
    huid: '#e0a878',
    haar: '#6b6f7a',
    kapsel: 'krul',
    extra: 'hesje',
    gereedschap: 'brief',
    vak: 'Brengt het laatste nieuws naar deze kamer',
  },
  'Code Keurmeester': {
    naam: 'Cato',
    kleur: '#b3862b',
    broek: '#3a3550',
    huid: '#6f452c',
    haar: '#1b1310',
    kapsel: 'knot',
    extra: 'jas',
    gereedschap: 'klembord',
    vak: 'Kijkt na of alles van binnen goed in elkaar zit. Bouwt zelf niet',
  },
  'UX Keurmeester': {
    naam: 'Ulla',
    kleur: '#a03fb8',
    broek: '#2b2d4a',
    huid: '#f3cfae',
    haar: '#c9c4bb',
    kapsel: 'kort',
    extra: 'jas',
    gereedschap: 'klembord',
    vak: 'Kijkt na of de app prettig werkt voor iedereen. Bouwt zelf niet',
  },
  'Art Keurmeester': {
    naam: 'Arie',
    kleur: '#d13f3f',
    broek: '#33405c',
    huid: '#c98a5c',
    haar: '#2b211c',
    kapsel: 'krul',
    extra: 'jas',
    gereedschap: 'klembord',
    vak: 'Kijkt na of alles er mooi en echt uitziet. Bouwt zelf niet',
  },
  Scrummaster: {
    naam: 'Sven',
    kleur: '#167a9c',
    broek: '#2f3440',
    huid: '#e0a878',
    haar: '#c97b2a',
    kapsel: 'kort',
    extra: 'das',
    gereedschap: 'klembord',
    vak: 'Houdt het bord bij en zorgt dat iedereen verder kan',
  },
};
