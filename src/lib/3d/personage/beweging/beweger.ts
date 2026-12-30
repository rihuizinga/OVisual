import { klem, kortsteDraai, vloeiend } from '@/lib/rekenen/getal';
import { AANTAL_BOTTEN } from '../vorm/skelet';
import { schrijfBotten, zetBotten } from './botten';
import { BOTMAAT } from './gewrichten';
import { matig } from './aard';
import { houdFiets, volgRit, zetFietsen, zwaaiBeen } from './fietsen';
import { dempBekken, onthoudTreden, volgTraploop, staOpTreden, vloerOnder, zoekTreden } from './trap';
import { begintOpTrap, laatTrapLos } from './trap';
import { opzij, volgAnker, volgTempo } from './anker';
import { zetGang } from './gang';
import { gangtempo, kiesGang, rendeel, naastElkaar, staandeel } from './lopen/tempo';
import { armOmhoog, fluitBijMond, GEBAREN, seinen, slokdeel } from './gebaren';
import { zetFluit } from './hand/fluit';
import { schrijfGezicht } from './mimiek';
import { DUUR, mengStoppen, mengZitten } from './overgang';
import { mengPose, POSE, POSE_MAAT, VOET } from './pose';
import { draagtLinks, zetDraagarm } from './hand/dragen';
import type { Drager, Personagehouding } from './hand/drager';
import { BEKER, zetSlok } from './hand/drinken';
import { zetReisgoed } from './hand/reisgoed';
import { legKlaphanden } from './hand/klappen';
import type { Draagwijze, Greep } from './hand/vasthouden';
import { zetVingers } from './hand/vingers';
import { volgWerk } from './werk';
import { LAGEN, maakToestand, type Toestand } from './toestand/toestand';
import { buigErheen, zetWerk } from './werken';
import { volgPlaats, zetPasjes } from './zitten/plaatsnemen';
import { AF, vrijeHanden, zetRugzak } from './zitten/rugzak';
import { legZithanden, STOEL, voetenVoor, zetZitten } from './zitten/zitten';
import { faseNa, steunOpPoort, tempoNa, volgSprong, zetSprong } from './springen/springen';
import { heeftHandenVol, legRolstoel, volgRolstoel, zetRolstoel } from './rolstoel/rolstoel';
import { legWachthanden } from './wachten/wachten';
import { adem, leunEnKijk, maakRuimte, zetStaan, zetVliegen } from './standen';
import { zetVal } from './vallen';

/** Een gebaar begint en eindigt in een kwart seconde. */
const OVERGANG = 1 / 0.25;
/** Zo klein is een hoofd dat niet in beeld hoort; nul kan niet, want dan klopt het licht niet meer. */
const WEG = 0.001;

export type { Personagehouding };

export const VASTHOUDEN = { telefoon: LAGEN.indexOf('telefoon'), koffie: LAGEN.indexOf('koffie') };

const [ZWAAIEN, WACHTEN, KLAPPEN] = [LAGEN.indexOf('zwaaien'), LAGEN.indexOf('wachten'), LAGEN.indexOf('klappen')];

const pose = new Float32Array(POSE_MAAT);
const extra = new Float32Array(POSE_MAAT);
const lijf = { x: 0, y: 0, z: 0, hoek: 0, schaal: 1, hoofd: 1 };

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
  if (zit || h.zitvlak) s.vlak = h.zitvlak ?? STOEL;
  const zakt = volgPlaats(s.plaats, h, zit, sec, s.zit, schaal, s.nieuw, voetenVoor(s.vlak, schaal)) && zit;
  s.zit = schuif(s.zit, zakt ? 1 : 0, duurt(zit ? DUUR.zitten : loopt ? DUUR.wegrennen : DUUR.opstaan));
  s.vlieg = schuif(s.vlieg, vliegt ? 1 : 0);
  // Tijdens het uitlopen de laatste echte snelheid, anders klapt de pas in elkaar.
  const echt = h.snelheid / schaal;
  s.stap = echt * sec;
  const tempo = vliegt ? echt : kiesGang(gangtempo(h.snelheid, schaal), s.nieuw ? 0 : s.snelheid);
  if (loopt || vliegt) s.snelheid = vliegt || begint || s.nieuw ? tempo : volgTempo(s.snelheid, tempo, sec);
  // Uit stilstand staat één voet al goed en zwaait de andere er vlak langs.
  if (begint) s.fase = naastElkaar(tempo) + (s.eigen < 0.5 ? 0 : 0.5);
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
  const stil = s.plaats.deel < 1 ? 0 : 1 - s.loop;
  s.om = Math.min(1, Math.max(0, Math.abs(s.bocht) - 0.5)) * stil * (1 - s.zit) * (1 - s.vlieg) * (1 - s.rit.rijdt);
  s.blik += ((h.blik ?? 0) - s.blik) * (s.nieuw ? 1 : 1 - Math.exp(-sec * 6));
  if (loopt) {
    s.fase = volgTraploop(s.traploop, h, s.fase, echt, s.helling, schaal, sec, s.aard, s.snelheid, tempo);
    const los = s.nieuw || begint || s.traploop.trap !== null || s.sprong.t >= 0;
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

/** Aan de piano gaat het hoofd pas weg als de handen op de toetsen liggen: tijdens het gaan zitten zie je iemand nog van achteren. */
const hoofdloos = (s: Toestand, { zonderHoofd }: Personagehouding) =>
  (zonderHoofd === 'zittend' ? s.handen.ligt() === 1 : zonderHoofd === true);

/** Staan, lopen, zitten en vliegen lopen in elkaar over. */
function zetStand(s: Toestand, h: Personagehouding, drager: Drager, sec: number) {
  zetStaan(pose, s.tijd, s.eigen, drager.oud, s.aard);
  staOpTreden(s.traploop, pose, h, drager.schaal, sec, s.loop === 1);
  zetPasjes(pose, s.plaats, h.hoek, drager.schaal);
  if (s.loop > 0) {
    const treden = zoekTreden(s.traploop, h, s.fase, s.snelheid, drager.schaal, s.loopt ? s.stap : 0);
    zetGang(extra, s.fase, s.snelheid, s.helling, treden, matig(s.aard, s.traploop.vrij), s.anker);
    dempBekken(s.traploop, extra, sec, rendeel(s.snelheid));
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
    zetZitten(extra, s.tijd, s.eigen, drager.schaal, s.vlak);
    mengZitten(pose, extra, s.zit, s.plaats.vooraan, voetenVoor(s.vlak, drager.schaal));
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
  maakRuimte(pose, drager.ruim, drager.zijtas);
  zetDraagarm(pose, s.wijze, draagtLinks(drager), vloeiend(s.draagt) * (1 - s.vlieg));
  if (drager.inHand !== 'niets' && s.vlieg < 0.5 && s.rit.rijdt + s.rit.duwt + s.draagt < 0.1 && !heeftHandenVol(s.stoel)) {
    const nr = VASTHOUDEN[drager.inHand];
    let vrij = 1 - s.onderweg.bezig();
    for (let i = 0; i < s.lagen.length; i++) if (i !== nr) vrij = Math.min(vrij, 1 - s.lagen[i]!);
    s.lagen[nr] = Math.max(s.lagen[nr]!, vrij);
    if (!s.incheck.links) s.lagen[nr] = Math.min(s.lagen[nr]!, 1 - s.incheck.uit);
  }
  const zit = Math.max(s.zit, s.stoel.zit);
  for (let i = 0; i < s.lagen.length; i++) {
    const eigen = i === WACHTEN ? s.wacht : s.eigen;
    if (s.lagen[i]! > 0) GEBAREN[LAGEN[i]!]!(pose, vloeiend(s.lagen[i]!), s.tijd, eigen, s.duur[i]!, drager.fluit === true, zit);
  }
  if (drager.fluit && s.sein > 0) seinen(pose, vloeiend(s.sein), s.tijd);
  if (s.draagt > 0) zetVingers(pose, draagtLinks(drager), s.vingers, vloeiend(s.draagt));
  adem(pose, s.tijd, s.eigen, 1 + s.loop * s.snelheid * 0.4);
  leunEnKijk(pose, s, Math.min(1, s.snelheid / 4) * Math.max(s.loop, s.vlieg));
}

function zetBagage(s: Toestand, h: Personagehouding, drager: Drager) {
  // Met een fiets of rolstoel in de hand blijven koffer, stok en dweil even weg.
  const thuis = s.sprong.t >= 0 ? 0 : 1 - Math.min(1, s.rit.rijdt + s.rit.duwt + s.stoel.duwt);
  const w = (1 - s.vlieg) * thuis;
  legWachthanden(pose, vloeiend(s.lagen[WACHTEN]!) * w * (1 - s.loop) * (1 - s.zit), s.wacht, drager);
  const vrij = vrijeHanden(s.lagen, s.draagt, VASTHOUDEN, 1 - s.onderweg.leest());
  legZithanden(pose, s.zit, s.vlak, s.eigen, drager, vrij);
  zetRugzak(pose, Math.max(s.zit, s.stoel.zit), s.handen.ligt(), drager, vrij, s.vlak.hoog);
  const rechtsVol = Math.max(s.draagt, s.lagen[VASTHOUDEN.telefoon]!, s.lagen[VASTHOUDEN.koffie]!);
  s.onderweg.legOpTafel(pose, h, drager.schaal, 1 - rechtsVol, s.lagen[0]!);
  zetWerk(pose, s.plan, drager.gereedschap ?? 'geen', s.poetst, w, s.tilt);
  if (drager.fluit) zetFluit(pose, s.fluit, drager.bol);
  else zetReisgoed(pose, drager, vloeiend(s.loop), s.zit, w, thuis);
  legRolstoel(pose, s.stoel, drager.schaal, vrij);
  // Wie duwt of piano speelt, heeft zijn handen niet vrij.
  legKlaphanden(pose, h.duwt || h.handen ? 0 : vloeiend(s.lagen[KLAPPEN]!) * w, h.klap, Math.max(s.zit, s.stoel.zit), s.eigen, drager);
  s.incheck.zet(pose, h.hoek, w * (1 - s.rit.rijdt));
  s.controle.zet(pose, h.hoek, w * (1 - s.rit.rijdt), drager.bol);
}

function zetGezicht(s: Toestand, h: Personagehouding, uit: Float32Array, begin: number, sec: number) {
  schrijfGezicht(s, h, s.lagen[0]!, Math.max(s.lagen[VASTHOUDEN.telefoon]!, s.onderweg.leest()), uit, begin, sec);
  s.onderweg.gezicht(uit, begin);
  uit[begin + 7] = pose[POSE.wapper]!;
  uit[begin + 8] = pose[POSE.wangen]!;
  uit[begin + 9] = vloerOnder(s.traploop, h, 0, s.loopt);
  uit[begin + 10] = vloerOnder(s.traploop, h, 1, s.loopt);
  uit[begin + 11] = s.stoel.zit || s.zit > AF ? 0.5 + Math.max(s.zit, s.stoel.zit) / 2 : 0;
  uit.set(s.handen.vingers, begin + 12);
  s.wijzer.strek(uit, begin + 12);
}

/** Onthoudt per persoon waar die mee bezig is en maakt er elk beeld een skelet van. `eigen` (0 tot 1) houdt mensen uit de maat. */
export function maakBeweger(eigen: number) {
  const s = maakToestand(eigen);
  return {
    /** Hoe ver een voorwerp al in de hand ligt. */
    houdt(nr: number) {
      const leest = nr === VASTHOUDEN.telefoon ? s.incheck.toont() * (1 - s.lagen[VASTHOUDEN.koffie]!) : 0;
      return Math.max(s.lagen[nr]!, leest) * (1 - s.draagt);
    },
    /** Wat iemand bij een kaartcontrole in de hand heeft; `leeg` als de hand onderweg is naar de zak. */
    controleert: () => s.controle.ding(),
    /** Ligt er een boek in de handen? */
    leest: () => s.onderweg.leest() > 0.45,
    landt: () => s.anker.landt,
    /** Vertelt wat er in de hand ligt; `null` is niets. */
    draag(wijze: Draagwijze | null, vingers = s.vingers, slok = BEKER, greep: Greep | null = null) {
      [s.last, s.vingers, s.slok, s.greep] = [wijze, vingers, slok, greep];
      if (wijze) s.wijze = wijze;
    },
    beweeg(echt: Personagehouding, sec: number, drager: Drager, uit: Float32Array, begin: number) {
      const meteen = s.nieuw;
      const h = volgRolstoel(s.stoel, echt, sec, drager, meteen);
      begintOpTrap(s.traploop, h);
      volgRit(s.rit, h, sec, drager.schaal, meteen);
      volgSprong(s.sprong, h, drager.schaal, s.aard);
      volg(s, h, sec, drager.schaal);
      if (s.sprong.t >= 0 && !s.sprong.nieuw) [s.fase, s.snelheid, s.loop] = [faseNa(s.sprong), tempoNa(s.sprong), 1];
      s.incheck.volg(h, sec, drager, s.draagt, s.last && s.greep, meteen);
      s.controle.volg(h, sec, drager.schaal, s.lagen[VASTHOUDEN.telefoon]! > 0.6, meteen);
      s.wijzer.volg(h, sec, drager.schaal, meteen);
      s.onderweg.volg(h, sec, drager.schaal, s.zit, s.lagen[VASTHOUDEN.telefoon]! + s.lagen[VASTHOUDEN.koffie]! + s.draagt > 0, meteen);
      if (h.gebaar === 'wachten') s.wacht = h.armen === 'over elkaar' ? 0 : s.eigen;
      volgWerk(s, h, sec, drager, meteen);
      // Eerst op de kruk, dan pas de handen naar de toetsen.
      s.handen.volg(s.plaats.deel < 1 || Math.hypot(...s.plaats.uit) > 0.02 ? undefined : h.handen, h, sec, drager.schaal);
      zetStand(s, h, drager, sec);
      zetRolstoel(pose, s.stoel, s.tijd, s.eigen, drager.schaal);
      zetLagen(s, drager);
      buigErheen(pose, s.plan, s.zit, drager.gereedschap === 'dweil' || drager.gereedschap === 'grijper' ? s.poetst : 0);
      s.wijzer.draai(pose);
      s.onderweg.buig(pose, s.tijd, s.eigen, s.zit);
      s.controle.buig(pose, Math.max(s.zit, s.stoel.zit));
      const [opzij, diep, draai] = s.plaats.uit;
      [lijf.x, lijf.y, lijf.z, lijf.hoek] = [s.rit.x + opzij, s.rit.y, s.rit.z + diep, s.rit.hoek + draai];
      [lijf.schaal, lijf.hoofd] = [drager.schaal, hoofdloos(s, h) ? WEG : drager.hoofd];
      s.handen.wieg(pose, h.balie);
      zetSprong(s.sprong, pose, vloeiend(Math.max(s.draagt, s.lagen[VASTHOUDEN.telefoon]!, s.lagen[VASTHOUDEN.koffie]!)));
      if (h.val) zetVal(pose, h.val);
      zetBotten(pose, lijf);
      steunOpPoort(s.sprong, pose);
      zetBagage(s, h, drager);
      const slok = vloeiend(s.lagen[VASTHOUDEN.koffie]!) * slokdeel(s.tijd, s.eigen, s.duur[VASTHOUDEN.koffie]!);
      if (!draagtLinks(drager) || s.draagt === 0) zetSlok(pose, slok, s.slok);
      houdFiets(pose, s.rit, vloeiend(Math.max(s.lagen[ZWAAIEN]!, s.fluit)));
      s.handen.leg(pose);
      s.onderweg.zet(pose, h, drager.schaal, s.vlak.hoog);
      s.wijzer.zet(pose, h.hoek, (1 - s.vlieg) * (1 - s.rit.rijdt));
      schrijfBotten(uit, begin);
      zetGezicht(s, h, uit, begin + AANTAL_BOTTEN * BOTMAAT, sec);
      laatTrapLos(s.traploop);
    },
  };
}

export type Beweger = ReturnType<typeof maakBeweger>;
