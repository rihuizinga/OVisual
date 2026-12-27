import { ENKEL_Y } from '../../vorm/skelet';
import { glij, meng } from '../../vorm/veld';
import type { Plaats, Stand } from '../../../wereld/typen';
import { ARM, naar, POSE, VOET, type Pose } from '../pose';
import { vanuitLijf } from '../werk';
import type { Personagehouding } from './drager';
import { grijp } from './grijpen';

type Balie = Personagehouding['balie'];

/** Waar de vingertoppen heen gaan, zoals naar de toetsen van een piano: plekken in de wereld. */
export type Handplekken = readonly [links: Plaats, rechts: Plaats];

/** Handpalm naar beneden met ronde vingers. */
const [PALM_OMLAAG, KROM] = [1.35, 0.62];
/** Zo vlug volgen de handen en de vingers, en zo lang duurt het voor ze er liggen. */
const [VOLGT, VINGER_VOLGT, ERHEEN_S] = [16, 26, 0.5];
/** Hoe ver elke vinger uit het midden van de hand ligt, van wijsvinger tot pink, in meters. */
export const VINGERPLEK = [0.027, 0.0085, -0.0095, -0.0265] as const;
/** Zo ver, in radialen, gaan de vingers omhoog die niet spelen. */
const OPGETILD = 0.17;
/** Vanaf hier telt een beweging als een nieuwe toets, in meters. */
const NIEUW_M = 0.008;

/** De enkel als de tenen op het rechterpedaal staan, vanaf de heup en het midden van de kruk; `kantel` is de tenen omhoog. */
const PEDAAL = { x: 0.018, y: 0.012, z: -0.43, kantel: 0.26, los: 0.1 } as const;

/** Eén hand: waar het midden is en heen gaat, hoe hoog elke vinger is, en welke er speelt. */
const maakHand = (kant: 1 | -1) => ({
  kant,
  punt: new Float32Array(3),
  doel: new Float32Array(3),
  /** De vorige plek waar een vinger heen moest. */
  was: new Float32Array(3),
  vinger: 1,
  drukt: false,
  /** Hoe kort geleden er een toets inging: 1 is net. */
  slag: 0,
});
type Hand = ReturnType<typeof maakHand>;

/** Kiest de vinger waarvoor de hand het minst hoeft te schuiven. */
function kiesVinger(hand: Hand, x: number) {
  let beste = 9;
  VINGERPLEK.forEach((plek, i) => {
    const schuift = Math.abs(x + hand.kant * plek - hand.doel[0]!);
    if (schuift < beste) [beste, hand.vinger] = [schuift, i];
  });
}

const hier = new Float32Array(3);
function volgHand(hand: Hand, plek: Plaats, waar: Stand, sec: number, schaal: number, meteen: boolean) {
  vanuitLijf(waar, plek, schaal, hier);
  const [opzij, omlaag] = [Math.abs(hier[0]! - hand.was[0]!), hand.was[1]! - hier[1]!];
  if (meteen) [hand.vinger, hand.drukt] = [1, false];
  else if (omlaag > NIEUW_M || (hand.drukt && opzij > NIEUW_M && omlaag > -NIEUW_M)) {
    kiesVinger(hand, hier[0]!);
    [hand.drukt, hand.slag] = [true, 1];
  } else if (omlaag < -NIEUW_M) hand.drukt = false;
  hand.was.set(hier);
  hand.doel.set(hier);
  hand.doel[0]! += hand.kant * VINGERPLEK[hand.vinger]!;
  const deel = meteen ? 1 : 1 - Math.exp(-sec * VOLGT);
  for (let as = 0; as < 3; as++) hand.punt[as]! += (hand.doel[as]! - hand.punt[as]!) * deel;
}

/** Naar het scherm kijken, of op naar wie er staat; een knik gaat even naar beneden. */
function kijkVanBalie(p: Pose, { op, knik }: NonNullable<Balie>, deel: number) {
  naar(p, POSE.hoofdKnik, meng(-0.2, 0.1, glij(0, 1, op)) - 0.3 * knik, deel);
  p[POSE.rugBuig]! -= deel * 0.05 * (1 - op);
}

/** Houdt beide handen bij iets dat voor je staat, en laat ze er vloeiend heen en weer gaan. */
export function maakHanden() {
  const handen = [maakHand(-1), maakHand(1)] as const;
  let [w, wieg, kijkt] = [0, 0, 0];
  const zelf = {
    /** Hoe ver elke vinger opgetild is, in radialen: links en dan rechts, van wijsvinger tot pink. */
    vingers: new Float32Array(8),
    /** Hoe ver de handen er al liggen. */
    ligt: () => w,
    /** Hoe ver opzij het midden van een hand is: 0 is links, 1 is rechts. */
    midden: (hand: 0 | 1) => handen[hand].punt[0]!,
    volg(plekken: Handplekken | undefined, waar: Stand, sec: number, schaal: number) {
      const meteen = w === 0;
      const stap = sec / ERHEEN_S;
      w = plekken ? Math.min(1, w + stap) : Math.max(0, w - stap);
      if (w <= 0) return;
      const vlug = 1 - Math.exp(-sec * VINGER_VOLGT);
      for (let i = 0; i < 2; i++) {
        const hand = handen[i]!;
        if (plekken) volgHand(hand, plekken[i]!, waar, sec, schaal, meteen);
        hand.slag *= Math.exp(-sec * 5);
        for (let v = 0; v < 4; v++) {
          const op = plekken && hand.drukt && v !== hand.vinger ? OPGETILD : 0;
          zelf.vingers[i * 4 + v]! += (op - zelf.vingers[i * 4 + v]!) * vlug;
        }
      }
      const [links, rechts] = handen;
      const rustig = 1 - Math.exp(-sec * 2.5);
      wieg += ((links.punt[0]! + rechts.punt[0]!) / 2 - wieg) * rustig;
      // Het hoofd kijkt naar de hand die speelt.
      const naar_ = links.slag + rechts.slag > 0.1 ? (links.slag > rechts.slag ? links.punt[0]! : rechts.punt[0]!) : wieg;
      kijkt += (naar_ - kijkt) * rustig;
    },
    /** Voordat het skelet staat: het lijf wiegt met de handen mee, en de rechtervoet bedient een pedaal. */
    wieg(p: Pose, balie?: Balie) {
      if (w <= 0) return;
      const deel = glij(0, 1, w);
      if (balie) return kijkVanBalie(p, balie, deel);
      const slag = Math.max(handen[0].slag, handen[1].slag);
      p[POSE.rugRol]! += deel * wieg * 0.35;
      p[POSE.rugDraai]! -= deel * wieg * 0.3;
      p[POSE.rugBuig]! -= deel * (0.05 + 0.035 * slag);
      p[POSE.schouders]! += deel * 0.006 * slag;
      naar(p, POSE.hoofdKnik, -0.34 - 0.05 * slag, deel);
      naar(p, POSE.hoofdDraai, -kijkt * 1.1, deel);
      // De hak op de vloer en de tenen op het rechterpedaal: bij elke nieuwe toets even los, en dan weer ingedrukt.
      const voet = POSE.voetR;
      naar(p, voet + VOET.x, PEDAAL.x, deel);
      naar(p, voet + VOET.y, ENKEL_Y + PEDAAL.y, deel);
      naar(p, voet + VOET.z, PEDAAL.z, deel);
      naar(p, voet + VOET.draai, 0, deel);
      naar(p, voet + VOET.kantel, PEDAAL.kantel + PEDAAL.los * slag, deel);
    },
    leg(p: Pose) {
      if (w <= 0) return;
      const deel = glij(0, 1, w);
      for (const arm of [POSE.armL, POSE.armR]) {
        naar(p, arm + ARM.onderarm, PALM_OMLAAG, deel);
        naar(p, arm + ARM.vingers, KROM, deel);
      }
      for (const { kant, punt } of handen) grijp(p, kant < 0, punt[0]!, punt[1]!, punt[2]!, deel, true);
    },
  };
  return zelf;
}
