import { type Houding, isKeurmeester } from './status.ts';

export interface Plek {
  x: number;
  y: number;
}
/** `thuis`: aan het eigen bureau; daar hangt het naambord al. */
export interface Standplaats extends Plek {
  zit: boolean;
  thuis: boolean;
}
export interface Vlak extends Plek {
  b: number;
  h: number;
}

/** Waar alles staat. Op een telefoon is de kamer een poppenhuis met twee verdiepingen, op een breed scherm één zaal. */
export interface Indeling {
  vorm: 'staand' | 'liggend';
  breedte: number;
  hoogte: number;
  letter: { groot: number; klein: number };
  raam: number;
  bord: Vlak;
  klok: Plek;
  deur: Plek;
  /** Hier levert de koerier het nieuws af. */
  post: Plek;
  /** Wand en vloer per verdieping, van boven naar beneden. */
  verdiepingen: { wand: number; vloer: number; einde: number }[];
  kast: Plek & { kolommen: number; rijen: number; breed: number; hoog: number };
  bureaus: Record<string, Plek>;
  bureaubreedte: number;
  /** Het midden van elke keurtafel; leeg als er geen keurmeesters zijn. */
  keurtafels: Plek[];
  /** De kast met computers, met het midden van de voet op deze plek. */
  computers: Plek & { kolommen: number; rijen: number; vak: number };
  kleed: Plek & { rx: number; ry: number };
  tafel: Plek;
  bank: Plek;
  koffie: Plek;
  stoel: Plek;
  kat: Plek;
  trap?: { x: number; boven: number; onder: number };
  /** Vrije vloer voor de kast, waar rommel ligt. */
  rommel: Vlak;
}

const KAST_RAND = 10;
export const SCRUMMASTER = 'Scrummaster';
/** Zoveel lager begint de vloer of het eerste bureau als er een lessenaar bij staat. */
const LESSENAAR = 130;
const COMPUTERKAST = 270;
/** Hoogte van één plank met computers. */
export const COMPUTERRIJ = 222;
const COMPUTERBREEDTE = 1020;
/** Hoogte van de kop van het vertrekbord, en van elke regel. */
export const BORDKOP = 180;
export const bordregel = (vorm: Indeling['vorm']) => (vorm === 'staand' ? 78 : 48);
/** De strook onder de regels die zegt hoeveel er nog volgen. */
export const BORDVOET = 76;
/** Zoveel regels van het bord zijn tegelijk te zien. De halve regel laat zien dat er meer is. */
export const BORDREGELS = 8;
const bordhoogte = (vorm: Indeling['vorm'], rijen: number) => BORDKOP + (rijen + 0.5) * bordregel(vorm) + BORDVOET - 16;

/** Tot vijf computers passen naast elkaar. Daarna maakt een smal scherm bredere vakken, met meer planken. */
function planken(aantal: number, kolommen: number) {
  const naast = aantal <= 5 ? Math.max(4, aantal) : kolommen;
  return { kolommen: naast, rijen: Math.ceil(aantal / naast), vak: COMPUTERBREEDTE / naast };
}

const kastMaat = (aantal: number, kolommen: number, breed: number, hoog: number) => ({
  kolommen,
  rijen: Math.ceil(aantal / kolommen),
  breed,
  hoog,
});

function zetBureaus(rollen: string[], start: Plek, kolommen: number, stap: Plek): Record<string, Plek> {
  return Object.fromEntries(
    rollen.map((rol, i) => [rol, { x: start.x + (i % kolommen) * stap.x, y: start.y + Math.floor(i / kolommen) * stap.y }]),
  );
}

/** De bouwers krijgen een eigen bureau; de keurmeesters schuiven samen aan bij een lange tafel daaronder. */
function verdeelPlekken(rollen: string[], start: Plek, kolommen: number, stap: Plek, keur: { stap: number; plaatsen: number }) {
  const bouwers = rollen.filter((rol) => !isKeurmeester(rol) && rol !== SCRUMMASTER);
  const keurders = rollen.filter(isKeurmeester);
  const y = start.y + Math.ceil(bouwers.length / kolommen) * stap.y + 30;
  const tafels = Math.ceil(keurders.length / keur.plaatsen);
  return {
    bureaus: {
      ...zetBureaus(bouwers, start, kolommen, stap),
      ...zetBureaus(keurders, { x: start.x, y }, keur.plaatsen, { x: keur.stap, y: stap.y }),
    },
    keurtafels: Array.from({ length: tafels }, (_, i) => ({ x: start.x + ((keur.plaatsen - 1) * keur.stap) / 2, y: y + i * stap.y })),
    /** Hoogte van alle rijen samen. */
    hoog: y - 30 - start.y + (tafels ? tafels * stap.y + 30 : 0),
  };
}

/** De scrummaster staat aan een lessenaar bij het bord, als die er is. */
const metLessenaar = (rollen: string[], bureaus: Record<string, Plek>, plek: Plek) =>
  rollen.includes(SCRUMMASTER) ? { ...bureaus, [SCRUMMASTER]: plek } : bureaus;

function staand(rollen: string[], laatjes: number, aantal: number, rijen: number): Indeling {
  const rek = planken(aantal, 4);
  const hoger = (rek.rijen - 1) * COMPUTERRIJ;
  const bord = { x: 40, y: 282, b: 1000, h: bordhoogte('staand', rijen) };
  const extra = rollen.includes(SCRUMMASTER) ? LESSENAAR : 0;
  const start = extra + COMPUTERKAST + hoger;
  // Onder het bord is ruimte voor de deur en de lessenaar.
  const vloer = bord.y + bord.h + 255;
  const { hoog, keurtafels, bureaus } = verdeelPlekken(
    rollen,
    { x: 182, y: vloer + 262 + start },
    2,
    { x: 530, y: 310 },
    { stap: 344, plaatsen: 3 },
  );
  const einde = vloer + 60 + start + hoog;
  const kast = { x: 26, y: einde + 90, ...kastMaat(laatjes, 3, 296, 128) };
  const beneden = kast.y + kast.rijen * kast.hoog + KAST_RAND * 2 + 36;
  const hoogte = beneden + 960;
  return {
    vorm: 'staand',
    breedte: 1080,
    hoogte,
    letter: { groot: 34, klein: 41 },
    raam: 250,
    bord,
    klok: { x: 750, y: vloer - 130 },
    deur: { x: 962, y: vloer },
    post: extra ? { x: 190, y: vloer + 124 } : { x: 447, y: vloer + 210 + start },
    verdiepingen: [
      { wand: 250, vloer, einde },
      { wand: einde + 40, vloer: beneden, einde: hoogte },
    ],
    kast,
    computers: { x: 540, y: vloer + 256 + extra + hoger, ...rek },
    bureaus: metLessenaar(rollen, bureaus, { x: 540, y: vloer + 104 }),
    keurtafels,
    bureaubreedte: 322,
    kleed: { x: 540, y: beneden + 700, rx: 490, ry: 200 },
    tafel: { x: 540, y: beneden + 750 },
    bank: { x: 230, y: beneden + 430 },
    koffie: { x: 830, y: beneden + 350 },
    stoel: { x: 950, y: beneden + 880 },
    kat: { x: 190, y: beneden + 890 },
    trap: { x: 1002, boven: einde - 6, onder: beneden + 70 },
    rommel: { x: 70, y: beneden + 50, b: 840, h: 100 },
  };
}

function liggend(rollen: string[], laatjes: number, aantal: number, rijen: number): Indeling {
  const rek = planken(aantal, 5);
  const hoger = (rek.rijen - 1) * COMPUTERRIJ;
  const kast = { x: 40, y: 236, ...kastMaat(laatjes, 5, 204, 90) };
  const bord = { x: 1130, y: 226, b: 860, h: bordhoogte('liggend', rijen) };
  const vloer = Math.max(kast.y + kast.rijen * kast.hoog + KAST_RAND * 2 + 30, bord.y + bord.h + 44);
  // Met een groot team wordt de zaal breder; dan blijven twee rijen bureaus samen in beeld.
  const kolommen = rollen.length > 8 ? 5 : 4;
  const breedte = 2400 + (kolommen - 4) * 316;
  const extra = rollen.includes(SCRUMMASTER) ? LESSENAAR : 0;
  const { hoog, keurtafels, bureaus } = verdeelPlekken(
    rollen,
    { x: 1244, y: vloer + 196 + extra },
    kolommen,
    { x: 316, y: 290 },
    { stap: 316, plaatsen: 4 },
  );
  const hoogte = Math.max(vloer + 940 + hoger, vloer + extra + hoog - 40);
  return {
    vorm: 'liggend',
    breedte,
    hoogte,
    letter: { groot: 26, klein: 26 },
    raam: 196,
    bord,
    klok: { x: breedte - 240, y: 310 },
    deur: { x: breedte - 70, y: vloer },
    post: { x: 1060, y: vloer + 340 },
    verdiepingen: [{ wand: 196, vloer, einde: hoogte }],
    kast,
    computers: { x: 600, y: vloer + 890 + hoger, ...rek },
    bureaus: metLessenaar(rollen, bureaus, { x: 2130, y: vloer + 44 }),
    keurtafels,
    bureaubreedte: 226,
    kleed: { x: 600, y: vloer + 440, rx: 470, ry: 160 },
    tafel: { x: 600, y: vloer + 480 },
    bank: { x: 220, y: vloer + 300 },
    koffie: { x: 890, y: vloer + 250 },
    stoel: { x: 1030, y: vloer + 540 },
    kat: { x: 170, y: vloer + 570 },
    rommel: { x: 60, y: vloer + 36, b: 960, h: 60 },
  };
}

export const maakIndeling = (vorm: Indeling['vorm'], rollen: string[], laatjes: number, computers = 1, bordrijen = BORDREGELS) =>
  (vorm === 'staand' ? staand : liggend)(rollen, laatjes, computers, Math.min(bordrijen, Math.max(4, rollen.length)));

export function laatjePlek({ kast }: Indeling, nummer: number): Plek {
  return {
    x: kast.x + KAST_RAND + (nummer % kast.kolommen) * kast.breed,
    y: kast.y + KAST_RAND + Math.floor(nummer / kast.kolommen) * kast.hoog,
  };
}

const TAFEL: Plek[] = [
  { x: 0, y: -100 },
  { x: -260, y: -40 },
  { x: 260, y: -40 },
];
const KOFFIE: Plek[] = [
  { x: 0, y: 55 },
  { x: -150, y: 55 },
  { x: 150, y: 55 },
  { x: -300, y: 55 },
  { x: 75, y: 295 },
  { x: -75, y: 295 },
  { x: -225, y: 295 },
  { x: -375, y: 295 },
];
const BANK: Plek[] = [
  { x: 0, y: -12 },
  { x: -95, y: -12 },
  { x: 95, y: -12 },
];

const bij = (midden: Plek, plek: Plek): Plek => ({ x: midden.x + plek.x, y: midden.y + plek.y });

/** Waar iemand hoort te zijn. `rang` telt wie er eerder op dezelfde soort plek staat. */
export function plekVoor(indeling: Indeling, rol: string, houding: Houding, rang: number, laatje: number): Standplaats {
  const bureau = indeling.bureaus[rol] ?? { x: indeling.tafel.x, y: indeling.tafel.y - 60 };
  switch (houding) {
    case 'overlegt':
      return { ...bij(indeling.tafel, TAFEL[rang % TAFEL.length]!), zit: false, thuis: false };
    case 'wacht':
      return { ...bij(indeling.bank, BANK[rang % BANK.length]!), zit: true, thuis: false };
    case 'koffie':
      return { ...bij(indeling.koffie, KOFFIE[rang % KOFFIE.length]!), zit: false, thuis: false };
    case 'bewaart': {
      const { x } = laatjePlek(indeling, Math.max(0, laatje));
      return { x: x + indeling.kast.breed / 2, y: indeling.verdiepingen.at(-1)!.vloer + 90 + (rang % 2) * 60, zit: false, thuis: false };
    }
    case 'bezorgt':
      return { ...indeling.post, zit: false, thuis: false };
    case 'onderweg':
      return { x: indeling.deur.x, y: indeling.deur.y + 34, zit: false, thuis: false };
    default:
      return { x: bureau.x, y: bureau.y - 34, zit: false, thuis: rol in indeling.bureaus };
  }
}

/** Looproute; tussen twee verdiepingen gaat die altijd over de trap. */
export function route({ trap, verdiepingen }: Indeling, van: Plek, naar: Plek): Plek[] {
  if (!trap) return [van, naar];
  const grens = verdiepingen[0]!.einde + 20;
  if (van.y < grens === naar.y < grens) return [van, naar];
  const [boven, onder] = [
    { x: trap.x, y: trap.boven },
    { x: trap.x, y: trap.onder },
  ];
  return van.y < grens ? [van, boven, onder, naar] : [van, onder, boven, naar];
}
