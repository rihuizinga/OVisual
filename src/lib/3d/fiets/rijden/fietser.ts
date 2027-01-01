import type { Stuur } from '../../wereld/bediening';
import type { Plaats, Stand } from '../../wereld/typen';
import { WIELBASIS_M, type Fietsstand, type Ondergrond, type Rijdbaar } from '../typen';
import {
  bochtsnelheid, fietssnelheid, grootsteUitslag, loopsnelheid, overhellen, scherpte, STAPVOETS_MS, trapkracht, type Rijsituatie,
} from './krachten';
import { halveBasis, vrijeWeg, vanaf, wielen, zoekAfstap, zoekPose, type Loopbaar, type Pose } from './plaats';
import { maakVerzetter, ZELF } from './verzet';

const STAP_M = 0.1;
/** Meters die je met één omwenteling van de trappers vooruitkomt. */
const VERZET_M = 4.6;
const STUUR_PER_S = 2.6;
/** Zo lang moet je op een goede weg vooruit willen voor je vanzelf opstapt. */
const OPSTAPPEN_S = 0.5;
/** Aan de hand draai je een fiets bijna op de plek. */
const LOOPUITSLAG = 1.05;
/** Maar nooit sneller dan je te voet draait, in radialen per seconde. */
const LOOPDRAAI = 1.7;
const loopuitslag = (snelheid: number) => Math.min(LOOPUITSLAG, Math.atan((LOOPDRAAI * WIELBASIS_M) / Math.max(0.01, Math.abs(snelheid))));

export type Fietsmodus = 'rijden' | 'aan de hand';

export interface Fietsbeeld extends Fietsstand {
  modus: Fietsmodus;
  /** Waar je op rijdt. */
  soort: Ondergrond['soort'] | null;
  remt: boolean;
  trapt: boolean;
}

const nader = (van: number, doel: number, stap: number) => van + Math.max(-stap, Math.min(stap, doel - van));

/** Voelt vooruit: komt er een rand aan, dan stuurt hij alvast mee met de weg. */
function meesturen(pose: Pose, snelheid: number, gewenst: number, uiterst: number, rijdbaar: Rijdbaar): number {
  const neus = { ...vanaf(pose, halveBasis(pose)), y: pose.y };
  const ver = 0.8 + snelheid * 0.55;
  const recht = vrijeWeg(neus, pose.hoek + gewenst * 0.6, ver, rijdbaar);
  if (recht >= ver - 0.2) return gewenst;
  let beste = { uitslag: gewenst, ruimte: recht };
  for (const deel of [-1, -0.6, -0.3, 0.3, 0.6, 1]) {
    const ruimte = vrijeWeg(neus, pose.hoek + deel * 0.9, ver, rijdbaar) - Math.abs(deel * uiterst - gewenst) * 0.2;
    if (ruimte > beste.ruimte + 0.1) beste = { uitslag: deel * uiterst, ruimte };
  }
  return beste.uitslag;
}

interface Toestand {
  pose: Pose;
  snelheid: number;
  uitslag: number;
  helling: number;
  trapper: number;
  gereden: number;
}

/** Zet de snelheid om in kleine stapjes over de weg. */
function rol(nu: Toestand, sec: number, kant: number, smal: boolean, verzetter: ReturnType<typeof maakVerzetter>, rijdbaar: Rijdbaar) {
  const stappen = Math.max(1, Math.ceil((Math.abs(nu.snelheid) * sec) / STAP_M));
  const deel = sec / stappen;
  for (let i = 0; i < stappen; i++) {
    const weg = nu.snelheid * deel;
    const voor = nu.pose;
    const draai = (weg * Math.tan(nu.uitslag)) / (2 * halveBasis(voor));
    const { pose, gelukt } = verzetter.zet(voor, { sec: deel, weg, draai, kant, smal }, rijdbaar);
    nu.pose = pose;
    nu.gereden += Math.hypot(pose.x - voor.x, pose.z - voor.z) * Math.sign(weg);
    if (gelukt === 0) nu.snelheid = Math.max(0, nu.snelheid - 8 * deel);
    else if (gelukt < 1) nu.snelheid = Math.max(Math.min(nu.snelheid, 1.2), nu.snelheid - 5 * deel);
  }
}

/** Rijden of lopen: in een voetgebied stap je vanzelf af. Wil je daarna vooruit, dan stap je weer op, tenzij je zelf was afgestapt. */
function maakModus() {
  let modus: Fietsmodus = 'rijden';
  let [gekozen, wacht] = [false, 0];
  return {
    nu: () => modus,
    stapOp: () => void ([gekozen, wacht] = [false, OPSTAPPEN_S]),
    neemAanDeHand: () => void ([gekozen, modus] = [true, 'aan de hand']),
    houdVast: () => void ([gekozen, modus, wacht] = [false, 'aan de hand', 0]),
    ververs(voetgebied: boolean, vooruit: boolean, sec: number) {
      if (voetgebied) [modus, wacht] = ['aan de hand', 0];
      else if (modus === 'aan de hand' && !gekozen) {
        if (vooruit) wacht += sec;
        if (wacht >= OPSTAPPEN_S) modus = 'rijden';
      }
      return modus === 'rijden';
    },
  };
}

function nieuweSnelheid(snelheid: number, rijdt: boolean, situatie: Rijsituatie): number {
  if (rijdt) return fietssnelheid(snelheid, situatie);
  const stuur = snelheid > STAPVOETS_MS ? { ...situatie.stuur, vooruit: 0, opzij: 0 } : situatie.stuur;
  return loopsnelheid(snelheid, { ...situatie, stuur });
}

interface Rijder {
  /** Stuur je duidelijk opzij, dan krijg je je zin; anders helpt de weg altijd mee, zoals bij fietsers die vanzelf rijden. */
  stuurtZelf: boolean;
  verzetter: ReturnType<typeof maakVerzetter>;
}

function ververs(nu: Toestand, rijdt: boolean, situatie: Rijsituatie, { stuurtZelf, verzetter }: Rijder, rijdbaar: Rijdbaar) {
  const { sec, stuur } = situatie;
  const vorige = nu.snelheid;
  const scherp = rijdt && stuurtZelf && stuur.zelfSturen ? scherpte(stuur.opzij) : 0;
  nu.snelheid = bochtsnelheid(vorige, nieuweSnelheid(vorige, rijdt, situatie), scherp, sec);
  const uiterst = rijdt ? grootsteUitslag(nu.snelheid, scherp) : loopuitslag(nu.snelheid);
  const wens = stuur.opzij * uiterst;
  const hulp = nu.snelheid > 0.3 && !(stuurtZelf && Math.abs(stuur.opzij) > ZELF);
  const gewenst = hulp ? meesturen(nu.pose, nu.snelheid, wens, uiterst, rijdbaar) : wens;
  nu.uitslag = nader(nu.uitslag, Math.max(-uiterst, Math.min(uiterst, gewenst)), STUUR_PER_S * sec);
  const remt = nu.snelheid < vorige - 1.5 * sec;
  const eerder = nu.gereden;
  if (nu.snelheid !== 0) rol(nu, sec, stuur.opzij, !rijdt, verzetter, rijdbaar);
  const trapt = rijdt && nu.snelheid > 0 && trapkracht(stuur, nu.snelheid) > 0;
  if (trapt) nu.trapper += ((nu.gereden - eerder) / VERZET_M) * Math.PI * 2;
  nu.helling += (overhellen(nu.snelheid, nu.uitslag) - nu.helling) * (1 - Math.exp(-sec * 7));
  return { remt, trapt };
}

/** Banden en benen vangen een stoeprand op: het beeld komt zacht op de nieuwe hoogte, het rijden zelf rekent met de echte. */
function maakVering(y: number) {
  const zicht = { y, stijging: 0 };
  return {
    zicht,
    zet: (hoogte: number) => void Object.assign(zicht, { y: hoogte, stijging: 0 }),
    ververs(sec: number, hoogte: number, stijging: number) {
      const deel = Math.abs(hoogte - zicht.y) > 0.5 ? 1 : 1 - Math.exp(-sec * 14);
      zicht.y += (hoogte - zicht.y) * deel;
      zicht.stijging += (stijging - zicht.stijging) * deel;
    },
  };
}

/** Jouw fiets, met jou erop of ernaast. Weet niets van beeld of camera, net als `maakSpeler`. */
export function maakFietser(begin: Stand, basis = WIELBASIS_M, stuurtZelf = false) {
  const nieuw = (plek: Stand): Toestand => ({ pose: { ...plek, basis }, snelheid: 0, uitslag: 0, helling: 0, trapper: 0, gereden: 0 });
  let nu = nieuw(begin);
  const modus = maakModus();
  const verzetter = maakVerzetter();
  const vering = maakVering(begin.y);
  const beeld = (over: Pick<Fietsbeeld, 'soort' | 'remt' | 'trapt'>): Fietsbeeld => ({
    ...nu.pose, ...vering.zicht, snelheid: nu.snelheid, helling: nu.helling, stuur: nu.uitslag, trapper: nu.trapper, gereden: nu.gereden,
    modus: modus.nu(), ...over,
  });
  const stil = { soort: null, remt: false, trapt: false };
  let laatste = beeld(stil);

  return {
    stand: (): Fietsbeeld => laatste,
    modus: modus.nu,
    /** Opstappen; in een voetgebied blijf je lopen tot je op de weg bent. */
    stapOp: modus.stapOp,
    /** Je hebt hem net gepakt: je loopt ermee, en stapt op zodra je op een goede weg vooruit wilt. */
    houdVast: modus.houdVast,
    /** Afstappen, en lopen tot je zelf weer opstapt. */
    neemAanDeHand() {
      modus.neemAanDeHand();
      nu.snelheid = Math.min(nu.snelheid, STAPVOETS_MS);
    },
    /** Plek naast de fiets om te gaan staan, of `null` als de wereld hier niets veiligs kent: blijf dan zitten. */
    afstap: (loopbaar: Loopbaar): Plaats | null => zoekAfstap(nu.pose, loopbaar),
    verplaats(plek: Stand) {
      nu = nieuw(plek);
      verzetter.wis();
      vering.zet(plek.y);
      laatste = beeld(stil);
    },
    ververs(sec: number, stuur: Stuur, rijdbaar: Rijdbaar): Fietsbeeld {
      if (!wielen(nu.pose, rijdbaar)) {
        // Niet op de weg neergezet: dan naar de dichtstbijzijnde plek die wel mag, of stil blijven staan.
        const veilig = zoekPose(nu.pose, rijdbaar);
        nu.snelheid = 0;
        if (!veilig) return (laatste = beeld(stil));
        nu.pose = veilig;
      }
      const onder = wielen(nu.pose, rijdbaar)!;
      const rijdt = modus.ververs(onder.voor.soort === 'voetgebied' && onder.midden.soort === 'voetgebied', stuur.vooruit > 0, sec);
      const stijging = Math.atan2(onder.voor.hoogte - onder.achter.hoogte, basis);
      const { soort } = onder.midden;
      const gedaan = ververs(nu, rijdt, { sec, stuur, stijging, soort }, { stuurtZelf, verzetter }, rijdbaar);
      vering.ververs(sec, nu.pose.y, stijging);
      return (laatste = beeld({ soort, ...gedaan }));
    },
  };
}

export type Fietser = ReturnType<typeof maakFietser>;
