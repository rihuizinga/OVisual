import { kiesAccessoires, PALETTEN, uit, weeg, type Toeval } from './outfit';
import type { Gereedschap, Uiterlijk } from './uiterlijk';
import { willekeurigUiterlijk } from './willekeurig';

const GEEN = { soort: 'geen', kleur: '#26262c' } as const;

/** Iemand in werkkleding: elke keer een ander mens, zonder tassen en jassen van thuis. */
function iemand(toeval: Toeval): Uiterlijk {
  const mens = willekeurigUiterlijk(toeval, { feest: null, leeftijd: toeval() < 0.18 ? 'oud' : 'volwassen' });
  const { bril } = kiesAccessoires(toeval, mens.lijf, { koud: false }, PALETTEN[0]!);
  return {
    ...mens,
    accessoires: {
      hoed: GEEN,
      bril,
      tas: GEEN,
      sjaal: null,
      das: GEEN,
      koptelefoon: false,
      koffer: null,
      stok: false,
      inHand: 'niets',
      handschoenen: null,
      gereedschap: 'geen',
    },
  };
}

const PETTEN = ['kort', 'opgeschoren', 'scheiding', 'kaal', 'staart', 'bob', 'lang'];
const TURKOOIS = '#1f6f78';
/** Geel dat van ver opvalt, zoals op elk werkhesje. */
const FEL = '#d6e021';

const ROOD = '#c4202b';

/** Een schoonmaker: turkoois shirt, fel hesje met strepen, handschoenen en eigen gereedschap. */
export function schoonmakerUiterlijk(toeval: Toeval, gereedschap?: Exclude<Gereedschap, 'geen'>): Uiterlijk {
  const mens = iemand(toeval);
  return {
    ...mens,
    kleding: {
      boven: { soort: weeg(toeval, { shirt: 5, trui: 3 }), kleur: TURKOOIS, patroon: 'effen' },
      jas: { soort: 'hesje', kleur: FEL },
      onder: { soort: 'recht', kleur: '#2a3038' },
      schoenen: { soort: uit(toeval, ['sneakers', 'enkellaarsjes'] as const), kleur: '#23252b' },
    },
    accessoires: {
      ...mens.accessoires,
      hoed: PETTEN.includes(mens.haar.soort) && toeval() < 0.45 ? { soort: 'pet', kleur: TURKOOIS } : GEEN,
      tas: { soort: 'geen', kleur: '#41484f' },
      das: { soort: 'geen', kleur: '#c8452f' },
      handschoenen: uit(toeval, ['#e8c23a', '#3f7fb5', '#d9693f'] as const),
      gereedschap: gereedschap ?? weeg(toeval, { kar: 3, dweil: 3, grijper: 3, doek: 1 }),
    },
  };
}

const SCHORTEN = ['#2e4a3b', '#6b2f2a', '#2b3142'] as const;

/** Iemand achter de kassa of in het koffietentje: licht overhemd en een schort. */
export function winkelUiterlijk(toeval: Toeval, schort: string = uit(toeval, SCHORTEN)): Uiterlijk {
  const mens = iemand(toeval);
  return {
    ...mens,
    kleding: {
      boven: {
        soort: weeg(toeval, { overhemd: 3, shirt: 2 }),
        kleur: uit(toeval, ['#e9e4d8', '#d9e2e8', '#2a2b30'] as const),
        patroon: 'effen',
      },
      jas: { soort: 'schort', kleur: schort },
      onder: { soort: uit(toeval, ['jeans', 'recht'] as const), kleur: '#2a2d36' },
      schoenen: { soort: 'sneakers', kleur: uit(toeval, ['#ece7dc', '#23252b'] as const) },
    },
    accessoires: {
      ...mens.accessoires,
      hoed: PETTEN.includes(mens.haar.soort) && toeval() < 0.3 ? { soort: 'pet', kleur: schort } : GEEN,
    },
  };
}

const KLEUR_VAN_KRAAM = {
  groente: ['#2f5a3c', '#41683a', '#26402f'],
  kaas: ['#e9e4d8', '#f0ead9', '#2b3142'],
  brood: ['#efe8da', '#7a4a2c', '#8c3b32'],
  stof: ['#2b3f63', '#3c3a40', '#5a3550'],
} as const;
export type Kraamwaar = keyof typeof KLEUR_VAN_KRAAM;

/** Een marktkoopman of marktkoopvrouw: warm gekleed voor buiten, met een schort dat bij de kraam past. */
export function marktUiterlijk(toeval: Toeval, waar: Kraamwaar = uit(toeval, ['groente', 'kaas', 'brood', 'stof'] as const)): Uiterlijk {
  const mens = iemand(toeval);
  const schort = uit(toeval, KLEUR_VAN_KRAAM[waar]);
  const boven = weeg(toeval, { trui: 5, coltrui: 3, hoodie: 3, overhemd: 2 });
  const warm = uit(toeval, ['#7a4a4f', '#33415c', '#8a7a66', '#4f5b52', '#a8683a', '#3f5f63'] as const);
  const metSjaal = boven !== 'coltrui' && mens.haar.soort !== 'hoofddoek' && toeval() < 0.35;
  const hoofd = PETTEN.includes(mens.haar.soort) ? weeg(toeval, { geen: 4, muts: 4, pet: 3 }) : 'geen';
  return {
    ...mens,
    kleding: {
      boven: { soort: boven, kleur: warm, patroon: boven === 'overhemd' ? 'ruit' : boven === 'hoodie' ? 'effen' : 'brei' },
      jas: { soort: 'schort', kleur: schort },
      onder: { soort: uit(toeval, ['jeans', 'recht'] as const), kleur: uit(toeval, ['#2a2d36', '#2f3f5c', '#4a4238'] as const) },
      schoenen: {
        soort: uit(toeval, ['enkellaarsjes', 'laarzen', 'sneakers'] as const),
        kleur: uit(toeval, ['#3a2a20', '#23252b'] as const),
      },
    },
    accessoires: {
      ...mens.accessoires,
      hoed: hoofd === 'geen' ? GEEN : { soort: hoofd, kleur: uit(toeval, ['#33415c', '#6b2f2a', '#4a4238'] as const) },
      sjaal: metSjaal ? uit(toeval, ['#b5552f', '#d9b24a', '#5b6470'] as const) : null,
    },
  };
}

/** Iemand die reizigers helpt bij de poortjes: donkerblauwe blazer met het logo op borst en mouwen, en iets geels om de hals. */
export function serviceUiterlijk(toeval: Toeval): Uiterlijk {
  const mens = iemand(toeval);
  return {
    ...mens,
    kleding: {
      boven: { soort: 'overhemd', kleur: '#e9edf3', patroon: 'effen' },
      jas: { soort: 'dienstblazer', kleur: '#17234a' },
      onder: { soort: 'recht', kleur: '#17234a' },
      schoenen: { soort: 'nette', kleur: '#1e1c20' },
    },
    accessoires: { ...mens.accessoires, das: { soort: mens.lijf.vorm > 0.5 ? 'sjaaltje' : 'stropdas', kleur: '#ffc917' } },
  };
}

/** Een fietsenmaker: zwart poloshirt, stevige broek en werkschoenen, naar een foto van Fiets & Service. */
export function fietsenmakerUiterlijk(toeval: Toeval): Uiterlijk {
  const mens = iemand(toeval);
  const bedekt = mens.haar.soort === 'hoofddoek';
  return {
    ...mens,
    kleding: {
      boven: { soort: bedekt ? 'overhemd' : 'overhemdkort', kleur: '#1b1c20', patroon: 'effen' },
      jas: { soort: 'geen', kleur: '#1b1c20' },
      onder: { soort: 'recht', kleur: '#30343c' },
      schoenen: { soort: 'enkellaarsjes', kleur: '#2a211b' },
    },
  };
}

const NACHTBLAUW = '#1c2436';

/** Een agent: elke keer iemand anders, in een donkerblauwe jas met een gele baan en het woord POLITIE. Zonder wapen. */
export function politieUiterlijk(toeval: Toeval): Uiterlijk {
  let mens = iemand(toeval);
  // Een pet past niet op elk kapsel.
  while (mens.lijf.leeftijd === 'oud' || !PETTEN.includes(mens.haar.soort)) mens = iemand(toeval);
  return {
    ...mens,
    kleding: {
      boven: { soort: 'shirt', kleur: NACHTBLAUW, patroon: 'effen' },
      jas: { soort: 'politie', kleur: NACHTBLAUW },
      onder: { soort: 'recht', kleur: NACHTBLAUW },
      schoenen: { soort: 'enkellaarsjes', kleur: '#17161a' },
    },
    accessoires: { ...mens.accessoires, hoed: { soort: 'pet', kleur: NACHTBLAUW } },
  };
}

/** Iemand van de reisinformatie: rode pet, lichtblauw overhemd met korte mouwen, rode das en een donker vest met een naamkaartje. */
export function reisinformatieUiterlijk(toeval: Toeval): Uiterlijk {
  const mens = iemand(toeval);
  const bedekt = mens.haar.soort === 'hoofddoek';
  return {
    ...mens,
    kleding: {
      boven: { soort: bedekt ? 'overhemd' : 'overhemdkort', kleur: '#a9cbe8', patroon: 'effen' },
      jas: { soort: 'dienstvest', kleur: '#1b2238' },
      onder: { soort: 'recht', kleur: '#1b2238' },
      schoenen: { soort: 'nette', kleur: '#1e1c20' },
    },
    accessoires: {
      ...mens.accessoires,
      hoed: bedekt ? GEEN : { soort: 'pet', kleur: ROOD },
      das: { soort: 'stropdas', kleur: ROOD },
    },
  };
}

const RUSTIG = ['#33415c', '#5b6470', '#6b7f73', '#7a4a4f', '#8a7a66', '#2f5d62'] as const;
const LICHT = ['#eef0ee', '#cfdbe6', '#e6d9c8', '#d8c3c4', '#c4cfc2'] as const;

/** Iemand achter de balie van de gemeente: nette kleren van thuis in rustige kleuren, met een klein naamkaartje. */
export function balieUiterlijk(toeval: Toeval): Uiterlijk {
  const mens = iemand(toeval);
  const jas = weeg(toeval, { geen: 4, vest: 3, blazer: 3 });
  const boven = weeg(toeval, jas === 'geen' ? { trui: 4, overhemd: 4, coltrui: 2 } : { overhemd: 5, coltrui: 2, trui: 1 });
  const donker = uit(toeval, RUSTIG);
  const wol = boven === 'trui' || boven === 'coltrui';
  return {
    ...mens,
    kleding: {
      boven: { soort: boven, kleur: jas === 'geen' && wol ? donker : uit(toeval, LICHT), patroon: wol ? 'brei' : 'effen' },
      jas: { soort: jas, kleur: donker },
      onder: { soort: uit(toeval, ['recht', 'recht', 'jeans'] as const), kleur: uit(toeval, ['#2a2d36', '#3a3f4b', '#4a4238'] as const) },
      schoenen: { soort: uit(toeval, ['nette', 'enkellaarsjes', 'sneakers'] as const), kleur: '#2b2628' },
    },
    accessoires: { ...mens.accessoires, das: { soort: 'naamkaartje', kleur: '#f1efe8' } },
  };
}

/** De stadsgids: een warme bordeauxrode blazer met een naamkaartje en een heuptas, zodat je die tussen de mensen terugvindt. */
export function gidsUiterlijk(toeval: Toeval): Uiterlijk {
  const mens = iemand(toeval);
  return {
    ...mens,
    // Een gewone haarkleur: naast deze jas moet het gezicht opvallen, niet het haar.
    haar: { ...mens.haar, kleur: '#5a3a22' },
    kleding: {
      boven: { soort: 'overhemd', kleur: '#f3efe4', patroon: 'effen' },
      jas: { soort: 'blazer', kleur: '#8c2239' },
      onder: { soort: 'recht', kleur: '#26304a' },
      schoenen: { soort: 'enkellaarsjes', kleur: '#4a2f1d' },
    },
    accessoires: { ...mens.accessoires, das: { soort: 'naamkaartje', kleur: '#f1efe8' }, tas: { soort: 'heuptas', kleur: '#4a2f1d' } },
  };
}
