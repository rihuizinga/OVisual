import type { Stuur } from '../../wereld/bediening';
import type { Stand } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Autosoort } from '../typen';
import type { Autogrond } from './ondergrond';

const KMU = 1 / 3.6;
/** Gewoon rijd je dertig; veeg je ver door, dan vijftig. */
export const [RUSTIG_MS, SNEL_MS, ACHTERUIT_MS] = [30 * KMU, 50 * KMU, 8 * KMU];
const [OPTREKKEN, UITROLLEN, REMMEN] = [2.8, 1.1, 6.5];
/** Zo ver kunnen de voorwielen om, en zo snel draai je aan het stuur. */
const [STUUR_MAX, STUUR_PER_S] = [0.62, 1.7];
/** Zijwaartse versnelling die nog rustig voelt. */
const BOCHT_MS2 = 3.2;
/** Zo lang sta je stil voordat remmen achteruitrijden wordt; anders schiet je na elke stop naar achteren. */
const OMSCHAKELEN_S = 0.35;
const STAP_M = 0.12;
/** Raak je iets schuin, dan glijdt de neus er zo veel per stapje langs. */
const LANGS = [0, 0.035, -0.035, 0.07, -0.07] as const;
/** Een auto blijft iets binnen zijn eigen breedte vrij; zo past hij door een straat met aan twee kanten auto's. */
const KRAP_M = 0.04;
const VERING = 11;

export interface Autorit extends Stand {
  helling: number;
  /** Meters per seconde; achteruit is negatief. */
  snelheid: number;
  /** Hoe ver de voorwielen om zijn, naar rechts is positief. */
  stuur: number;
  /** Hoe ver hij gereden heeft, voor de wielen. */
  gereden: number;
  remt: boolean;
}

const nader = (van: number, doel: number, stap: number) => van + Math.max(-stap, Math.min(stap, doel - van));

/** Hoe ver de wielen om mogen: stapvoets ver, op snelheid maar een beetje. */
export const grootsteUitslag = (snelheid: number, wielbasis: number) =>
  Math.min(STUUR_MAX, Math.atan((BOCHT_MS2 * wielbasis) / Math.max(0.01, snelheid * snelheid)));

/** Een stukje verder over de boog die de voorwielen beschrijven. Het draaipunt ligt bij de achteras. */
export function schuifOp({ x, z, hoek }: Stand, weg: number, stuur: number, wielbasis: number, extra = 0) {
  const half = wielbasis / 2;
  const na = hoek + (weg * Math.tan(stuur)) / wielbasis + extra;
  const midden = (hoek + na) / 2;
  const [ax, az] = [x - Math.sin(hoek) * half + Math.sin(midden) * weg, z + Math.cos(hoek) * half - Math.cos(midden) * weg];
  return { x: ax + Math.sin(na) * half, z: az - Math.cos(na) * half, hoek: na };
}

/** Punten langs de auto, met hoe ver je daar iets mag raken. */
function maakVoet(soort: Autosoort) {
  const { lang, breed, wielbasis } = MATEN[soort];
  const straal = breed / 2 - KRAP_M;
  const [voor, rondom] = [lang / 2 - straal, [-1, -0.34, 0.34, 1]];
  const wielen = [[wielbasis / 2, -1], [wielbasis / 2, 1], [-wielbasis / 2, -1], [-wielbasis / 2, 1]] as const;
  // Ook het midden: anders staat hij met zijn wielen aan twee kanten van een slootje.
  const midden = [[0, 0], [lang * 0.3, 0], [-lang * 0.3, 0]] as const;
  const hoeken = [...midden, ...wielen, [lang / 2, -0.8], [lang / 2, 0.8], [-lang / 2, -0.8], [-lang / 2, 0.8]] as const;
  return { cirkels: rondom.map((deel) => ({ v: deel * voor, straal })), hoeken: hoeken.map(([v, kant]) => ({ v, r: kant * straal })) };
}
const VOETEN = new Map<Autosoort, ReturnType<typeof maakVoet>>();
const voetVan = (soort: Autosoort) => VOETEN.get(soort) ?? VOETEN.set(soort, maakVoet(soort)).get(soort)!;

/** Past de auto hier, zonder iets te raken of van de weg te vallen? */
export function past({ x, z, hoek }: Pick<Stand, 'x' | 'z' | 'hoek'>, soort: Autosoort, { hoogte, botst }: Autogrond): boolean {
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  const { cirkels, hoeken } = voetVan(soort);
  return cirkels.every(({ v, straal }) => !botst(x + v * s, z - v * c, straal))
    && hoeken.every(({ v, r }) => hoogte(x + v * s + r * c, z - v * c + r * s) !== null);
}

/** Hoogte en helling uit de wegdekhoogte onder de voor- en achteras. */
function ligging({ x, z, hoek }: Pick<Stand, 'x' | 'z' | 'hoek'>, wielbasis: number, { hoogte }: Autogrond, anders: number) {
  const [s, c, half] = [Math.sin(hoek), Math.cos(hoek), wielbasis / 2];
  const [voor, achter] = [hoogte(x + s * half, z - c * half) ?? anders, hoogte(x - s * half, z + c * half) ?? anders];
  return { y: (voor + achter) / 2, helling: Math.atan2(voor - achter, wielbasis) };
}

/** Gas, rem en achteruit in één veeg, net als bij lopen en fietsen. `top` is wat er vóór je nog veilig kan. */
function maakPedalen() {
  let stil = 0;
  return (snelheid: number, { vooruit, opzij, rennen }: Stuur, sec: number, top: number): number => {
    const gas = vooruit > 0.05 ? Math.min(1, vooruit) : vooruit > -0.15 && Math.abs(opzij) > 0.3 && Math.abs(snelheid) < 1.5 ? 0.12 : 0;
    stil = Math.abs(snelheid) < 0.05 ? stil + sec : 0;
    let nieuw = nader(snelheid, 0, UITROLLEN * sec);
    if (vooruit < -0.15) {
      const achteruit = snelheid < -0.05 || stil > OMSCHAKELEN_S;
      nieuw = achteruit ? nader(snelheid, ACHTERUIT_MS * vooruit, OPTREKKEN * sec) : nader(snelheid, 0, REMMEN * -vooruit * sec);
    } else if (gas > 0) {
      const doel = gas * (rennen ? SNEL_MS : RUSTIG_MS);
      nieuw = snelheid < 0 ? nader(snelheid, 0, REMMEN * sec) : nader(snelheid, doel, (snelheid < doel ? OPTREKKEN : UITROLLEN) * sec);
    }
    return Math.sign(nieuw) * Math.min(Math.abs(nieuw), top);
  };
}

/** Eén auto die rijdt. Weet niets van beeld of camera. `vrijVoor` geeft hoe hard hij nog mag voor wie of wat er op zijn weg is. */
export function maakRijder(begin: Stand & { helling: number }, soort: Autosoort) {
  const { wielbasis } = MATEN[soort];
  const pedalen = maakPedalen();
  const nu: Autorit = { ...begin, snelheid: 0, stuur: 0, gereden: 0, remt: false };

  function rol(sec: number, grond: Autogrond) {
    const stappen = Math.ceil((Math.abs(nu.snelheid) * sec) / STAP_M);
    const weg = (nu.snelheid * sec) / Math.max(1, stappen);
    const opzij = LANGS.map((deel) => (deel * Math.abs(weg)) / STAP_M);
    for (let i = 0; i < stappen; i++) {
      // Staat hij al klem, bijvoorbeeld omdat er net een bankje bij kwam, dan mag hij er altijd uit.
      const klem = !past(nu, soort, grond);
      const draai = opzij.find((extra) => klem || past(schuifOp(nu, weg, nu.stuur, wielbasis, extra), soort, grond));
      if (draai === undefined) return void (nu.snelheid = 0);
      Object.assign(nu, schuifOp(nu, weg, nu.stuur, wielbasis, draai));
      nu.gereden += weg;
      if (draai !== 0) nu.snelheid *= 0.97;
    }
  }

  return {
    soort,
    stand: (): Readonly<Autorit> => nu,
    ververs(sec: number, stuur: Stuur, grond: Autogrond, vrijVoor: (rit: Autorit, vooruit: boolean) => number = () => Infinity) {
      const eerst = Math.abs(nu.snelheid);
      const vooruit = nu.snelheid > 0.02 || (nu.snelheid >= -0.02 && stuur.vooruit > -0.15);
      nu.snelheid = pedalen(nu.snelheid, stuur, sec, vrijVoor(nu, vooruit));
      const uiterst = grootsteUitslag(nu.snelheid, wielbasis);
      nu.stuur = nader(nu.stuur, Math.max(-1, Math.min(1, stuur.opzij)) * uiterst, STUUR_PER_S * sec);
      rol(sec, grond);
      const doel = ligging(nu, wielbasis, grond, nu.y);
      const zacht = 1 - Math.exp(-sec * VERING);
      nu.y += (doel.y - nu.y) * zacht;
      nu.helling += (doel.helling - nu.helling) * zacht;
      nu.remt = Math.abs(nu.snelheid) < eerst - 2 * sec;
      return nu;
    },
  };
}
export type Rijder = ReturnType<typeof maakRijder>;
