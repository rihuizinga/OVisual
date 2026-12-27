/** Nummers van stoffen; het kleurenblad van een persoon heeft voor elk een kleur en een ruwheid. */
export const STOF = {
  huid: 0,
  hoofd: 1,
  haar: 2,
  boven: 3,
  kraag: 4,
  jas: 5,
  onderbeen: 6,
  broek: 7,
  schoen: 8,
  zool: 9,
  kous: 10,
  hoed: 11,
  sjaal: 12,
  tas: 13,
  bril: 14,
  metaal: 15,
  wit: 16,
  koffer: 17,
  scherm: 18,
  beker: 19,
  hout: 20,
  donker: 21,
  band: 22,
  baard: 23,
  rok: 24,
  kroes: 25,
  /** Lapje met het logo van de vervoerder, en het logo los op de stof. */
  merk: 26,
  merkje: 27,
  /** Hand, met of zonder handschoen. */
  hand: 28,
  /** Alleen van verder weg: de bovenkant en de onderkant van een arm, en het overhemd in de hals van een jas. */
  mouw: 29,
  onderarm: 30,
  hemd: 31,
  /** Het woord POLITIE op een lapje. */
  opschrift: 32,
} as const;
export const AANTAL_STOFFEN = 33;

/** Onderdelen die iemand wel of niet draagt; nummers zijn bits in het masker van een persoon. */
export const DEEL = {
  altijd: 0,
  brilRond: 1,
  brilRecht: 2,
  koptelefoon: 3,
  stok: 4,
  telefoon: 5,
  beker: 6,
  koffer: 7,
  tas: 8,
  sjaal: 9,
  haarKort: 10,
  haarLang: 11,
  haarBol: 12,
  knot: 13,
  hoofddoek: 14,
  muts: 15,
  pand: 16,
  rok: 17,
  rugzak: 18,
  pet: 19,
  mouw: 20,
  uniform: 21,
  dienstpet: 22,
  /** Overhemd met een das in de hals van een jas, voor verderop. */
  das: 23,
  /** Vanaf hier past het niet meer in het eerste getal; `zetMasker` legt deze erbij. */
  pas: 24,
  scanner: 25,
  boek: 26,
} as const;
