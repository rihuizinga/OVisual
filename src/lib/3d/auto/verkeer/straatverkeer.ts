import { wegennetBij } from '@/services/omgeving/wegennet';
import type { Wegennet } from '../../../wegen/wegennet';
import { stadsklok, type Lichtplek } from '../../omgeving/straatbeeld';
import type { Stationsplaats } from '../../wereld/plaats/stationsplaats';
import type { Plaats } from '../../wereld/typen';
import { RIJBAAN_Y } from '../plek/parkeer';
import type { Autogrond } from '../rijden/ondergrond';
import type { Geparkeerd } from '../typen';
import { aantalAutos } from './drukte';
import { maakRijnet } from './rijnet';
import { maakVerkeer, type Kijk, type Verkeer, type Verkeersopzet } from './verkeer';
import { maakStopstrepen, type Stopstrepen } from './stoplicht';
import type { Wagen } from './wagen';
import type { Mens } from './zicht';

/** Zo diep onder de straat zie je geen auto meer. */
const DIEP_M = -3;
const JOUW_SNELSTE_MS = 6;

export interface Straatopzet extends Omit<Verkeersopzet, 'net' | 'grond' | 'strepen'> {
  /** Ben je zelf op straat, dus niet in een bus? */
  opStraat: () => boolean;
  haalNet: () => Promise<Wegennet | null>;
  grond: () => Autogrond;
  lichten: () => readonly Lichtplek[];
}

/** Het verkeer rond een station. Het begint zodra de wegen geladen zijn en de straat er ligt. */
export function maakStraatverkeer({ haalNet, grond, lichten, opStraat, mensen, ...rest }: Straatopzet) {
  let net: ReturnType<typeof maakRijnet> | null = null;
  let verkeer: Verkeer | null = null;
  let [gevraagd, gestopt] = [false, false];
  /** De stoplichten kunnen later komen dan de wegen. */
  let [bekend, strepen]: [readonly Lichtplek[] | null, Stopstrepen] = [null, () => []];
  let jij: Mens | null = null;
  /** Waar jij heen loopt, zodat een auto al remt voordat je voor hem staat. */
  function volgJou(sec: number, { x, y, z }: Plaats) {
    if (sec <= 0) return;
    const [dx, dz] = [x - (jij?.x ?? x), z - (jij?.z ?? z)];
    const snelheid = Math.min(JOUW_SNELSTE_MS, Math.hypot(dx, dz) / sec);
    jij = { x, y, z, snelheid, hoek: snelheid > 0 ? Math.atan2(dx, -dz) : 0 };
  }
  const vraag = async () => {
    const antwoord = await haalNet();
    if (antwoord && !gestopt) net = maakRijnet(antwoord);
  };
  return {
    autos: (): readonly Geparkeerd[] => verkeer?.autos() ?? [],
    voertuigen: () => verkeer?.wagens().map((wagen) => ({ ...wagen.voertuig(), y: wagen.auto.y })) ?? [],
    rondom: () => verkeer?.rondom() ?? [],
    /** De dichtstbijzijnde eerst, voor het geluid. */
    dichtstbij: (): readonly Wagen[] => {
      const ver = ({ auto }: Wagen) => (jij ? Math.hypot(auto.x - jij.x, auto.z - jij.z) : 0);
      return [...(verkeer?.wagens() ?? [])].sort((a, b) => ver(a) - ver(b));
    },
    /** Er ligt een nieuwe kaart: kijk opnieuw waar een auto langs kan. */
    opnieuw: () => verkeer?.keurOpnieuw(),
    ververs(sec: number, ik: Plaats, kijk: Kijk) {
      if (!gevraagd) void vraag();
      gevraagd = true;
      volgJou(sec, ik);
      if (!net || ik.y < DIEP_M + rest.anders(ik.x, ik.z)) return;
      if (bekend !== lichten()) strepen = maakStopstrepen(net, (bekend = lichten()), stadsklok);
      verkeer ??= maakVerkeer({
        ...rest, net, strepen: (strook) => strepen(strook),
        grond: grond(), mensen: () => (jij && opStraat() ? [jij, ...mensen()] : mensen()),
      });
      verkeer.ververs(sec, kijk, aantalAutos(new Date()));
    },
    opruimen() {
      gestopt = true;
      [net, verkeer] = [null, null];
    },
  };
}
export type Straatverkeer = ReturnType<typeof maakStraatverkeer>;

/** Het verkeer bij dit station, met de oversteken en de hoogte van zijn eigen straat. */
export function verkeerBij(
  { code, navigatie, grond }: Pick<Stationsplaats, 'code' | 'navigatie' | 'grond'>,
  opzet: Omit<Straatopzet, 'haalNet' | 'anders' | 'isOversteek'>,
): Straatverkeer {
  return maakStraatverkeer({
    ...opzet, haalNet: () => wegennetBij(code), anders: (x, z) => grond(x, z) + RIJBAAN_Y,
    isOversteek: (x, z) => navigatie.vloerBij({ x, y: grond(x, z), z })?.id.startsWith('oversteek') ?? false,
  });
}
