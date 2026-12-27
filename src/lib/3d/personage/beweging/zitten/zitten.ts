import { HEUP, ENKEL_Y, ONDERBEEN } from '../../vorm/skelet';
import { glij, type V3 } from '../../vorm/veld';
import { reikMetHand } from '../botten';
import type { Drager } from '../hand/drager';
import { POSE, VOET, zetArm, type Pose } from '../pose';
import { golf } from '../standen';
import { VOOR } from './plaatsnemen';

/** Waar iemand op zit als het geen gewone stoel is, zoals een trede, een brede sokkel of de rand van een kade. */
export interface Zitvlak {
  /** Hoogte van het zitvlak boven `y`, in meters: 0,46 is een stoel, een traptrede is ongeveer 0,17. */
  hoog: number;
  /** Zit op de grond waar hij eerst stond, zoals op een kade, met de benen over de rand. `hoog` is dan 0. */
  hangt?: boolean;
}

/** Een gewone stoel of bank; die heeft een leuning. */
export const STOEL: Zitvlak = { hoog: 0.46 };

/** Zo ver, in meters, ligt de rand van een zitvlak zonder leuning voor de plek waar iemand zit. */
export const RAND_M = 0.3;
/** Wie klein is, schuift naar de rand toe: zoveel naar voren, in de maat van het lijf. */
const naarRand = (vlak: Zitvlak, schaal: number) => (vlak === STOEL ? 0 : Math.max(0, RAND_M / schaal - RAND_M));
/** Zo ver voor de plek staan de voeten bij het gaan zitten, in de maat van het lijf. Op een kade ga je zitten waar je staat. */
export const voetenVoor = (vlak: Zitvlak, schaal: number) => (vlak.hangt ? 0 : VOOR + 1.2 * naarRand(vlak, schaal));

/** Van het zitvlak naar het midden van de heup. */
const HEUPDIK = 0.095;

type Manier = 'voorover' | 'steunt' | 'schoot';
const MANIEREN: readonly Manier[] = ['voorover', 'steunt', 'schoot'];
/** Lager dan dit zijn de knieën te hoog om de handen op schoot te leggen. */
const LAAG_M = 0.35;
/** Ieder zit zonder leuning op zijn eigen manier. */
const manierVan = (vlak: Zitvlak, eigen: number): Manier | null =>
  vlak === STOEL ? null : MANIEREN[Math.floor(((eigen * 7.3) % 1) * (vlak.hoog < LAAG_M && !vlak.hangt ? 2 : 3))]!;

/** Hoe ver de rug voorover gaat: ellebogen op de knieën, of rechtop zonder steun. */
const RUG = { voorover: -0.42, steunt: 0.03, schoot: -0.16 } as const;

/** Zo ver is de pols gebogen als de hand plat naast iemand ligt. */
const PLAT = -1.25;

/** Zitten; wie klein is of hoog zit, laat de benen bungelen. */
export function zetZitten(p: Pose, tijd: number, eigen: number, schaal: number, vlak = STOEL) {
  p.fill(0);
  const manier = manierVan(vlak, eigen);
  const heup = vlak.hoog / schaal + HEUPDIK;
  const wieg = golf(tijd, 3.7, eigen);
  p[POSE.bekkenY] = heup - HEUP[1];
  const naarVoren = naarRand(vlak, schaal);
  p[POSE.bekkenZ] = 0.06 - naarVoren;
  p[POSE.bekkenKantel] = manier ? 0.04 : 0.16;
  p[POSE.rugBuig] = (manier ? RUG[manier] : -0.1) + 0.012 * wieg;
  p[POSE.rugRol] = 0.015 * wieg;
  p[POSE.hoofdKnik] = manier === 'voorover' ? 0.3 : -0.04;
  p[POSE.hoofdDraai] = (manier ? 0.3 : 0.1) * golf(tijd, manier ? 9 : 4.3, eigen * 3);
  // Het bovenbeen loopt naar de knie iets af: zo staan de voeten van wie gemiddeld lang is plat op de vloer.
  const hangend = heup - ONDERBEEN - 0.045;
  const laag = vlak.hangt ? hangend : Math.max(ENKEL_Y, hangend);
  const los = vlak.hangt || laag > ENKEL_Y + 0.03;
  const bungel = los ? 0.05 * golf(tijd, 0.6, eigen) : 0;
  // Wie laag zit, zet de voeten verder weg; anders komen de knieën tot de borst.
  const verder = los ? 0 : Math.max(0, 0.5 - heup) * 0.6;
  for (const [voet, kant] of [
    [POSE.voetL, -1],
    [POSE.voetR, 1],
  ] as const) {
    p[voet + VOET.x] = kant * (0.015 + 0.03 * eigen + (manier === 'voorover' ? 0.05 : 0));
    p[voet + VOET.y] = laag;
    p[voet + VOET.z] = -VOOR - naarVoren - verder - kant * (0.05 * eigen + bungel);
    p[voet + VOET.draai] = 0.12;
    p[voet + VOET.kantel] = los ? -0.35 : 0;
  }
  zetArm(p, POSE.armL, 1, 0.34, -0.1, 0.42, 0.78, 0.6, -0.15, 0.3);
  zetArm(p, POSE.armR, 1, 0.3, -0.1, 0.46, 0.84, 0.6, -0.15, 0.3);
  // De handen liggen plat op de steen.
  if (manier === 'steunt') for (const arm of [POSE.armL, POSE.armR]) zetArm(p, arm, 1, 0, 0.1, 0, 0.1, 0, PLAT, 0.15);
}

const [NAAR_BUITEN, NAAR_ACHTER]: V3[] = [[0.75, -0.6, 0.2], [0.35, 0, 1]];

/** Zonder leuning steunen de handen op de rand, of hangen ze samen tussen de knieën. Pas nadat het skelet staat. */
export function legZithanden(
  p: Pose, zit: number, vlak: Zitvlak, eigen: number, { schaal, rugzak, stok }: Drager, vrij: { links: number; rechts: number },
) {
  const manier = manierVan(vlak, eigen);
  if (!manier || manier === 'schoot' || zit <= 0 || rugzak || stok) return;
  const w = glij(0.6, 1, zit);
  const [zitting, voor] = [vlak.hoog / schaal, naarRand(vlak, schaal)];
  for (const kant of [-1, 1] as const) {
    const deel = w * (kant < 0 ? vrij.links : vrij.rechts);
    if (manier === 'steunt') reikMetHand(p, kant < 0, kant * 0.29, zitting + 0.045, 0.02 - voor, deel, NAAR_ACHTER);
    else reikMetHand(p, kant < 0, kant * 0.045, zitting + HEUPDIK + 0.1, -0.5 - voor - 0.02 * kant, deel, NAAR_BUITEN);
  }
}
