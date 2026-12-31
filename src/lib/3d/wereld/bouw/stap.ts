import { bijStadsrand } from '@/services/omgeving/stadsdelen';
import * as THREE from 'three';
import { STIL, type Stuur } from '@/lib/3d/wereld/bediening';
import { inTrein, meeNaar } from '../halte/berichten';
import type { Gebruik } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { STIL_MS } from '@/lib/3d/wereld/meekijken';
import { maakRoer } from '@/lib/3d/wereld/roer';
import type { Houding, Plaats } from '@/lib/3d/wereld/typen';
import { OPSTIJG_M } from '@/lib/3d/wereld/zoom';
import { zetDoorkijk } from '../../materiaal/doorkijk';
import { zetErvoor } from '../../personage/ervoor';
import { zetKijk } from '../../personage/zicht/kijk';
import { maakFietsmelding } from '../fiets/metFiets';
import { kijkNaarIngang, type Acties } from '../spel/acties';
import type { Wereldbouw } from '../spel/bouwWereld';
import { stadsplek } from '../waar/stadsdoelen';
import { KAART_OP, maakStraatmelding, STADSGRENS, STRATEN_LADEN } from '../waar/straatmelding';
import { waarBenIk } from '../waar/waarBenIk';
import { BEGINMELDING, type Luisteraars, type Wereldmelding } from './luisteraars';
import { maakLevensstap } from './levensstap';
import { opStraat } from './voetgangers';

/** Tot hier vlieg je nog boven het station zelf. */
const BIJ_STATION_M = 1500;
/** Zoveel milliseconden per beeld zoeken we in de trein alvast uit hoe je erin loopt. */
const KIJKT = new THREE.Vector3();
const TREINWERK_MS = 2;
/** Voor een kolom of deurpost is een smaller gat genoeg dan voor een hele gevel. */
const SMAL_GAT = 0.45;
/** Zo lang kijk je onder het autorijden opzij nadat je hebt geveegd. */
const BLIK_S = 1;

export interface Invoer {
  /** Zoals je duim, toetsen of knoppen het zeggen. */
  stuur: Stuur;
  /** Draaien met de knoppen, in radialen per seconde. */
  draaien: number;
}

/** Zegt waar je bent, alleen als dat verandert. */
function maakMelder(bouw: Wereldbouw, { wandeling }: Acties, bijMelding: Luisteraars['bijMelding']) {
  const { station, speler, ligging, kijker, omgeving, poortgang, halte, bussen, boot, controle, fiets, landing, bordlezer } = bouw;
  let melding = BEGINMELDING;
  const inStad = stadsplek(station.midden, station.code);

  function waarVlieg(ik: Plaats): string {
    const ver = ligging.verStation(ik);
    if (ver < BIJ_STATION_M) return `Je vliegt boven station ${station.naam}.`;
    return `Je vliegt op ${Math.round(ver / 1000)} kilometer van station ${station.naam}.`;
  }

  function waarNu(ik: Plaats, vliegt: boolean): string {
    const rit = halte.rit();
    const volgende = rit?.volgende ?? meeNaar(halte.mijn());
    if (volgende) return inTrein(speler.bezig() === 'zitten', volgende.naam);
    const inBus = bussen?.waar(speler.bezig() === 'zitten');
    const vaart = boot?.waar();
    if (inBus || vaart) return inBus ?? vaart!;
    return vliegt ? waarVlieg(ik) : (waarBenIk(station, ik, inStad(ik)) ?? melding.waar);
  }

  /** Van het wegrijden tot je stilstaat, dus ook als je een station al ziet. */
  function mijnRit(): Pick<Wereldmelding, 'trein' | 'volgende'> {
    const rit = halte.rit();
    if (rit) return { trein: rit.naam, volgende: rit.volgende.naam };
    const mijn = halte.treinen().find(({ ikBinnen, fase }) => ikBinnen && fase !== 'staat');
    if (!mijn) return { trein: null, volgende: null };
    return { trein: mijn.naam, volgende: mijn.fase === 'komt' ? station.naam : (mijn.mee?.volgende?.naam ?? null) };
  }

  return (ik: Plaats) => {
    const vliegt = speler.bezig() === 'vliegen';
    const waar = waarNu(ik, vliegt);
    const kanNietLanden = vliegt && !landing.bezig() && kijker.zoom() <= OPSTIJG_M && omgeving.landing(ik) === null;
    const nieuw = {
      school: bouw.schoolpoorten?.ververs(ligging.inStation(ik),
        speler.bezig() === 'lopen' && ligging.thuis() && !landing.bezig() && !fiets.heeft()
        && !bouw.auto.rijdt() && !halte.binnen() && !bussen?.binnen() && !boot?.binnen()) ?? null,
      waar, vliegt, kanNietLanden, doel: wandeling.doel() ?? fiets.tocht.doel(),
      ingecheckt: poortgang.ingecheckt(), tegenover: Boolean(controle?.dingen()), leest: bordlezer.tekst(),
      ...mijnRit(),
    };
    if ((Object.keys(nieuw) as (keyof typeof nieuw)[]).every((deel) => nieuw[deel] === melding[deel])) return;
    bijMelding((melding = nieuw));
  };
}

/** Rondkijken met je vinger of een knop: je personage draait mee, zodat je er altijd achter blijft. */
export const maakDraai = ({ speler, kijker }: Wereldbouw) => (hoek: number, helling: number) => {
  speler.draai(hoek);
  kijker.draai(hoek, helling);
};

interface Doen {
  acties: Acties;
  gebruik: Gebruik;
  draai: (hoek: number, helling: number) => void;
}

/** Heb je een fiets bij je, dan stuur je die. Geeft je houding ermee, of null als je geen fiets hebt. */
function maakFietsstap(
  { speler, kijker, halte, bussen, fiets }: Wereldbouw, invoer: Invoer, draai: Doen['draai'], bijBericht: Luisteraars['bijBericht'],
) {
  const zegFiets = maakFietsmelding(bijBericht);
  let hadFiets = false;
  return (sec: number) => {
    const opFiets = halte.rit() ? null : fiets.ververs(sec, invoer.stuur, invoer.draaien, kijker.opzij());
    if (opFiets) zegFiets(bussen?.bedienbaar(opFiets) ?? [], opFiets.snelheid);
    // Zet je de fiets neer, dan sta je meteen gekeerd naar waar je keek.
    if (hadFiets && !opFiets) speler.draai(kijker.opzij());
    hadFiets = opFiets !== null;
    // Stilstaand met een fiets kijk je met de knoppen rond; rijdend stuur je ermee.
    if (invoer.draaien && !(opFiets && opFiets.snelheid > STIL_MS)) draai(invoer.draaien * sec, 0);
    return opFiets;
  };
}

/** Fietsen of autorijden: allebei neemt het je personage mee. Geeft je houding, of null als je loopt. */
function maakRijstap(bouw: Wereldbouw, invoer: Invoer, draai: Doen['draai'], bijBericht: Luisteraars['bijBericht']) {
  const { auto, fiets, halte } = bouw;
  const fietsstap = maakFietsstap(bouw, invoer, draai, bijBericht);
  return (sec: number) => {
    const inAuto = halte.rit() ? null : auto.ververs(sec, invoer.stuur, invoer.draaien);
    if (!inAuto) {
      const opFiets = fietsstap(sec);
      return { rijdend: opFiets, opFiets, rondkijken: opFiets ? fiets.rondkijken() : undefined };
    }
    if (invoer.draaien && inAuto.snelheid === 0) draai(invoer.draaien * sec, 0);
    return { rijdend: inAuto, opFiets: null, rondkijken: Math.abs(inAuto.snelheid) > STIL_MS ? BLIK_S : Infinity };
  };
}

/** Jij: lopen, zitten of vliegen, en de camera erachter. Geeft hoe je er nu bij staat. */
function maakIkstap(bouw: Wereldbouw, invoer: Invoer, { acties: { wandeling, vlucht }, draai }: Doen, { bijBericht }: Luisteraars) {
  const { station, speler, kijker, toneel, omgeving, piano, volgKasten, zitten, reizigers, poortgang } = bouw;
  const { halte, bussen, auto, boot, landing, bordlezer } = bouw;
  const [roer, rijstap] = [maakRoer(), maakRijstap(bouw, invoer, draai, bijBericht)];
  const meldStraat = maakStraatmelding((plek) => {
    if (!station.metStraten || plek.y <= -0.5 || station.binnen(plek)) return null;
    if (!station.straat.ligt()) return STRATEN_LADEN;
    const grens = bijStadsrand(station.code, plek);
    // In de stad komt er achter elke rand nog een buurt; die is dan onderweg.
    return grens ? STADSGRENS : !station.straat.bijRand(plek) ? null : grens === null ? KAART_OP : STRATEN_LADEN;
  }, bijBericht);
  /** Bij het begin volg je een vaste baan naar precies je beginplek, ook als je elders op straat ruimer zou staan. */
  const landend = { ...omgeving, landing: landing.onder, dicht: undefined };
  return (sec: number) => {
    const landt = landing.bezig();

    const { rijdend, opFiets, rondkijken } = rijstap(sec);
    const vloog = speler.bezig() === 'vliegen';
    const { draai: bocht, stuur } = roer(sec, rijdend || landt ? STIL : invoer.stuur, speler.stuurwijze());
    const stuurt = stuur.vooruit !== 0 || stuur.opzij !== 0;
    kijker.kijk.hoek += bocht;
    vlucht?.stap(sec, stuurt || invoer.draaien !== 0 || landt);
    const vloer = vlucht?.vloer();
    const waarin = landt ? landend : vloer ? { ...omgeving, landing: () => vloer, dicht: undefined } : omgeving;
    // Wie zit en gaat lopen, staat eerst op. Niet op een varende boot.
    if (stuurt && !boot?.binnen() && speler.bezig() === 'zitten') zitten.staOp();
    const lopend = () => poortgang.spring(
      sec, speler.ververs(sec, stuur, kijker.kijk.hoek, kijker.zoom(), waarin), stuurt,
    );
    const houding = rijdend ?? lopend();
    if (vloog && !landt && !vloer && speler.bezig() === 'lopen') kijkNaarIngang(bouw, houding);
    wandeling.ververs(stuur);
    const loopt = speler.bezig() === 'lopen';
    if (!halte.rit()) {
      meldStraat(sec, houding, loopt && stuurt);
      poortgang.ververs(sec, houding.snelheid, loopt && stuurt);
    }
    const spelend = piano?.ververs(sec);
    kijker.zetVast(piano?.camera() ?? bordlezer.camera());
    volgKasten(sec, houding);
    const zit = speler.bezig() === 'zitten' || speler.rijdt();
    const soort = { zit, laag: bussen?.binnen() ?? false, deur: bussen?.doorDeur(houding, speler.onderweg()) ?? false };
    kijker.zit(speler.stoel());
    kijker.ververs(sec, houding, loopt ? { ...houding, opRoute: speler.onderweg() || rijdend !== null, rondkijken } : null, soort);
    const kijktMee = (loopt || opFiets) && !auto.rijdt() && !kijker.doorEigenOgen();
    zetDoorkijk(kijktMee ? houding : null, Math.max(station.ruimte.bijDeur?.(houding) ?? 0, SMAL_GAT * kijker.langsSmal()));
    zetErvoor(kijktMee ? toneel.camera.position : null, houding);
    // In de trein en de bus zie je iedereen ook weerspiegeld in de ruit.
    zetKijk(halte.binnen() || bussen?.binnen() ? null : toneel.camera);
    const [stoel, { praat }] = [speler.stoel(), reizigers];
    const inTrein = halte.binnen();
    praat?.kader(sec, houding, stoel || inTrein ? { stoel: houding, inTrein, staat: !stoel } : null);
    return { houding: stoel ? { ...houding, blik: praat?.blik(houding) } : houding, loopt, spelend, rijdend };
  };
}

/** Wat er om je heen leeft op het station; in een rijdende trein staat dat stil. */
function maakLeefstap(bouw: Wereldbouw) {
  const { station, toneel, aarde, autos, bussen, winkels, markt, reizigers, voetgangers, controle, halte, fiets, houdDeur, hemel } = bouw;
  return (sec: number, houding: Houding, inStation: Plaats, loopt: boolean) => {
    const rit = halte.rit();
    if (rit) {
      reizigers.onderweg(sec, houding);
      controle?.ververs(sec);
      // De winkels zijn leeg, maar wat je opeet moet wel kleiner worden.
      winkels.ververs(sec, houding);
      return hemel.verversOnderweg(rit.midden());
    }
    const oog = toneel.camera.position;
    winkels.ververs(sec, inStation, { oog, anderen: reizigers.omstanders() });
    // Ook om jouw auto loopt en fietst iedereen heen.
    const rand = autos.rondom();
    const anderen = [...winkels.mensen(), ...halte.mensen(), ...fiets.anderen.mensen(), ...rand].map((mens) => mens.houding);
    const [ik, buiten] = [{ ...houding, ...inStation }, opStraat(voetgangers).map((mens) => mens.houding)];
    reizigers.ververs(sec, inStation, { oog, anderen: [...anderen, ...buiten] });
    const mensen = [...reizigers.mensen(), ...rand].map((mens) => mens.houding);
    fiets.anderen.ververs(sec, ik, { oog, mensen: [...mensen, ...buiten] });
    voetgangers?.ververs(sec, ik, { oog, mensen, verkeer: fiets.anderen.mensen().map((mens) => mens.houding) });
    bouw.studenten?.ververs(sec, inStation, oog, hemel.buitenweer());
    markt.ververs(aarde.midden(), houding, sec);
    if (loopt) houdDeur(sec, houding, oog);
    station.wereld.ververs(sec, inStation);
    const { x: naarX, z: naarZ } = toneel.camera.getWorldDirection(KIJKT);
    const plat = Math.hypot(naarX, naarZ) || 1;
    autos.ververs(sec, inStation, { x: oog.x, y: oog.y, z: oog.z, naar: [naarX / plat, naarZ / plat] }, bussen?.binnen() ?? false);
    hemel.ververs(inStation);
  };
}

/** Zet alles een klein stukje verder in de tijd en meldt waar je bent; het tekenen gebeurt daarna. */
export function maakStap(bouw: Wereldbouw, invoer: Invoer, doen: Doen, luister: Luisteraars) {
  const { station, speler, kijker, ligging, ik, toneel, klank, winkels, omstanders } = bouw;
  const { halte, bussen, boot, poortgang, reizigers, voetgangers, controle, fiets, auto, landing } = bouw;
  const { gebruik } = doen;
  const leven = maakLevensstap(bouw, luister.bijBericht);
  const meld = maakMelder(bouw, doen.acties, luister.bijMelding);
  let had = false;
  function toonMeter() {
    const meter = auto.meter() ?? fiets.meter();
    if (meter || had) luister.bijMeter?.(meter);
    had = meter !== null;
  }
  const [doeIk, leef] = [maakIkstap(bouw, invoer, doen, luister), maakLeefstap(bouw)];
  /** De trein, bus of boot gaat, en jij en je camera rijden mee. */
  function rijMee(sec: number, nu: number) {
    const van = speler.stand();
    const [ik, oog] = [ligging.inStation(van), toneel.camera.position];
    const inTrein = halte.ververs(sec, nu, ik, oog, reizigers.bijTreinen());
    const [inBus, inBoot] = halte.rit() ? [] : [bussen?.ververs(sec, nu, ik, oog), boot?.ververs(sec, ik, oog)];
    const mee = inTrein ?? inBus ?? inBoot;
    if (!mee) return;
    doen.acties.wandeling.schuif(speler.gaMee(mee.plaats, mee.draai));
    kijker.gaMee(mee.draai, mee.plaats.y - van.y);
  }
  return (sec: number, nu: number) => {
    if (!halte.rit()) {
      station.straat.ververs(speler);
      if (!landing.daalt()) bouw.bouwAan.ververs(sec, doen.acties.vlucht?.doel() ?? ligging.inStation(landing.doel() ?? speler.stand()), bussen?.verder() ?? false);
    }
    if (halte.binnen()) station.navigatie.werk(TREINWERK_MS);
    rijMee(sec, nu);
    omstanders.ververs(speler.stand());
    const { houding, loopt, spelend, rijdend } = doeIk(sec);
    toonMeter();
    const [oog, inStation] = [toneel.camera.position, ligging.inStation(houding)];
    leef(sec, houding, inStation, loopt);
    gebruik.ververs(sec, rijdend ? 0 : houding.snelheid);
    ik.toon(
      { ...houding, ...spelend, gebaar: (loopt && !rijdend && gebruik.gebaar()) || houding.gebaar, ...controle?.houding() }, sec,
      {
        trap: loopt ? station.navigatie.trapBij(houding) : null,
        reik: gebruik.reik(), scan: gebruik.scan(), lezer: poortgang.lezer(), route: speler.route(), oog, inTrein: halte.binnen(),
        doorEigenOgen: kijker.doorEigenOgen() || (reizigers.praat?.eigenOgen() ?? false), inHand: winkels.inHand(), verborgen: auto.rijdt(),
      },
    );
    if (!halte.rit()) klank.stappen([...winkels.stappers(), ...reizigers.stappers(), ...(voetgangers?.stappers() ?? [])]);
    voetgangers?.geblaft().forEach(klank.blaf);
    const vloer = loopt && !auto.rijdt() ? station.navigatie.vloerBij(houding) : null;
    leven(sec, inStation, vloer?.id);
    const rolt = fiets.rijdt() || speler.rijdt() || auto.rijdt();
    klank.ververs(sec, inStation, { snelheid: rolt ? 0 : houding.snelheid, landt: ik.landt() }, vloer, kijker.kijk.hoek);
    meld(houding);
    if (speler.bezig() === 'vliegen' && !landing.bezig() && !doen.acties.vlucht?.doel()) ligging.ververs(houding);
  };
}
