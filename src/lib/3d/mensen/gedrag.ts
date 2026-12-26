import { ligtIn } from '../spoor/wereld';
import type { Punt } from '../spoor/spoorpad';
import { lengteas } from '../station/vorm';
import { magStaan, type Loopgebied } from '../lopen/loper';
import { kiesKarakter } from './bezetting';
import type { Karakter } from './gesprekken';

export interface Mens {
  x: number;
  z: number;
  hoek: number;
  pas: number;
  tempo: number;
  karakter: Karakter;
  /** Waar iemand heen loopt; null is stilstaan. */
  doel: Punt | null;
  /** Seconden tot iemand weer iets gaat doen. */
  wacht: number;
  /** Nummer van degene met wie iemand staat te praten. */
  maatje: number | null;
  /** Loopt iemand rond, of blijft die staan wachten? */
  loper: boolean;
  /** Net gebotst: even niet nog een keer. */
  geschrokken: number;
  /** Zit op een vaste plek en staat niet op. */
  zit: boolean;
}

const STAP_PER_M = 4.4;
const BOTS_M = 0.62;
const hoekNaar = (van: { x: number; z: number }, [x, z]: Punt) => Math.atan2(x - van.x, -(z - van.z));

/** Zoveel mensen staan bij jou in de buurt; de rest staat verspreid over het station. */
const DEEL_DICHTBIJ = 0.6;
const DICHTBIJ_M = 45;

/** Plek vlak bij een punt, op hetzelfde of een naastgelegen perron. */
function zoekPlekBij([x, z]: Punt, gebied: Loopgebied, toeval: () => number): { plek: Punt; perron: Punt[] } | null {
  for (let poging = 0; poging < 30; poging++) {
    const [hoek, ver] = [toeval() * Math.PI * 2, 3 + toeval() * DICHTBIJ_M];
    const plek: Punt = [x + Math.cos(hoek) * ver, z + Math.sin(hoek) * ver];
    const perron = gebied.perrons.find((vlak) => ligtIn(plek, vlak));
    if (perron && magStaan(plek[0], plek[1], gebied)) return { plek, perron };
  }
  return null;
}

/** Willekeurige plek waar je kunt staan op een perron; langere perrons krijgen meer mensen. */
function zoekPlek(gebied: Loopgebied, toeval: () => number, perron?: Punt[]): { plek: Punt; perron: Punt[] } | null {
  const lengtes = gebied.perrons.map((vlak) => lengteas(vlak).half);
  const totaal = lengtes.reduce((som, lengte) => som + lengte, 0);
  for (let poging = 0; poging < 25; poging++) {
    let rest = toeval() * totaal;
    const vlak = perron ?? gebied.perrons.find((_, i) => (rest -= lengtes[i]!) <= 0) ?? gebied.perrons[0];
    if (!vlak) return null;
    const { midden, richting: [rx, rz], half } = lengteas(vlak);
    // De meeste mensen staan rond het midden, waar de trap is.
    const [langs, dwars] = [(toeval() + toeval() - 1) * half, (toeval() - 0.5) * 14];
    const plek: Punt = [midden[0] + rx * langs - rz * dwars, midden[1] + rz * langs + rx * dwars];
    if (magStaan(plek[0], plek[1], gebied)) return { plek, perron: vlak };
  }
  return null;
}

function maakMens([x, z]: Punt, hoek: number, toeval: () => number, eigen: Partial<Mens> = {}): Mens {
  return {
    x, z, hoek, pas: toeval() * 6, tempo: 0, karakter: kiesKarakter(toeval), doel: null, wacht: toeval() * 6,
    maatje: null, loper: toeval() < 0.45, geschrokken: 0, zit: false, ...eigen,
  };
}

/** Verdeelt reizigers over stoelen; wie naast elkaar zit, praat soms met elkaar. */
export function zetOpStoelen(stoelen: readonly { x: number; z: number; hoek: number }[], aantal: number, toeval: () => number): Mens[] {
  const vrij = [...stoelen];
  const mensen = Array.from({ length: Math.min(aantal, vrij.length) }, () => {
    const { x, z, hoek } = vrij.splice(Math.floor(toeval() * vrij.length), 1)[0]!;
    return maakMens([x, z], hoek, toeval, { loper: false, zit: true });
  });
  mensen.forEach((mens, i) => {
    const naast = mensen.findIndex((ander, j) => j > i && ander.maatje === null && Math.hypot(ander.x - mens.x, ander.z - mens.z) < 0.6);
    if (mens.maatje === null && naast >= 0) [mens.maatje, mensen[naast]!.maatje] = [naast, i];
  });
  return mensen;
}

export function plaatsMensen(aantal: number, gebied: Loopgebied, toeval: () => number, bij?: Punt): Mens[] {
  const mensen: Mens[] = [];
  const maak = (plek: Punt, hoek: number, eigen?: Partial<Mens>) => maakMens(plek, hoek, toeval, eigen);
  while (mensen.length < aantal) {
    const dichtbij = bij && toeval() < DEEL_DICHTBIJ ? zoekPlekBij(bij, gebied, toeval) : null;
    const gevonden = dichtbij ?? zoekPlek(gebied, toeval);
    if (!gevonden) break;
    const { plek: [x, z], perron } = gevonden;
    const naast: Punt = [x + 0.85, z];
    if (toeval() < 0.18 && aantal - mensen.length >= 2 && magStaan(...naast, gebied)) {
      const i = mensen.length;
      mensen.push(maak([x, z], Math.PI / 2, { maatje: i + 1, loper: false }), maak(naast, -Math.PI / 2, { maatje: i, loper: false }));
      continue;
    }
    // Wie wacht, kijkt naar het spoor.
    const [rx, rz] = lengteas(perron).richting;
    mensen.push(maak([x, z], Math.atan2(rx, -rz) + (toeval() < 0.5 ? 1 : -1) * Math.PI / 2 + (toeval() - 0.5) * 0.9));
  }
  return mensen;
}

function loopVerder(mens: Mens, sec: number, gebied: Loopgebied, toeval: () => number) {
  if (!mens.doel) {
    mens.tempo = 0;
    mens.wacht -= sec;
    if (!mens.loper || mens.wacht > 0) return;
    const perron = gebied.perrons.find((vlak) => ligtIn([mens.x, mens.z], vlak));
    mens.doel = zoekPlek(gebied, toeval, perron)?.plek ?? null;
    return;
  }
  const [dx, dz] = [mens.doel[0] - mens.x, mens.doel[1] - mens.z];
  const snelheid = mens.karakter === 'gehaast' ? 2.1 : mens.karakter === 'dromerig' ? 0.9 : 1.35;
  const [afstand, stap] = [Math.hypot(dx, dz), snelheid * sec];
  const [x, z] = [mens.x + (dx / afstand) * stap, mens.z + (dz / afstand) * stap];
  if (afstand <= stap || !magStaan(x, z, gebied)) {
    mens.doel = null;
    mens.wacht = 3 + toeval() * 12;
    return;
  }
  Object.assign(mens, { x, z, tempo: snelheid / 1.4, pas: mens.pas + stap * STAP_PER_M, hoek: hoekNaar(mens, mens.doel) });
}

/** Zet iedereen een stap verder. Geeft het nummer van wie je omverloopt, of null. */
export function beweegMensen(
  mensen: Mens[], sec: number, gebied: Loopgebied, speler: { x: number; z: number } | null, toeval: () => number,
): number | null {
  let geraakt: number | null = null;
  mensen.forEach((mens, i) => {
    mens.geschrokken = Math.max(0, mens.geschrokken - sec);
    if (mens.geschrokken === 0) loopVerder(mens, sec, gebied, toeval);
    if (!speler || mens.zit) return;
    const [dx, dz] = [mens.x - speler.x, mens.z - speler.z];
    const afstand = Math.hypot(dx, dz);
    if (afstand >= BOTS_M) return;
    if (mens.geschrokken === 0) geraakt = i;
    // Opzij stappen en je aankijken; naast het perron stappen doet niemand.
    const duw = (BOTS_M - afstand) / Math.max(afstand, 0.05);
    const [x, z] = [mens.x + dx * duw, mens.z + dz * duw];
    if (magStaan(x, z, gebied)) Object.assign(mens, { x, z });
    Object.assign(mens, { doel: null, tempo: 0, geschrokken: 3, wacht: 2, hoek: hoekNaar(mens, [speler.x, speler.z]) });
  });
  return geraakt;
}
