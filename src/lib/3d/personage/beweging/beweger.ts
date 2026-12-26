import { klem, kortsteDraai, vloeiend } from '@/lib/rekenen/getal';
import type { Gebaar, Houding, Plaats } from '../../wereld/typen';
import { AANTAL_BOTTEN } from '../vorm/skelet';
import { schrijfBotten, zetBotten } from './botten';
import { BOTMAAT } from './gewrichten';
import { maakAard, matig } from './aard';
import { houdFiets, maakRit, volgRit, zetFietsen, zwaaiBeen, type MetFiets } from './fietsen';
import { dempBekken, maakTraploop, onthoudTreden, volgTraploop, staOpTreden, vloerOnder, zoekTreden, type Trap } from './trap';
import { maakAnker, opzij, volgAnker, volgTempo } from './anker';
import { naastElkaar, staandeel, zetGang } from './gang';
import { armOmhoog, fluitBijMond, GEBAREN, seinen, slokdeel } from './gebaren';
import { zetFluit } from './hand/fluit';
import { knipper, MIMIEK, spraak } from './mimiek';
import { DUUR, mengStoppen, mengZitten } from './overgang';
import { mengPose, POSE, POSE_MAAT, VOET } from './pose';
import { draagtLinks, zetDraagarm } from './hand/dragen';
import type { Drager } from './hand/drager';
import { BEKER, zetSlok } from './hand/drinken';
import { maakIncheck } from './hand/inchecken';
import { zetReisgoed } from './hand/reisgoed';
import type { Draagwijze } from './hand/vasthouden';
import { OPEN, zetVingers } from './hand/vingers';
import { maakPlan, PLAN, reikt, volgPlan, vanuitLijf, zonderDoel } from './werk';
import { buigErheen, zetWerk } from './werken';
import { adem, maakRuimte, zetStaan, zetVliegen, zetZitten } from './standen';

/** Een gebaar begint en eindigt in een kwart seconde. */
const OVERGANG = 1 / 0.25;

/** Een houding, met eventueel zitten terwijl iemand praat, belt of koffie drinkt. */
export interface Personagehouding extends Houding {
  zit?: boolean;
  /** Waar de hand heen gaat bij drukken, pakken, weggooien, handen wassen en schoonmaken: een plek in de wereld. */
  reik?: Plaats;
  /** Waar iemand zijn telefoon houdt om in te checken: vlak boven de lezer, in de wereld. Kan stilstaand en in het voorbijgaan. */
  lezer?: Plaats;
  /** Op de fiets, of met de fiets aan de hand. Wie rijdt, zit waar het zadel is; x en z tellen dan niet. */
  fiets?: MetFiets;
  /** Geef mee zolang iemand op een trap is of er vlak voor of achter: dan komen de voeten op de treden. */
  trap?: Trap;
}

const LAGEN = Object.keys(GEBAREN) as Gebaar[];
export const VASTHOUDEN = { telefoon: LAGEN.indexOf('telefoon'), koffie: LAGEN.indexOf('koffie') };

const ZWAAIEN = LAGEN.indexOf('zwaaien');

const pose = new Float32Array(POSE_MAAT);
const extra = new Float32Array(POSE_MAAT);
const lijf = { x: 0, y: 0, z: 0, hoek: 0, schaal: 1, hoofd: 1 };

/** Waar iemand nu mee bezig is; alles loopt van beeld naar beeld door. */
function maakToestand(eigen: number) {
  return {
    eigen,
    aard: maakAard(eigen),
    tijd: eigen * 60,
    fase: eigen,
    nieuw: true,
    gebaar: 'staan' as Gebaar,
    /** Seconden sinds dit gebaar begon. */
    sinds: 0,
    fluit: 0,
    /** Hoe ver de arm omhoog is voor het vertreksein. */
    sein: 0,
    loop: 0,
    loopt: false,
    zit: 0,
    vlieg: 0,
    helling: 0,
    bocht: 0,
    blik: 0,
    x: 0,
    y: 0,
    z: 0,
    hoek: 0,
    /** De snelheid waar pas en houding nu bij horen; loopt vloeiend mee met de echte. */
    snelheid: 0,
    /** Hoe ver het lijf sinds het vorige beeld vooruitging, in de maat van het lijf. */
    stap: 0,
    om: 0,
    /** Hoe ver iemand in de houding van het poetsen staat. */
    poetst: 0,
    rit: maakRit(),
    traploop: maakTraploop(),
    anker: maakAnker(),
    incheck: maakIncheck(),
    /** Wat iemand draagt, hoe ver de arm al zo staat, en hoe krom de vingers zijn. */
    last: null as Draagwijze | null,
    draagt: 0,
    wijze: 'vast' as Draagwijze,
    vingers: OPEN,
    slok: BEKER,
    doel: new Float32Array(3),
    plan: new Float32Array(PLAN.maat),
    lagen: new Float32Array(LAGEN.length),
    /** Seconden sinds elk gebaar begon; loopt door terwijl het wegzakt. */
    duur: new Float32Array(LAGEN.length),
    mimiek: new Float32Array(MIMIEK.neutraal),
  };
}
type Toestand = ReturnType<typeof maakToestand>;

function volg(s: Toestand, h: Personagehouding, sec: number, schaal: number) {
  const stap = s.nieuw ? 1 : Math.min(1, sec * OVERGANG);
  const schuif = (nu: number, doel: number, tempo = 1) => nu + Math.min(stap * tempo, Math.max(-stap * tempo, doel - nu));
  const duurt = (seconden: number) => (s.nieuw ? 1 : 1 / OVERGANG / seconden);
  const rijdt = s.rit.opFiets;
  const vliegt = !rijdt && h.gebaar === 'vliegen';
  const zit = !vliegt && !rijdt && (h.zit ?? h.gebaar === 'zitten');
  const loopt = !vliegt && !zit && !rijdt && h.snelheid > 0.05;
  const begint = !s.nieuw && loopt && s.loop === 0;
  s.loopt = loopt;
  s.anker.landt = false;
  s.loop = schuif(s.loop, loopt ? 1 : 0, loopt || vliegt || zit || rijdt ? 1 : duurt(DUUR.stoppen));
  s.zit = schuif(s.zit, zit ? 1 : 0, duurt(zit ? DUUR.zitten : DUUR.opstaan));
  s.vlieg = schuif(s.vlieg, vliegt ? 1 : 0);
  // Tijdens het uitlopen de laatste echte snelheid, anders klapt de pas in elkaar.
  const echt = h.snelheid / schaal;
  s.stap = echt * sec;
  if (loopt || vliegt) s.snelheid = vliegt || begint || s.nieuw ? echt : volgTempo(s.snelheid, echt, sec);
  // Uit stilstand staat één voet al goed en zwaait de andere er vlak langs.
  if (begint) s.fase = naastElkaar(echt) + (s.eigen < 0.5 ? 0 : 0.5);
  for (let i = 0; i < s.lagen.length; i++) {
    s.duur[i] = s.lagen[i]! > 0 ? s.duur[i]! + sec : 0;
    s.lagen[i] = schuif(s.lagen[i]!, LAGEN[i] === h.gebaar ? 1 : 0);
  }
  const traag = s.nieuw ? 1 : 1 - Math.exp(-sec * 9);
  const draai = kortsteDraai(h.hoek - s.hoek);
  if (sec > 0 && !s.nieuw) {
    const vooruit = Math.max(h.snelheid * sec, Math.hypot(h.x - s.x, h.z - s.z), 1e-4);
    s.helling += ((loopt ? klem((h.y - s.y) / vooruit, -0.8, 0.8) : 0) - s.helling) * traag;
    s.bocht += (klem(draai / sec, -4, 4) - s.bocht) * traag;
  }
  s.om = Math.min(1, Math.max(0, Math.abs(s.bocht) - 0.5)) * (1 - s.loop) * (1 - s.zit) * (1 - s.vlieg) * (1 - s.rit.rijdt);
  s.blik += ((h.blik ?? 0) - s.blik) * (s.nieuw ? 1 : 1 - Math.exp(-sec * 6));
  if (loopt) {
    s.fase = volgTraploop(s.traploop, h, s.fase, echt, s.helling, schaal, sec, s.aard, s.snelheid);
    const los = s.nieuw || begint || s.traploop.trap !== null;
    volgAnker(s.anker, s.fase, s.snelheid, s.traploop.pas, s.stap, draai, opzij(h, s) / schaal, los);
  } else s.fase = (s.fase + s.om * sec * 1.5) % 1;
  s.tijd += sec;
  s.sinds = s.gebaar === h.gebaar ? s.sinds + sec : 0;
  s.gebaar = h.gebaar;
  s.draagt = schuif(s.draagt, s.last ? 1 : 0);
  s.poetst = schuif(s.poetst, h.gebaar === 'schoonmaken' ? 1 : 0);
  s.fluit = schuif(s.fluit, fluitBijMond(h.gebaar, s.sinds) ? 1 : 0, duurt(DUUR.arm));
  s.sein = schuif(s.sein, armOmhoog(h.gebaar, s.sinds) ? 1 : 0, duurt(DUUR.arm));
  [s.x, s.y, s.z, s.hoek, s.nieuw] = [h.x, h.y, h.z, h.hoek, false];
}

/** Staan, lopen, zitten en vliegen lopen in elkaar over. */
function zetStand(s: Toestand, h: Personagehouding, drager: Drager, sec: number) {
  zetStaan(pose, s.tijd, s.eigen, drager.oud, s.aard);
  staOpTreden(s.traploop, pose, h, drager.schaal, sec);
  if (s.loop > 0) {
    const treden = zoekTreden(s.traploop, h, s.fase, s.snelheid, drager.schaal, s.loopt ? s.stap : 0);
    zetGang(extra, s.fase, s.snelheid, s.helling, treden, matig(s.aard, s.traploop.vrij), s.anker);
    dempBekken(s.traploop, extra, sec);
    if (treden) onthoudTreden(s.traploop, h, drager.schaal);
    if (drager.oud) extra[POSE.rugBuig]! -= 0.2;
    if (s.loopt) mengPose(pose, extra, vloeiend(s.loop));
    else {
      // Wie links in de lucht heeft, zet links neer.
      const links = s.fase >= staandeel(s.snelheid);
      const [eerst, dan] = links ? [POSE.voetL, POSE.voetR] : [POSE.voetR, POSE.voetL];
      mengStoppen(pose, extra, 1 - s.loop, eerst, dan);
    }
  }
  if (s.zit > 0) {
    zetZitten(extra, s.tijd, s.eigen, drager.schaal);
    mengZitten(pose, extra, s.zit);
  }
  if (s.vlieg > 0) {
    zetVliegen(extra, s.tijd, s.eigen, s.snelheid);
    mengPose(pose, extra, vloeiend(s.vlieg));
  }
  if (s.rit.rijdt > 0) {
    zetFietsen(extra, s.rit);
    mengPose(pose, extra, vloeiend(s.rit.rijdt));
    if (s.rit.rijdt < 1) zwaaiBeen(pose, s.rit.rijdt);
  }
  // Omdraaien op de plek gaat met kleine pasjes.
  if (s.om > 0) {
    pose[POSE.voetL + VOET.y]! += s.om * 0.045 * Math.max(0, Math.sin(s.fase * Math.PI * 2));
    pose[POSE.voetR + VOET.y]! += s.om * 0.045 * Math.max(0, -Math.sin(s.fase * Math.PI * 2));
  }
}

function zetLagen(s: Toestand, drager: Drager) {
  maakRuimte(pose, drager.ruim);
  zetDraagarm(pose, s.wijze, draagtLinks(drager), vloeiend(s.draagt) * (1 - s.vlieg));
  if (drager.inHand !== 'niets' && s.vlieg < 0.5 && s.rit.rijdt + s.rit.duwt + s.draagt < 0.1) {
    const nr = VASTHOUDEN[drager.inHand];
    let vrij = 1;
    for (let i = 0; i < s.lagen.length; i++) if (i !== nr) vrij = Math.min(vrij, 1 - s.lagen[i]!);
    s.lagen[nr] = Math.max(s.lagen[nr]!, vrij);
  }
  for (let i = 0; i < s.lagen.length; i++) {
    if (s.lagen[i]! > 0) GEBAREN[LAGEN[i]!]!(pose, vloeiend(s.lagen[i]!), s.tijd, s.eigen, s.duur[i]!, drager.fluit === true);
  }
  if (drager.fluit && s.sein > 0) seinen(pose, vloeiend(s.sein), s.tijd);
  if (s.draagt > 0) zetVingers(pose, draagtLinks(drager), s.vingers, vloeiend(s.draagt));
  adem(pose, s.tijd, s.eigen, 1 + s.loop * s.snelheid * 0.4);
  // Leunt in de bocht, en kijkt met eerst de ogen, dan het hoofd, dan het lijf.
  const vaart = Math.min(1, s.snelheid / 4) * Math.max(s.loop, s.vlieg);
  pose[POSE.bekkenRol]! -= s.bocht * 0.07 * vaart;
  pose[POSE.rugRol]! -= s.bocht * 0.05 * vaart;
  pose[POSE.hoofdDraai]! -= Math.min(0.8, Math.max(-0.8, s.blik * 0.85 + s.bocht * 0.1));
  // Even een blik op de lezer.
  const lees = vloeiend(s.incheck.uit);
  pose[POSE.hoofdKnik]! -= 0.24 * lees;
  pose[POSE.hoofdDraai]! -= 0.26 * lees;
  // Wat de nek niet haalt, draait het lijf mee.
  const nek = Math.min(0.8, Math.max(-0.8, s.blik * 0.85));
  pose[POSE.rugDraai]! -= Math.min(0.7, Math.max(-0.7, s.blik - nek));
}

/** Zoekt uit waar het ding zit, gezien vanuit het lijf, en laat handen en gereedschap erheen gaan. */
function volgWerk(s: Toestand, h: Personagehouding, sec: number, { schaal, gereedschap = 'geen' }: Drager, meteen: boolean) {
  if (reikt(h.gebaar)) {
    if (h.reik) vanuitLijf(h, h.reik, schaal, s.doel);
    else s.doel.set(zonderDoel(h.gebaar, gereedschap));
  }
  maakPlan(h.gebaar, s.sinds, gereedschap, s.doel);
  volgPlan(s.plan, sec, meteen);
}

function zetBagage(s: Toestand, h: Personagehouding, drager: Drager) {
  // Met een fiets in de hand blijven koffer, stok en dweil even weg.
  const thuis = 1 - Math.min(1, s.rit.rijdt + s.rit.duwt);
  const w = (1 - s.vlieg) * thuis;
  zetWerk(pose, s.plan, drager.gereedschap ?? 'geen', s.poetst, w);
  if (drager.fluit) zetFluit(pose, s.fluit, drager.bol);
  else zetReisgoed(pose, drager, vloeiend(s.loop), s.zit, w, thuis);
  // Wie rechts iets draagt, checkt in met links.
  s.incheck.zet(pose, h.hoek, s.draagt > 0 && !drager.koffer && !drager.stok, w * (1 - s.rit.rijdt));
}

function zetGezicht(s: Toestand, h: Personagehouding, uit: Float32Array, begin: number, sec: number) {
  const doel = MIMIEK[h.gezicht ?? 'neutraal'];
  const deel = Math.min(1, sec * 8);
  for (let i = 0; i < 5; i++) s.mimiek[i]! += (doel[i]! - s.mimiek[i]!) * deel;
  const praat = s.lagen[0]! > 0 ? spraak(s.tijd, s.eigen) * s.lagen[0]! : 0;
  uit[begin] = s.mimiek[0]! * knipper(s.tijd, s.eigen);
  uit[begin + 1] = Math.max(s.mimiek[1]!, praat);
  uit[begin + 2] = s.mimiek[2]!;
  uit[begin + 3] = s.mimiek[3]! + praat * 0.3;
  uit[begin + 4] = s.mimiek[4]!;
  const zoek = Math.sin(Math.floor(s.tijd * 0.7 + s.eigen * 9) * 12.9) * 0.35;
  uit[begin + 5] = Math.min(1, Math.max(-1, ((h.blik ?? 0) - s.blik) * 1.6 + zoek * (1 - s.lagen[0]!)));
  uit[begin + 6] = -s.lagen[VASTHOUDEN.telefoon]! * 0.9;
  uit[begin + 7] = pose[POSE.wapper]!;
  uit[begin + 8] = pose[POSE.wangen]!;
  uit[begin + 9] = vloerOnder(s.traploop, h, 0, s.loopt);
  uit[begin + 10] = vloerOnder(s.traploop, h, 1, s.loopt);
}

/** Onthoudt per persoon waar die mee bezig is en maakt er elk beeld een skelet van. `eigen` (0 tot 1) houdt mensen uit de maat. */
export function maakBeweger(eigen: number) {
  const s = maakToestand(eigen);
  return {
    /** Hoe ver een voorwerp al in de hand ligt. */
    houdt: (nr: number) => Math.max(s.lagen[nr]!, nr === VASTHOUDEN.telefoon ? s.incheck.uit : 0) * (1 - s.draagt),
    /** Vertelt wat er in de hand ligt; `null` is niets. */
    landt: () => s.anker.landt,
    draag(wijze: Draagwijze | null, vingers = s.vingers, slok = BEKER) {
      s.last = wijze;
      s.vingers = vingers;
      s.slok = slok;
      if (wijze) s.wijze = wijze;
    },
    beweeg(h: Personagehouding, sec: number, drager: Drager, uit: Float32Array, begin: number) {
      const meteen = s.nieuw;
      volgRit(s.rit, h, sec, drager.schaal, meteen);
      volg(s, h, sec, drager.schaal);
      s.incheck.volg(h, sec, drager.schaal, meteen);
      volgWerk(s, h, sec, drager, meteen);
      zetStand(s, h, drager, sec);
      zetLagen(s, drager);
      buigErheen(pose, s.plan, s.zit, drager.gereedschap === 'dweil' || drager.gereedschap === 'grijper' ? s.poetst : 0);
      lijf.x = s.rit.x;
      lijf.y = s.rit.y;
      lijf.z = s.rit.z;
      lijf.hoek = s.rit.hoek;
      lijf.schaal = drager.schaal;
      lijf.hoofd = drager.hoofd;
      zetBotten(pose, lijf);
      zetBagage(s, h, drager);
      const slok = vloeiend(s.lagen[VASTHOUDEN.koffie]!) * slokdeel(s.tijd, s.eigen, s.duur[VASTHOUDEN.koffie]!);
      if (!draagtLinks(drager) || s.draagt === 0) zetSlok(pose, slok, s.slok);
      houdFiets(pose, s.rit, vloeiend(Math.max(s.lagen[ZWAAIEN]!, s.fluit)));
      schrijfBotten(uit, begin);
      zetGezicht(s, h, uit, begin + AANTAL_BOTTEN * BOTMAAT, sec);
    },
  };
}

export type Beweger = ReturnType<typeof maakBeweger>;
