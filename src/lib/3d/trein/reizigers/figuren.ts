import * as THREE from 'three';
import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Personagehouding } from '../../personage/beweging/beweger';
import { maakPersonages, type Personages } from '../../personage/personages';
import type { Uiterlijk } from '../../personage/uiterlijk';
import { draaiZittend } from '../../reizigers/praat/zittend';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Stoelplek } from '../plan/typen';
import type { Spoorbocht } from '../vorm/spoorbocht';
import { LAMPLICHT } from '../vorm/materialen';
import { MEESTE } from './garderobe';
import type { Zitter } from './kiesZitters';
import { maakPassagier, type Passagier } from './passagier';
import { zitgedrag } from './zitgedrag';

/** Zo ver van je vandaan zie je nog iemand zitten; verderop staan banken ervoor. */
export const ZICHT_M = 22;
/** Een andere verdieping telt als verder weg. */
const VERDIEPING = 4;
const VERBORGEN_Y = -500;
/** Zo ver zitten ze van de rugleuning, anders steken een capuchon of een staart erdoorheen. */
const VOORUIT_M = 0.07;
/** Je draait je hoofd niet helemaal naar het raam. */
const DRAAI = 0.75;

/** Iemand in de trein die getekend kan worden: op een vaste stoel, of net ingestapt. */
export interface Inzittende {
  passagier: Passagier;
  waar: () => { langs: number; hoogte: number };
  /** Precies, in de meters van de trein. */
  stand: () => Stand;
  /** Wie instapte of staat, valt meer op dan wie achter een leuning zit, en gaat dus voor. De conducteur is er altijd bij. */
  voorrang?: true | 'altijd';
  /** Zet de houding voor dit beeld, waar de trein nu is. */
  houd: (tijd: number) => void;
}

/** Zover draait iemand op een stoel zijn hoofd naar het raam of naar wie ernaast zit. */
export const kijkOpzij = (bocht: Spoorbocht, langs: number, hoek: number, opzij: number) =>
  kortsteDraai(bocht.hoek(langs, [0, Math.sign(opzij)]) - hoek) * DRAAI;

/** Iedereen met een vaste stoel als persoon, met eigen kleren en wie erbij hoort. */
export function maakVasten(
  bocht: Spoorbocht, stoelen: readonly Stoelplek[], zitters: readonly Zitter[], kleren: readonly Uiterlijk[], zaad: number,
): Inzittende[] {
  const wie = new Map(zitters.map(({ stoel }, i) => [stoel, maakPassagier(zaad, stoel, kleren[i % kleren.length]!)]));
  return zitters.map((zitter): Inzittende => {
    const passagier = wie.get(zitter.stoel)!;
    const { langs, opzij, hoogte, kijk, maat } = zitter;
    passagier.maat = maat === null ? null : wie.get(maat)!;
    const stand: Stand = {
      x: langs + kijk[0] * VOORUIT_M, y: hoogte, z: opzij + kijk[1] * VOORUIT_M, hoek: Math.atan2(kijk[0], -kijk[1]),
    };
    return {
      passagier,
      waar: () => zitter,
      stand: () => stand,
      houd(tijd) {
        const { gebaar, kijkt } = zitgedrag(zitter, tijd);
        const plek = bocht.naarWereld({ langs: stand.x, opzij: stand.z, hoogte });
        const hoek = bocht.hoek(langs, kijk);
        const blik = kijkt ? kijkOpzij(bocht, langs, hoek, kijkt === 'maat' ? stoelen[maat!]!.opzij - opzij : opzij) : 0;
        Object.assign(passagier.houding, { ...plek, hoek, gebaar, blik });
      },
    };
  });
}

/** Wie jij aanspreekt, kijkt jou aan; wie erbij hoort, luistert mee. */
function letOp({ houding, maat, ...wie }: Passagier, ik: Plaats) {
  const [aandacht, erbij] = [wie.aandacht(), maat?.aandacht() ?? null];
  houding.gezicht = aandacht?.gezicht;
  // Jouw plek van dit beeld: in een rijdende trein ligt die van het vorige beeld al meters terug.
  const naarWie = aandacht?.voor ? ik : erbij && maat!.houding;
  if (!naarWie) return;
  // De conducteur staat vlak voor je: rondkijken lijkt dan wegkijken.
  const doet = wie.dienst && aandacht?.gebaar === 'kijken' ? 'praten' : aandacht?.gebaar;
  Object.assign(houding, { gebaar: doet ?? 'luisteren', blik: houding.zit ? draaiZittend(houding, naarWie) : 0 });
}

/** De conducteur staat voor iemand: die laat vallen wat hij deed en houdt zijn kaartje op. */
function bijControle({ houding, controle }: Passagier) {
  houding.kaart = undefined;
  if (controle) Object.assign(houding, { gebaar: houding.zit ? 'zitten' : 'staan', ...controle });
}

/** Een houding in de meters van de groep: ook waar iemand naartoe reikt, anders wijst een arm de verkeerde kant op. */
export function vanafNul(houding: Personagehouding, { nul }: Pick<Spoorbocht, 'nul'>): Personagehouding {
  const af = ({ x, y, z }: Plaats): Plaats => ({ x: x - nul.x, y: y - nul.y, z: z - nul.z });
  const { scanner, kaart } = houding;
  return {
    ...houding, ...af(houding),
    ...(scanner?.bij && { scanner: { ...scanner, bij: af(scanner.bij) } }),
    ...(kaart && { kaart: { ...kaart, bij: af(kaart.bij), voor: af(kaart.voor) } }),
  };
}

/** Tekent figuren in de meters van de trein: zo rijden ze vanzelf mee. */
function maakBeeld(figuren: Personages, bocht: Spoorbocht) {
  const { nul } = bocht;
  const hier = new THREE.Vector3();
  return {
    verberg: (plek: number) => figuren.zet(plek, { x: 0, y: VERBORGEN_Y, z: 0, hoek: 0, gebaar: 'zitten', snelheid: 0 }, 0),
    zet: (plek: number, { houding }: Passagier, sec: number) => figuren.zet(plek, vanafNul(houding, bocht), sec),
    klaar: ({ x, y, z }: Plaats) => figuren.klaar(hier.set(x - nul.x, y - nul.y, z - nul.z)),
  };
}

/** Een klein aantal figuren, steeds voor wie het dichtst bij de speler is. */
export function maakFiguren(bocht: Spoorbocht, mensen: () => readonly Inzittende[], kleren: readonly Uiterlijk[]) {
  const plekken: (Inzittende | null)[] = Array.from({ length: MEESTE }, () => null);
  const figuren = maakPersonages(plekken.map(() => kleren[0]!), { zuinig: true, lamplicht: LAMPLICHT });
  const passen = [...kleren];
  // Een tik op iemand is een tik op de trein.
  for (const deel of figuren.groep.children) deel.raycast = () => {};
  const beeld = maakBeeld(figuren, bocht);

  /** Wie er vanaf hier te zien is; de dichtstbijzijnde eerst. */
  function kiesDichtbij(ik: Plaats): Inzittende[] {
    const { langs, hoogte } = bocht.naarTrein(ik);
    const ver = ({ waar }: Inzittende) =>
      Math.abs(waar().langs - langs) + (Math.abs(waar().hoogte - hoogte) > 1 ? VERDIEPING : 0);
    const beurt = (een: Inzittende) => ver(een) - (een.voorrang === 'altijd' ? 2 : een.voorrang ? 1 : 0) * ZICHT_M;
    return mensen().filter((een) => ver(een) < ZICHT_M).sort((a, b) => beurt(a) - beurt(b)).slice(0, plekken.length);
  }

  /** Geeft hooguit één figuur per beeld aan een ander: dan kost het nooit merkbaar tijd. */
  function verdeel(gewenst: readonly Inzittende[], nieuw = gewenst.find((een) => !plekken.includes(een)) ?? null): number {
    const vrij = plekken.findIndex((een) => een === null || !gewenst.includes(een));
    if (vrij < 0 || plekken[vrij] === nieuw) return -1;
    plekken[vrij] = nieuw;
    if (nieuw) figuren.zetUiterlijk(vrij, nieuw.passagier.uiterlijk);
    else beeld.verberg(vrij);
    return vrij;
  }

  return {
    ...figuren,
    /** Trekt alles één keer aan, één stel kleren per beeld; daarna hoeft er onderweg niets gemaakt te worden. True als dat klaar is. */
    pas(): boolean {
      const uiterlijk = passen.pop();
      if (uiterlijk) figuren.zetUiterlijk(0, uiterlijk);
      if (passen.length < plekken.length) beeld.verberg(passen.length);
      return passen.length === 0;
    },
    ververs(sec: number, tijd: number, ik: Plaats) {
      const nieuw = verdeel(kiesDichtbij(ik));
      plekken.forEach((een, i) => {
        if (!een) return;
        een.houd(tijd);
        letOp(een.passagier, ik);
        bijControle(een.passagier);
        beeld.zet(i, een.passagier, i === nieuw ? 0 : sec);
      });
      beeld.klaar(ik);
    },
    /** Zet iemand meteen in beeld, op de plek waar die al staat. */
    zetNu(een: Inzittende, ik: Plaats) {
      const plek = verdeel(kiesDichtbij(ik), een);
      if (plek >= 0) beeld.zet(plek, een.passagier, 0);
    },
    /** Iemand hoort niet meer bij de trein: meteen weg. */
    laatLos(een: Inzittende) {
      const plek = plekken.indexOf(een);
      if (plek < 0) return;
      plekken[plek] = null;
      beeld.verberg(plek);
    },
    getekend: () => plekken.flatMap((een) => een ?? []),
    /** Wie er nu getekend worden, met het gangpad naast hun plek waar dat nu ligt. */
    passagiers: (): Passagier[] => plekken.flatMap((een) => {
      if (!een) return [];
      een.passagier.gang = bocht.naarWereld({ ...een.waar(), opzij: 0 });
      return [een.passagier];
    }),
  };
}
