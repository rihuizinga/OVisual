/** Elk doel gebruikt een handeling die het spel zelf kan waarnemen. */
export const TAKEN = {
  markt: ['Bezoek de Markt', 1],
  kerk: ['Loop naar de Oude Kerk', 1],
  plein: ['Bezoek de terrassen op de Beestenmarkt', 1],
  bieb: ['Ga de TU Library binnen', 1],
  dak: ['Sta op het grasdak van de TU Library', 1],
  top: ['Bereik de vierde verdieping van de kegel', 1],
  studie: ['Neem plaats aan een studietafel in de bieb', 1],
  lezen: ['Zit 30 seconden aan een studietafel', 30, 'sec'],
  bank: ['Ga op een hoge bank in de bieb zitten', 1],
  bar: ['Koop iets bij Coffee Star in de TU Library', 1],
  praat: ['Begin een gesprek met een reiziger', 1],
  sociaal: ['Begin drie gesprekken met reizigers', 3],
  piano: ['Speel een noot op de stationspiano', 1],
  muziek: ['Speel twintig noten op de stationspiano', 20, 'noten'],
  varen: ['Stap aan boord van de rondvaartboot', 1],
  fiets: ['Fiets 250 meter door Delft', 250, 'm'],
  tocht: ['Fiets een kilometer door Delft', 1000, 'm'],
  stap: ['Leg 150 meter te voet of in je rolstoel af', 150, 'm'],
  lopen: ['Leg 500 meter te voet of in je rolstoel af', 500, 'm'],
  lucht: ['Vlieg boven Delft', 1],
} as const;
export type Taak = keyof typeof TAKEN;

export const TREKKEN = {
  Avontuurlijk: ['lucht', 'varen'],
  Nieuwsgierig: ['bieb', 'top'],
  Introvert: ['bank', 'lezen'],
  Extravert: ['praat', 'sociaal'],
  Creatief: ['piano', 'muziek'],
  Sportief: ['fiets', 'tocht'],
  Leergierig: ['studie', 'lezen'],
  Ambitieus: ['top', 'lopen'],
  Romantisch: ['varen', 'plein'],
  Bourgondisch: ['bar', 'plein'],
  Natuurliefhebber: ['dak', 'stap'],
  Ondernemend: ['markt', 'praat'],
} as const satisfies Record<string, readonly Taak[]>;
export type Trek = keyof typeof TREKKEN;

type Hoofdstuk = readonly [string, Taak, Taak, Taak];
export const DOELEN = {
  'De ontdekkingsreiziger': [
    ['Een eerste omweg', 'stap', 'markt', 'kerk'],
    ['Delft van boven en beneden', 'varen', 'lucht', 'dak'],
  ],
  'De eeuwige student': [
    ['Nieuw op de campus', 'bieb', 'bar', 'studie'],
    ['Hoog in de boeken', 'top', 'lezen', 'dak'],
  ],
  'De levensgenieter': [
    ['Een middag in de stad', 'markt', 'plein', 'varen'],
    ['Tijd voor jezelf', 'bar', 'bank', 'dak'],
  ],
  'De sociale vlinder': [
    ['Onder de mensen', 'praat', 'markt', 'plein'],
    ['Publiek gezocht', 'sociaal', 'piano', 'varen'],
  ],
  'De muzikant': [
    ['Op het station', 'piano', 'praat', 'muziek'],
    ['Inspiratie in de stad', 'markt', 'kerk', 'plein'],
  ],
  'De cultuurliefhebber': [
    ['Historisch Delft', 'kerk', 'markt', 'varen'],
    ['Kunst en architectuur', 'piano', 'bieb', 'top'],
  ],
  'De sportieveling': [
    ['Opwarmen', 'stap', 'fiets', 'dak'],
    ['Nog een ronde', 'tocht', 'lopen', 'top'],
  ],
  'De local': [
    ['De buurt leren kennen', 'kerk', 'plein', 'fiets'],
    ['Vaste stekjes', 'bar', 'bank', 'sociaal'],
  ],
} as const satisfies Record<string, readonly [Hoofdstuk, Hoofdstuk]>;
export type Doel = keyof typeof DOELEN;
export const doelen = Object.keys(DOELEN) as Doel[];
export const trekken = Object.keys(TREKKEN) as Trek[];
