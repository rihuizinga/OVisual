import type { Plaats } from '../wereld/typen';
import { opSneeuw } from './bron/kort';
import { LUSSEN } from './bron/lussen';
import type { Klankwereld } from './motor/motor';
import { plekVan } from './motor/doorlopend';
import type { Klankmens, Lusbron, Lussoort, Ondergrond, Plek } from './typen';

/** Sneller loopt niemand: dan is iemand verplaatst, of rijdt hij mee in een trein. Voertuigen mogen harder. */
const [MAX_LOOP_MS, MAX_RIJ_MS] = [9, 45];
const DICHTBIJ_M = 30;
/** Pratende mensen in hetzelfde vak vormen samen één bron van geroezemoes. */
const VAK_M = 14;

/** Alles wat zelf weet waar het is: een plek, een functie, of een vorm uit de 3D-wereld. */
export type Volgbaar = Plek | { matrixWorld: { elements: ArrayLike<number> } };

export function plekVanDing(ding: Volgbaar): Plaats {
  if (typeof ding === 'function' || !('matrixWorld' in ding)) return plekVan(ding);
  const { elements } = ding.matrixWorld;
  return { x: elements[12]!, y: elements[13]!, z: elements[14]! };
}

/** Meet hoe snel iets loopt aan hoe het verschuift. */
export function maakSnelheidsmeter(hoogste = MAX_LOOP_MS) {
  let vorige: Plaats | null = null;
  let snelheid = 0;
  return (sec: number, { x, y, z }: Plaats): number => {
    const nu = vorige && sec > 0 ? Math.hypot(x - vorige.x, z - vorige.z) / sec : 0;
    vorige = { x, y, z };
    const loopt = nu < hoogste ? nu : 0;
    // Stilstaan telt meteen: een koffer mag niet doorrollen.
    snelheid = loopt < 0.05 ? 0 : snelheid + (loopt - snelheid) * Math.min(1, sec * 12);
    return snelheid;
  };
}

const PER_METER = new Set<Lussoort>(['koffer', 'stappen']);

/** Laat een geluid bij een bewegend ding blijven. Koffers en stappen klinken naar de gemeten snelheid. */
export function volg(wereld: Klankwereld, soort: Lussoort, ding: Volgbaar, extra: Partial<Omit<Lusbron, 'soort' | 'plek'>> = {}) {
  const rijdt = LUSSEN[soort].rijdt === true;
  const meter = maakSnelheidsmeter(rijdt ? MAX_RIJ_MS : MAX_LOOP_MS);
  let snelheid = 0;
  const bron: Lusbron = { soort, plek: () => plekVanDing(ding), sterkte: () => (rijdt || PER_METER.has(soort) ? snelheid : 1), ...extra };
  const tik = (sec: number) => void (snelheid = meter(sec, plekVanDing(ding)));
  wereld.tikken.add(tik);
  wereld.lussen.add(bron);
  return () => {
    wereld.tikken.delete(tik);
    wereld.lussen.delete(bron);
  };
}

interface Bekend {
  meter: ReturnType<typeof maakSnelheidsmeter>;
  plek: Plaats;
  snelheid: number;
  bronnen: Lusbron[];
  /** Verandert dit, dan maken we de bronnen opnieuw. */
  soort: string;
}

function mensbronnen(mens: Klankmens, zelf: Bekend, laag?: Ondergrond): Lusbron[] {
  const basis = {
    plek: () => zelf.plek, sterkte: () => zelf.snelheid, wie: mens.id, vloer: mens.vloer, laag, schoen: mens.schoen,
    zone: mens.inTrein ? 'trein' as const : undefined,
  };
  return [
    ...(mens.eigenVoeten ? [] : [{ ...basis, soort: 'stappen' as const }]),
    ...(mens.koffer ? [{ ...basis, soort: 'koffer' as const }] : []),
  ];
}

interface Prater {
  plek: Plaats;
  inTrein?: boolean;
  hoeveel: number;
}

/** Geroezemoes op de plek waar echt mensen staan te praten. Loopt iedereen weg, dan wordt het stil. */
function maakVakken(wereld: Klankwereld) {
  const vakken = new Map<string, { bron: Lusbron; aantal: number; plek: Plaats }>();
  return (praters: Prater[]) => {
    const telling = new Map<string, { plek: Plaats; aantal: number; inTrein: boolean }>();
    for (const { plek, inTrein = false, hoeveel } of praters) {
      const sleutel = `${Math.round(plek.x / VAK_M)}|${Math.round(plek.y / 5)}|${Math.round(plek.z / VAK_M)}|${inTrein}`;
      const vak = telling.get(sleutel) ?? { plek: { x: 0, y: 0, z: 0 }, aantal: 0, inTrein };
      vak.aantal += hoeveel;
      for (const as of ['x', 'y', 'z'] as const) vak.plek[as] += ((plek[as] - vak.plek[as]) * hoeveel) / vak.aantal;
      telling.set(sleutel, vak);
    }
    for (const [sleutel, { bron }] of vakken) if (!telling.has(sleutel)) {
      wereld.lussen.delete(bron);
      vakken.delete(sleutel);
    }
    for (const [sleutel, { plek, aantal, inTrein }] of telling) {
      const vak = vakken.get(sleutel);
      if (vak) Object.assign(vak, { plek: { ...plek, y: plek.y + 1.5 }, aantal });
      else {
        const nieuw = { plek, aantal } as { bron: Lusbron; aantal: number; plek: Plaats };
        nieuw.bron = { soort: 'geroezemoes', plek: () => nieuw.plek, sterkte: () => nieuw.aantal, zone: inTrein ? 'trein' : undefined };
        vakken.set(sleutel, nieuw);
        wereld.lussen.add(nieuw.bron);
      }
    }
  };
}

/** Geeft elke echte mens in de buurt stappen, een koffer als hij die heeft, en samen geroezemoes. Zonder mensen is het stil. */
export function volgMensen(wereld: Klankwereld, wie: () => Iterable<Klankmens>) {
  const bekend = new Map<string | number, Bekend>();
  const zetVakken = maakVakken(wereld);

  function vergeet(id: string | number, { bronnen }: Bekend) {
    bronnen.forEach((bron) => wereld.lussen.delete(bron));
    bekend.delete(id);
  }

  const tik = (sec: number, ik: Plaats) => {
    const [gezien, praters] = [new Set<string | number>(), [] as Prater[]];
    for (const mens of wie()) {
      const plek = plekVan(mens.plek);
      // Net zo ver als je geroezemoes hoort.
      if (!(Math.hypot(plek.x - ik.x, plek.y - ik.y, plek.z - ik.z) < DICHTBIJ_M * 2)) continue;
      if (mens.praat) praters.push({ plek, inTrein: mens.inTrein, hoeveel: Number(mens.praat) });
      if (!(Math.hypot(plek.x - ik.x, plek.y - ik.y, plek.z - ik.z) < DICHTBIJ_M)) continue;
      gezien.add(mens.id);
      const laag = opSneeuw(mens.vloer, mens.laag, wereld.weer);
      const soort = `${mens.koffer}|${mens.eigenVoeten}|${mens.vloer}|${laag}|${mens.schoen}|${mens.inTrein}`;
      let zelf = bekend.get(mens.id);
      if (zelf && zelf.soort !== soort) {
        vergeet(mens.id, zelf);
        zelf = undefined;
      }
      if (!zelf) {
        zelf = { meter: maakSnelheidsmeter(), plek, snelheid: 0, bronnen: [], soort };
        zelf.bronnen = mensbronnen(mens, zelf, laag);
        zelf.bronnen.forEach((bron) => wereld.lussen.add(bron));
        bekend.set(mens.id, zelf);
      }
      zelf.snelheid = mens.snelheid ?? zelf.meter(sec, plek);
      zelf.plek = plek;
    }
    for (const [id, zelf] of bekend) if (!gezien.has(id)) vergeet(id, zelf);
    zetVakken(praters);
  };

  wereld.tikken.add(tik);
  return () => {
    wereld.tikken.delete(tik);
    for (const [id, zelf] of bekend) vergeet(id, zelf);
    zetVakken([]);
  };
}
