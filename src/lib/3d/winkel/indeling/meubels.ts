import type { Schapsoort } from '@/lib/winkel/producten';
import { NAAR_ACHTER, NAAR_LINKS, NAAR_RECHTS, NAAR_VOREN } from './stelsel';
import type { Meubel, Meubelsoort, Sluis, Winkelmaat } from './typen';

export const DEUR_M = 0.7;
const [KOELING, SCHAP] = [{ diep: 0.72, hoog: 2.15 }, { diep: 0.42, hoog: 2 }];
const LAGE_KASSA = { diep: 0.5, hoog: 1.5 };
const GONDEL = { diep: 0.36, hoog: 1.35 };
const ZELFSCAN_M = 0.92;
const HOEK_M = 0.06;
const BAK = { diep: 0.36, hoog: 1.05 };
const BAK_M = 0.42;
const BAR = { diep: 0.4, hoog: 1.02 };
const SERVIES = { diep: 0.45, hoog: 0.95 };
export const SLUIS_DIEP = 1.3;

interface Opstelling {
  meubels: Meubel[];
  sluis: Sluis | null;
}

/** Nummert meubels, zodat elk ding een vaste naam heeft. */
class Zetter {
  readonly meubels: Meubel[] = [];
  private readonly half: number;
  private readonly maat: Winkelmaat;

  constructor(maat: Winkelmaat) {
    this.maat = maat;
    this.half = maat.breed / 2;
  }

  zet(soort: Meubelsoort, plek: Pick<Meubel, 'x' | 'z' | 'hoek' | 'breed' | 'diep' | 'hoog'>, inhoud?: readonly Schapsoort[]) {
    if (plek.breed < 0.3) return;
    this.meubels.push({ id: `${soort}-${this.meubels.length}`, soort, ...plek, ...(inhoud && { inhoud }) });
  }

  /** Tegen de achterwand, tussen twee plekken op x. */
  achter(soort: Meubelsoort, van: number, tot: number, maat: { diep: number; hoog: number }, inhoud?: readonly Schapsoort[]) {
    this.zet(soort, { x: (van + tot) / 2, z: -this.maat.diep + HOEK_M, hoek: NAAR_VOREN, breed: tot - van, ...maat }, inhoud);
  }

  /** Tegen een zijwand; `van` en `tot` zijn meters vanaf de voorkant. */
  opzij(kant: -1 | 1, soort: Meubelsoort, van: number, tot: number, maat: { diep: number; hoog: number }, inhoud?: readonly Schapsoort[]) {
    const hoek = kant < 0 ? NAAR_RECHTS : NAAR_LINKS;
    this.zet(soort, { x: kant * (this.half - HOEK_M), z: -(van + tot) / 2, hoek, breed: tot - van, ...maat }, inhoud);
  }

  /** Met de rug naar de etalage. */
  voor(soort: Meubelsoort, van: number, tot: number, maat: { diep: number; hoog: number }, inhoud?: readonly Schapsoort[]) {
    this.zet(soort, { x: (van + tot) / 2, z: -0.14, hoek: NAAR_ACHTER, breed: tot - van, ...maat }, inhoud);
  }

  /** Twee lage schappen met de ruggen tegen elkaar. */
  gondels(eerste: number, links: number, rechts: number, inhoud: readonly (readonly Schapsoort[])[]) {
    const laatste = this.maat.diep - KOELING.diep - 1.15 - GONDEL.diep;
    let beurt = 0;
    for (let z = eerste; z <= laatste; z += 2.4) {
      const aantal = Math.max(1, Math.round((rechts - links) / 4.2));
      const vak = (rechts - links + 1.3) / aantal;
      for (let i = 0; i < aantal; i++) {
        const plek = { x: links + vak * i + (vak - 1.3) / 2, z: -z, breed: vak - 1.3, ...GONDEL };
        this.zet('schap', { ...plek, hoek: NAAR_VOREN }, inhoud[beurt++ % inhoud.length]);
        this.zet('schap', { ...plek, hoek: NAAR_ACHTER }, inhoud[beurt++ % inhoud.length]);
      }
    }
  }
}

/** De rug van de winkel: koelingen in het midden, met schappen in wat overblijft. */
function koelwand(zetter: Zetter, { breed }: Winkelmaat, meest: number, soorten: readonly Schapsoort[]) {
  const half = breed / 2 - HOEK_M;
  const aantal = Math.min(meest, Math.floor((half * 2) / DEUR_M));
  const over = half - (aantal * DEUR_M) / 2;
  const naast = over >= 0.7 ? over : 0;
  const [van, tot] = [-half + over, half - over];
  if (naast) zetter.achter('schap', -half, van - 0.03, SCHAP, ['brood', 'fruit']);
  const delen = soorten.length === 1 || aantal < 2 ? [aantal] : [Math.ceil(aantal / 2), Math.floor(aantal / 2)];
  let x = van;
  delen.forEach((deuren, i) => {
    zetter.achter('koeling', x, x + deuren * DEUR_M, KOELING, delen.length === 1 ? soorten : [soorten[i]!]);
    x += deuren * DEUR_M;
  });
  if (naast) zetter.achter('schap', tot + 0.03, half, SCHAP, ['snack']);
}

function supermarkt(maat: Winkelmaat): Opstelling {
  const { breed, diep } = maat;
  const zetter = new Zetter(maat);
  const rand = breed / 2;
  const half = Math.min(breed * 0.3, 2.5);
  const poort = Math.min(1.1, half - 0.12);
  // In een heel klein winkeltje is er geen plek voor poortjes; daar let het personeel op.
  const past = breed >= 4.6 && diep >= 4.6;
  const sluis: Sluis | null = past ? { half, z: -SLUIS_DIEP, ingang: [-half / 2, poort], uitgang: [half / 2, poort] } : null;
  const naast = rand - half - 0.15;
  const achter = diep - KOELING.diep - 0.35;
  koelwand(zetter, maat, 10, ['vers', 'drinken']);

  // Rechts van de uitgang de kassa's, tegen de etalage als daar plek is en anders langs de wand.
  let rechtsVrij = 0.9;
  if (naast >= ZELFSCAN_M * 1.8) {
    const aantal = Math.min(4, Math.floor(naast / ZELFSCAN_M));
    for (let i = 0; i < aantal; i++) zetter.voor('zelfscan', half + 0.15 + i * ZELFSCAN_M, half + 0.09 + (i + 1) * ZELFSCAN_M, LAGE_KASSA);
  } else {
    const aantal = diep > 5 ? 2 : 1;
    // Naast de poortjes alleen als er achter de voorste klant nog iemand langs kan.
    const begin = past && naast < 1.7 ? SLUIS_DIEP + 0.1 : 0.4;
    for (let i = 0; i < aantal; i++) {
      zetter.opzij(1, 'zelfscan', begin + i * ZELFSCAN_M, begin + (i + 1) * ZELFSCAN_M - 0.06, LAGE_KASSA);
    }
    rechtsVrij = begin + aantal * ZELFSCAN_M + 0.1;
  }
  if (achter - rechtsVrij > 1.4) {
    zetter.opzij(1, 'bak', rechtsVrij, rechtsVrij + BAK_M, BAK);
    rechtsVrij += BAK_M + 0.06;
  }
  const rek = achter - rechtsVrij > 2 ? 1.2 : 0;
  if (achter - rechtsVrij > 0.8) zetter.opzij(1, 'schap', rechtsVrij + rek, achter, SCHAP, ['snack']);
  if (rek) zetter.opzij(1, 'rek', rechtsVrij, rechtsVrij + rek - 0.03, SCHAP, ['lezen']);

  // Links van de ingang mandjes, fruit en koffie.
  const linksVrij = naast >= 1.2 ? 0.9 : past ? SLUIS_DIEP + 0.2 : 0.4;
  if (naast >= 1.2) {
    zetter.voor('mandjes', -half - 0.65, -half - 0.15, { diep: 0.4, hoog: 0.9 });
    if (naast > 1.7) zetter.voor('fruit', Math.max(-rand + 0.75, -half - 3.1), -half - 0.8, { diep: 0.6, hoog: 0.95 }, ['fruit']);
  } else zetter.opzij(-1, 'mandjes', linksVrij, linksVrij + 0.5, { diep: 0.4, hoog: 0.9 });
  const koffie = linksVrij + (naast >= 1.2 ? 0 : 0.6);
  zetter.opzij(-1, 'koffie', koffie, koffie + 1.05, { diep: 0.6, hoog: 2.1 });
  if (achter - koffie > 1.9) zetter.opzij(-1, 'schap', koffie + 1.1, achter, SCHAP, ['brood', 'fruit', 'snack']);
  const midden: Schapsoort[][] = [['snack'], ['snack', 'fruit'], ['snack', 'brood'], ['snack']];
  if (breed >= 5.2) zetter.gondels(diep >= 6.4 ? 4 : 3.4, -rand + 1.75, rand - 1.75, midden);
  return { meubels: zetter.meubels, sluis };
}

interface Assortiment {
  wand: readonly Schapsoort[];
  midden: readonly Schapsoort[];
  deuren: number;
}

/** Kiosk en gewone winkel: rondom schappen en rechts een toonbank met iemand erachter. */
function buurtwinkel(maat: Winkelmaat, { wand, midden, deuren }: Assortiment): Opstelling {
  const { breed, diep } = maat;
  const zetter = new Zetter(maat);
  koelwand(zetter, maat, Math.min(deuren, Math.floor((breed - 1.6) / DEUR_M)), ['drinken']);
  const achter = diep - KOELING.diep - 0.35;
  zetter.opzij(-1, maat.soort === 'kiosk' ? 'rek' : 'schap', 0.5, achter, SCHAP, wand);
  zetter.opzij(-1, 'bak', 0.05, 0.05 + BAK_M, BAK);
  const lang = Math.min(3, diep - 2.6);
  const toonbank = { x: breed / 2 - 1.45, z: -(0.75 + lang / 2), hoek: NAAR_LINKS, breed: lang, diep: 0.6, hoog: 1 };
  zetter.zet('toonbank', toonbank, ['snack']);
  zetter.opzij(1, 'achterwand', 0.7, 0.8 + lang, { diep: 0.32, hoog: 2.1 }, wand.slice(0, 1));
  if (breed >= 6) zetter.gondels(diep >= 6 ? 3.1 : 2.6, -breed / 2 + 1.8, breed / 2 - 3.1, [midden, midden]);
  return { meubels: zetter.meubels, sluis: null };
}

interface Tafelruimte {
  /** Zo ver achter het raam staat links de eerste rij. */
  links: number;
  /** Afstand van de rechterwand tot het midden van de eerste tafel. */
  rechts: number;
  /** Vanaf hier staat links de koeling. */
  koelte: number;
}

/** Rijen tafeltjes links en rechts; in het midden loop je door naar de toonbank. */
function zetTafels(zetter: Zetter, { breed, diep }: Winkelmaat, { links, rechts, koelte }: Tafelruimte) {
  const achterste = diep - 3;
  for (const kant of [-1, 1]) {
    for (let z = kant < 0 ? links : 1.35; z <= achterste; z += 1.5) {
      const wand = kant > 0 ? rechts : z + 0.6 > koelte ? 1.95 : 1;
      for (let x = breed / 2 - wand; x > 0.95; x -= 1.9) {
        zetter.zet('tafel', { x: kant * x, z: -z, hoek: NAAR_VOREN, breed: 0.65, diep: 0.65, hoog: 0.74 });
      }
    }
  }
}

/** Koffiezaak en bakker: toonbank achterin, tafeltjes ervoor. */
function bediening(maat: Winkelmaat): Opstelling {
  const { breed, diep, soort } = maat;
  const zetter = new Zetter(maat);
  const [balie, half] = [Math.min(breed - 2, 5.6), breed / 2];
  const z = -diep + 1.35;
  const vitrine = soort === 'bakker' ? balie * 0.62 : balie * 0.32;
  const vanaf = -balie / 2;
  zetter.zet('vitrine', { x: vanaf + vitrine / 2, z, hoek: NAAR_VOREN, breed: vitrine, diep: 0.7, hoog: 1.3 }, ['brood']);
  zetter.zet('toonbank', { x: (vanaf + vitrine + balie / 2) / 2, z, hoek: NAAR_VOREN, breed: balie - vitrine, diep: 0.7, hoog: 1.02 });
  zetter.achter('achterwand', -balie / 2, balie / 2, { diep: 0.36, hoog: 2.2 }, soort === 'bakker' ? ['brood'] : undefined);
  const deuren = Math.min(2, Math.floor((diep - 2.6) / DEUR_M));
  if (deuren > 0) zetter.opzij(-1, 'koeling', diep - 2 - deuren * DEUR_M, diep - 2, KOELING, ['drinken']);
  zetter.opzij(1, 'bak', 0.1, 0.1 + BAK_M, BAK);
  // Links een lange bar aan het raam met krukken, rechts een plek voor suiker en deksels.
  const bar = half >= 3.4;
  if (bar) zetter.voor('bar', -half + 0.25, -Math.max(1.6, half - 4.4), BAR);
  const servies = breed >= 5.6 && diep >= 5;
  if (servies) zetter.opzij(1, 'servies', 0.72, 1.62, SERVIES);
  zetTafels(zetter, maat, { links: bar ? 2.3 : 1.35, rechts: servies ? 1.65 : 1, koelte: diep - 2 - deuren * DEUR_M });
  return { meubels: zetter.meubels, sluis: null };
}

function automatiek(maat: Winkelmaat): Opstelling {
  const zetter = new Zetter(maat);
  const diep = Math.min(maat.diep - 0.1, 0.9);
  const hoog = Math.min(maat.hoog - 0.1, 2.7);
  zetter.zet('luikwand', { x: 0, z: -0.35 - diep, hoek: NAAR_VOREN, breed: maat.breed - 0.2, diep, hoog }, ['luik']);
  return { meubels: zetter.meubels, sluis: null };
}

export function zetMeubels(maat: Winkelmaat): Opstelling {
  switch (maat.soort) {
    case 'supermarkt': return supermarkt(maat);
    case 'kiosk': return buurtwinkel(maat, { wand: ['lezen', 'snack'], midden: ['snack'], deuren: 5 });
    case 'winkel': return buurtwinkel(maat, { wand: ['cadeau', 'lezen'], midden: ['cadeau'], deuren: 2 });
    case 'snacks': return automatiek(maat);
    default: return bediening(maat);
  }
}
