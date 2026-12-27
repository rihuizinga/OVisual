import { isSmalPoortje, type Drukte } from '../../navigatie';
import { poortmaat, voorbij } from '../../navigatie/vloeren/poort';
import type { Stationswereld } from '../../station/typen';
import type { Speler } from '../speler';
import { TE_SMAL } from '../rolstoel/rijden';
import type { Bedienbaar, Plaats, Vloer } from '../typen';
import { maakMeeglippen } from './meeglippen';
import { maakSprong } from './springen';

export const ZONDER_KAART = 'Het alarm gaat af: je hebt niet ingecheckt.';
export const SPRING = 'Spring eroverheen';

export interface Zonderkaart {
  station: Pick<Stationswereld, 'poorten'>;
  speler: Pick<Speler, 'stand' | 'bezig' | 'verplaats'> & Partial<Pick<Speler, 'rijdt'>>;
  /** Mensen om je heen. */
  drukte?: () => Drukte | undefined;
  /** Je ging zonder kaart door een poortje: voor het geluid, en voor wie het ziet. */
  bijAlarm?: (plek: Plaats, hoe: 'sprong' | 'glippen') => void;
  /** Licht dat niet knippert, voor wie liever minder beweging ziet. */
  rustig?: boolean;
  bijBericht: (tekst: string) => void;
}

/** Zonder kaart door een poortje: eroverheen, of vlak achter een ander aan. Je blijft dan niet ingecheckt, en het alarm gaat. */
export function maakZonderKaart(
  { station: { poorten }, speler, drukte = () => undefined, bijAlarm, rustig = false, bijBericht }: Zonderkaart,
) {
  /** Anderen die een beurt vragen terwijl jij door de lucht gaat, wachten even. */
  const wachten: (() => void)[] = [];
  function alarm(vloer: Vloer, hoe: 'sprong' | 'glippen') {
    const { x, z } = poortmaat(vloer);
    poorten?.alarm?.(vloer, !rustig);
    bijAlarm?.({ x, y: speler.stand().y, z }, hoe);
    bijBericht(ZONDER_KAART);
  }
  const glippen = maakMeeglippen((vloer) => alarm(vloer, 'glippen'));
  const sprong = maakSprong({
    speler, drukte, bijErover: (vloer) => alarm(vloer, 'sprong'), bijBericht,
    bijLucht(inDeLucht) {
      poorten?.ikSpring?.(inDeLucht);
      if (!inDeLucht) wachten.splice(0).forEach((vraag) => vraag());
    },
  });
  return {
    sprong,
    glippen,
    vraagBeurt(vloer: Vloer, wie: Parameters<typeof glippen.gaatErdoor>[1]) {
      const vraag = () => {
        glippen.gaatErdoor(vloer, wie);
        poorten?.gaDoor(vloer, wie, false);
      };
      if (sprong.over() === vloer) wachten.push(vraag);
      else vraag();
    },
  };
}

/** Met een rolstoel kun je bij een smal poortje niets doen; de knop zegt waar je wel door kunt. */
export const metRolstoel = (ding: Bedienbaar, vloer: Vloer, rijdt: () => boolean): Bedienbaar =>
  isSmalPoortje(vloer)
    ? { ...ding, handelingen: () => (rijdt() ? [] : ding.handelingen()), reden: () => (rijdt() ? TE_SMAL : ding.reden?.() ?? null) }
    : ding;

/** Wie niet is ingecheckt, kan ook over een dicht poortje springen. */
export function metSprong(
  ding: Bedienbaar, vloer: Vloer, sprong: ReturnType<typeof maakSprong>, ingecheckt: () => boolean, ik: () => Plaats,
): Bedienbaar {
  const spring = { id: SPRING, naam: SPRING, doe: () => sprong.begin(vloer) };
  /** Ben je er al door? Dan hoort de knop bij de andere kant. */
  const isErdoor = () => {
    const [maat, sta] = [poortmaat(vloer), ding.sta?.()];
    return sta !== undefined && voorbij(maat, sta) * voorbij(maat, ik()) < 0;
  };
  const kan = () => !ingecheckt() && !sprong.over() && vloer.open?.() === false;
  return {
    ...ding,
    handelingen() {
      const gewoon = ding.handelingen();
      return gewoon.length > 0 && kan() ? [...gewoon, spring] : gewoon;
    },
    voorbij: isErdoor,
  };
}
