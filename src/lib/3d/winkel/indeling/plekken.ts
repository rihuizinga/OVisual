import type { Winkelplekken } from '@/lib/winkel/mensen/stap';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Stand } from '../../wereld/typen';
import { heeftKaart } from './kiosk';
import { plekkenVoorLuik } from './perronkiosk';
import { zoekScanners } from './scanners';
import { inWinkel, NAAR_VOREN, staVoor } from './stelsel';
import { isMuur, staJeBuiten, type Meubel, type Sluis, type Vakplek, type Winkelmaat } from './typen';

const STAP_M = 0.1;
const RUIM_M = 0.34;
/** Iets ruimer dan een rolstoel breed is, zodat iedereen de plek ook echt haalt. */
const VRIJ_M = 0.54;
/** Zo ver mag je opschuiven, en in zoveel richtingen kijken we. */
const [VER_WEG_M, RONDOM] = [1, 16];
const [IN_DE_RIJ_M, VAN_SCHAP_M] = [0.68, 0.5];
const MEEST_IN_DE_RIJ = 6;
/** Is de rij korter, dan mag hij ook langs een schap staan. */
const KORT = 3;
/** De rij houdt de deur vrij voor wie erin of eruit wil. */
const VAN_DEUR_M = 1.6;

type Blok = readonly [x0: number, x1: number, z0: number, z1: number];

const ver = ([ax, az]: Punt, [bx, bz]: Punt) => Math.sqrt((ax - bx) ** 2 + (az - bz) ** 2);
const punt = ({ x, z }: Stand): Punt => [x, z];
const stand = ([x, z]: Punt, hoek: number): Stand => ({ x, y: 0, z, hoek });
const naar = ([ax, az]: Punt, [bx, bz]: Punt) => Math.atan2(bx - ax, -(bz - az));

/** Van een blokje dat recht staat naar jou toe; alles in een winkel staat recht. */
const vanBlok = ([x0, x1, z0, z1]: Blok, [x, z]: Punt): Punt =>
  [x - Math.max(x0, Math.min(x1, x)), z - Math.max(z0, Math.min(z1, z))];

function maakBlok({ vlak }: Hindernis): Blok {
  const [xs, zs] = [vlak.map(([a]) => a), vlak.map(([, b]) => b)];
  return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
}

/** De dichtstbijzijnde plek met genoeg ruimte, in steeds grotere rondjes. */
function zoekRuimte([x, z]: Punt, past: (plek: Punt) => boolean): Punt | null {
  for (let straal = 0; straal <= VER_WEG_M; straal += STAP_M / 2) {
    for (let i = 0; i < RONDOM; i++) {
      const hoek = (i / RONDOM) * Math.PI * 2;
      const plek: Punt = [x + Math.cos(hoek) * straal, z + Math.sin(hoek) * straal];
      if (past(plek)) return plek;
    }
  }
  return null;
}

/** Schuift een staplek net zover op dat je er echt past, bijvoorbeeld in een hoek tussen twee schappen. */
export function maakVrij({ breed, diep }: Winkelmaat, hindernissen: readonly Hindernis[]) {
  const rand = breed / 2 - VRIJ_M;
  const blokken = hindernissen.map(maakBlok);
  const past = ([x, z]: Punt) => Math.abs(x) <= rand + 0.001 && z >= -diep + VRIJ_M - 0.001
    && blokken.every((blok) => Math.hypot(...vanBlok(blok, [x, z])) >= VRIJ_M - 0.001);
  return (sta: Stand): Stand => {
    let [x, z] = punt(sta);
    for (let keer = 0; keer < 6; keer++) {
      for (const blok of blokken) {
        const [dx, dz] = vanBlok(blok, [x, z]);
        const lengte = Math.hypot(dx, dz);
        if (lengte < 0.01 || lengte >= VRIJ_M) continue;
        [x, z] = [x + dx * (VRIJ_M / lengte - 1), z + dz * (VRIJ_M / lengte - 1)];
      }
      [x, z] = [Math.max(-rand, Math.min(rand, x)), Math.max(-diep + VRIJ_M, z)];
    }
    // Duwen twee schappen je heen en weer, dan is een stap verderop beter.
    [x, z] = zoekRuimte([x, z], past) ?? [x, z];
    return { ...sta, x, z };
  };
}

interface Opzet {
  maat: Winkelmaat;
  meubels: readonly Meubel[];
  sluis: Sluis | null;
  vakken: readonly Vakplek[];
  hindernissen: readonly Hindernis[];
}

/** Alle plekken waar iemand vrij kan staan. */
function vrijeVloer({ maat: { breed, diep }, sluis, hindernissen }: Opzet): Punt[] {
  const vrij: Punt[] = [];
  const voor = sluis ? sluis.z - 0.6 : -0.5;
  const blokken = hindernissen.map(maakBlok);
  const past = (plek: Punt) => blokken.every((blok) => {
    const [dx, dz] = vanBlok(blok, plek);
    return dx * dx + dz * dz >= RUIM_M * RUIM_M;
  });
  for (let x = -breed / 2 + RUIM_M; x <= breed / 2 - RUIM_M; x += STAP_M) {
    for (let z = voor; z >= -diep + RUIM_M; z -= STAP_M) {
      if (past([x, z])) vrij.push([x, z]);
    }
  }
  return vrij;
}

function dichtst(lijst: readonly Punt[], bij: Punt): Punt | null {
  let [beste, kleinst]: [Punt | null, number] = [null, Infinity];
  for (const p of lijst) {
    const nu = ver(p, bij);
    if (nu < kleinst) [beste, kleinst] = [p, nu];
  }
  return beste;
}

/** Een slang van plekken achter elkaar, zo recht als het kan. */
function maakRij(vrij: readonly Punt[], begin: Punt, van: Punt): Punt[] {
  const eerste = dichtst(vrij, begin);
  if (!eerste) return [];
  const rij = [eerste];
  let vorige = van;
  while (rij.length < MEEST_IN_DE_RIJ) {
    const laatste = rij.at(-1)!;
    const recht: Punt = [laatste[0] * 2 - vorige[0], laatste[1] * 2 - vorige[1]];
    const lang = ver(recht, laatste) || 1;
    const doel: Punt = [
      laatste[0] + ((recht[0] - laatste[0]) / lang) * IN_DE_RIJ_M, laatste[1] + ((recht[1] - laatste[1]) / lang) * IN_DE_RIJ_M,
    ];
    const kan = vrij.filter((p) => ver(p, laatste) <= IN_DE_RIJ_M + 0.16 && rij.every((ander) => ver(p, ander) >= IN_DE_RIJ_M - 0.04));
    const volgende = dichtst(kan, doel);
    if (!volgende) break;
    vorige = laatste;
    rij.push(volgende);
  }
  return rij;
}

/** Zelfscankassa's, of de plek aan de toonbank waar je betaalt. */
function kassaplekken(meubels: readonly Meubel[]) {
  const zelf = meubels.filter(({ soort }) => soort === 'zelfscan');
  if (zelf.length > 0) return { zelfscan: true, kassa: zelf.map((meubel) => staVoor(meubel, 0, meubel.diep + 0.42)), balie: null };
  const balie = meubels.find(({ soort }) => soort === 'toonbank') ?? null;
  return { zelfscan: false, balie, kassa: balie ? [staVoor(balie, kassaRechts(balie), balie.diep + 0.42)] : [] };
}

/** Waar de kassa op de toonbank staat, en waar je bestelling klaar komt te staan. */
export const kassaRechts = ({ breed, apparaatRechts }: Meubel) => -breed / 2 + (apparaatRechts ? 0.3 : Math.min(0.55, breed / 2));
export const ophaalRechts = ({ breed, apparaatRechts }: Meubel) => breed / 2 - (apparaatRechts ? 1 : 0.35);

const achterBalie = (balie: Meubel, rechts: number): Stand => {
  const [x, z] = inWinkel(balie, rechts, -0.42);
  return { x, y: 0, z, hoek: balie.hoek };
};

/** Bij de kassa en bij het dienblad. */
const posten = (balie: Meubel) => [kassaRechts, ophaalRechts].map((rechts) => achterBalie(balie, rechts(balie)));

export function zoekPlekken(opzet: Opzet): Winkelplekken & { zelfscan: boolean } {
  const { maat, meubels, sluis, vakken } = opzet;
  const { kassa, balie, zelfscan } = kassaplekken(meubels);
  const scanners = zoekScanners(meubels, sluis);
  const binnen = sluis ? stand([sluis.ingang[0], sluis.z - 0.8], 0) : stand([0, -0.7], 0);
  const poort = sluis && stand([sluis.uitgang[0], sluis.z - 0.45], Math.PI);
  const buiten = stand([sluis ? sluis.uitgang[0] : isMuur(maat.soort) ? 0 : 0.6, isMuur(maat.soort) ? 1.8 : 0.9], Math.PI);
  if (isMuur(maat.soort)) {
    return { binnen: stand([0, 0.9], 0), buiten, poort: null, kassa, rij: [], personeel: [], wacht: [], ophalen: null, zelfscan, scanners };
  }

  if (staJeBuiten(maat.soort) && balie) {
    const ophalen = staVoor(balie, ophaalRechts(balie), balie.diep + 0.42);
    return { ...plekkenVoorLuik(kassa[0]!, ophalen), poort: null, kassa, scanners, zelfscan, ophalen, personeel: posten(balie) };
  }

  const vast = [...kassa, ...(poort ? [poort] : []), binnen].map(punt);
  // Veel vakken deel je vanaf dezelfde plek; die hoeft maar één keer mee te tellen.
  const schappen = [...new Map(vakken.map(({ sta }) => [`${sta.x.toFixed(2)}/${sta.z.toFixed(2)}`, punt(sta)])).values()];
  // Naast een toonbank achterin wacht niemand; dat is van het personeel.
  const tot = balie?.hoek === NAAR_VOREN ? balie.z + balie.diep + 0.15 : -Infinity;
  const vrij = vrijeVloer(opzet).filter((p) => p[1] > tot && vast.every((een) => ver(een, p) >= 0.72));
  const rustig = vrij.filter((p) => schappen.every((sta) => ver(sta, p) >= VAN_SCHAP_M));
  const eerste = kassa[0] ?? binnen;
  const [dx, dz] = [-Math.sin(eerste.hoek), Math.cos(eerste.hoek)];
  const begin: Punt = [eerste.x + dx * 1.05, eerste.z + dz * 1.05];
  // In een piepklein winkeltje sta je onvermijdelijk voor een schap te wachten.
  const vanDeur = (lijst: readonly Punt[]) => lijst.filter(([, z]) => sluis || z <= -VAN_DEUR_M);
  const rijen = [vanDeur(rustig), rustig, vanDeur(vrij), vrij].map((lijst) => maakRij(lijst, begin, punt(eerste)));
  const langst = Math.max(...rijen.map(({ length }) => length));
  const rij = rijen.find(({ length }) => length >= Math.min(KORT, langst))!;
  const naastRij = (lijst: readonly Punt[]) => lijst.filter((p) => rij.every((een) => ver(een, p) >= 0.6));
  const buitenRij = naastRij(rustig).length > 0 ? naastRij(rustig) : naastRij(vrij);
  const kies = (bij: Punt, aantal: number) => {
    const gekozen: Punt[] = [];
    while (gekozen.length < aantal) {
      const volgende = dichtst(buitenRij.filter((p) => gekozen.every((een) => ver(een, p) >= 0.65)), bij);
      if (!volgende) break;
      gekozen.push(volgende);
    }
    return gekozen;
  };
  const ophalen = balie && heeftKaart(maat) ? staVoor(balie, ophaalRechts(balie), balie.diep + 0.42) : null;
  const zoekPost = () => {
    const posten = kies([sluis?.half ?? 0, (sluis?.z ?? 0) - 1], 2);
    // Is er nergens anders plek, dan staat het personeel waar anders de laatste in de rij zou staan.
    return posten.length > 0 || rij.length < 2 ? posten : rij.splice(-1);
  };
  const personeel = balie
    ? posten(balie)
    : zoekPost().map((p) => stand(p, naar(p, punt(eerste))));
  return {
    binnen, buiten, poort, kassa, scanners, zelfscan, personeel, ophalen,
    rij: rij.map((p, i) => stand(p, naar(p, rij[i - 1] ?? punt(eerste)))),
    wacht: ophalen ? kies([ophalen.x, ophalen.z + 1], 4).map((p) => stand(p, naar(p, punt(ophalen)))) : [],
  };
}
