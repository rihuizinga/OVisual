import type { Stuur } from '../../wereld/bediening';
import type { Stand } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Autosoort } from '../typen';
import type { Autogrond } from './ondergrond';
import { bovenWater, past } from './voet';

const KMU = 1 / 3.6;
/** Gewoon rijd je dertig; veeg je ver door, dan vijftig. Kies je voor harder, dan gaat het naar zestig en honderdtien. */
export const [RUSTIG_MS, SNEL_MS, ACHTERUIT_MS] = [30 * KMU, 50 * KMU, 25 * KMU];
export const [HARD_MS, HARDST_MS] = [60 * KMU, 110 * KMU];
const [OPTREKKEN, HARD_OPTREKKEN, UITROLLEN, REMMEN] = [3.4, 5.5, 1.1, 7.5];
/** Zo ver kunnen de voorwielen om, en zo snel draai je aan het stuur. */
const [STUUR_MAX, STUUR_PER_S] = [0.62, 3.6];
/** Zijwaartse versnelling in een vlotte bocht. */
const BOCHT_MS2 = 6;
/** Zo lang sta je stil voordat remmen achteruitrijden wordt; anders schiet je na elke stop naar achteren. */
const OMSCHAKELEN_S = 0.35;
const STAP_M = 0.12;
/** Raak je iets schuin, dan glijdt de neus er zo veel per stapje langs. */
const LANGS = [0, 0.035, -0.035, 0.07, -0.07] as const;
/** Sta je in iets, bijvoorbeeld omdat er net een bankje bij kwam, dan mag je eruit als je binnen zoveel meter vrij bent. */
const UITWEG_M = [0.6, 1.2, 1.8, 2.4, 3] as const;
/** Een tik hiervan is een botsing; zachter is gewoon aanraken. Je veert een stukje terug. */
const [KLAP_MS, TERUG] = [2.2, 0.22];
/** Zo hard moet je zijn om van de kant te rijden; stapvoets stopt hij aan de rand. */
const WATER_MS = 1.6;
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

/** Wat er net misging: hoe hard hij ergens tegenaan reed, of dat hij over de rand van het water ging. */
export type Voorval = { soort: 'klap'; vaart: number } | { soort: 'water' };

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

/** Hoogte en helling uit de wegdekhoogte onder de voor- en achteras. */
function ligging({ x, z, hoek }: Pick<Stand, 'x' | 'z' | 'hoek'>, wielbasis: number, { hoogte }: Autogrond, anders: number) {
  const [s, c, half] = [Math.sin(hoek), Math.cos(hoek), wielbasis / 2];
  const [voor, achter] = [hoogte(x + s * half, z - c * half) ?? anders, hoogte(x - s * half, z + c * half) ?? anders];
  return { y: (voor + achter) / 2, helling: Math.atan2(voor - achter, wielbasis) };
}

/** Gas, rem en achteruit in één veeg, net als bij lopen en fietsen. */
function maakPedalen() {
  let stil = 0;
  return (snelheid: number, { vooruit, opzij, rennen }: Stuur, sec: number, hard: boolean): number => {
    const gas = vooruit > 0.05 ? Math.min(1, vooruit) : vooruit > -0.15 && Math.abs(opzij) > 0.3 && Math.abs(snelheid) < 1.5 ? 0.12 : 0;
    const trekt = hard ? HARD_OPTREKKEN : OPTREKKEN;
    stil = Math.abs(snelheid) < 0.05 ? stil + sec : 0;
    let nieuw = nader(snelheid, 0, UITROLLEN * sec);
    if (vooruit < -0.15) {
      const achteruit = snelheid < -0.05 || stil > OMSCHAKELEN_S;
      nieuw = achteruit ? nader(snelheid, ACHTERUIT_MS * vooruit, trekt * sec) : nader(snelheid, 0, REMMEN * -vooruit * sec);
    } else if (gas > 0) {
      const doel = gas * (hard ? (rennen ? HARDST_MS : HARD_MS) : rennen ? SNEL_MS : RUSTIG_MS);
      nieuw = snelheid < 0 ? nader(snelheid, 0, REMMEN * sec) : nader(snelheid, doel, (snelheid < doel ? trekt : UITROLLEN) * sec);
    }
    return nieuw;
  };
}

/** Eén auto die rijdt. Weet niets van beeld of camera. */
export function maakRijder(begin: Stand & { helling: number }, soort: Autosoort) {
  const { wielbasis } = MATEN[soort];
  const pedalen = maakPedalen();
  const nu: Autorit = { ...begin, snelheid: 0, stuur: 0, gereden: 0, remt: false };
  let [voorval, hard]: [Voorval | null, boolean] = [null, false];

  /** Hij kan niet verder: van de kant af, of ergens tegenaan. */
  function stuit(grond: Autogrond) {
    const [vaart, kant] = [Math.abs(nu.snelheid), Math.sign(nu.snelheid)];
    if (vaart > WATER_MS && bovenWater(nu, kant, soort, grond)) return void (voorval = { soort: 'water' });
    if (vaart > KLAP_MS) voorval = { soort: 'klap', vaart };
    if (vaart > KLAP_MS) nu.helling -= kant * Math.min(0.09, vaart * 0.009);
    nu.snelheid = vaart > KLAP_MS ? -nu.snelheid * TERUG : 0;
  }

  function rol(sec: number, grond: Autogrond) {
    const stappen = Math.ceil((Math.abs(nu.snelheid) * sec) / STAP_M);
    const weg = (nu.snelheid * sec) / Math.max(1, stappen);
    const opzij = LANGS.map((deel) => (deel * Math.abs(weg)) / STAP_M);
    for (let i = 0; i < stappen; i++) {
      const klem = !past(nu, soort, grond)
        && UITWEG_M.some((ver) => past(schuifOp(nu, Math.sign(weg) * ver, nu.stuur, wielbasis), soort, grond));
      const draai = opzij.find((extra) => klem || past(schuifOp(nu, weg, nu.stuur, wielbasis, extra), soort, grond));
      if (draai === undefined) return stuit(grond);
      Object.assign(nu, schuifOp(nu, weg, nu.stuur, wielbasis, draai));
      nu.gereden += weg;
      if (draai !== 0) nu.snelheid *= 0.97;
    }
  }

  return {
    soort,
    stand: (): Readonly<Autorit> => nu,
    /** Wat er de laatste keer misging; null als er niets was. */
    voorval: () => voorval,
    zetHard: (aan: boolean) => void (hard = aan),
    /** Iemand geraakt: dat kost vaart. */
    rem: (deel: number) => void (nu.snelheid *= deel),
    ververs(sec: number, stuur: Stuur, grond: Autogrond) {
      const eerst = Math.abs(nu.snelheid);
      nu.snelheid = pedalen(nu.snelheid, stuur, sec, hard);
      voorval = null;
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
