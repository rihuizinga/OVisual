import * as THREE from 'three';
import { kortsteDraai } from '@/lib/rekenen/getal';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakPersonages, type Personages } from '../../personage/personages';
import type { Uiterlijk } from '../../personage/uiterlijk';
import { draaiZittend } from '../../reizigers/praat/zittend';
import type { Plaats } from '../../wereld/typen';
import type { Stoelplek } from '../plan/typen';
import type { Spoorbocht } from '../vorm/spoorbocht';
import { garderobe, MEESTE } from './garderobe';
import { kiesZitters, type Zitter } from './kiesZitters';
import { maakPassagier, type Passagier } from './passagier';
import { zitgedrag } from './zitgedrag';

/** Zo ver van je vandaan zie je nog iemand zitten; verderop staan banken ervoor. */
const ZICHT_M = 22;
/** Een andere verdieping telt als verder weg. */
const VERDIEPING = 4;
const VERBORGEN_Y = -500;
/** Zo ver zitten ze van de rugleuning, anders steken een capuchon of een staart erdoorheen. */
const VOORUIT_M = 0.07;
/** Je draait je hoofd niet helemaal naar het raam. */
const DRAAI = 0.75;

export interface Zittersopzet {
  /** Van 0 (nacht) tot 1 (spits); een schatting. */
  drukte: number;
  /** Dezelfde trein heeft altijd dezelfde mensen. */
  zaad: number;
  /** Dragen ze een jas? */
  koud?: boolean;
}

/** Zet figuren op stoelen, in de meters van de trein: zo rijden ze vanzelf mee. */
function maakStoelbeeld(figuren: Personages, bocht: Spoorbocht, stoelen: readonly Stoelplek[]) {
  const { nul } = bocht;
  const hier = new THREE.Vector3();
  return {
    verberg: (plek: number) => figuren.zet(plek, { x: 0, y: VERBORGEN_Y, z: 0, hoek: 0, gebaar: 'zitten', snelheid: 0 }, 0),
    zet(plek: number, zitter: Zitter, { houding, ...wie }: Passagier, { tijd, sec, ik }: { tijd: number; sec: number; ik: Plaats }) {
      const { langs, opzij, hoogte, kijk, maat } = zitter;
      // Wie jij aanspreekt, kijkt jou aan; wie erbij hoort, luistert mee.
      const [aandacht, erbij] = [wie.aandacht(), wie.maat?.aandacht() ?? null];
      const { gebaar, kijkt } = zitgedrag(zitter, tijd);
      const { x, y, z } = bocht.naarWereld({ langs: langs + kijk[0] * VOORUIT_M, opzij: opzij + kijk[1] * VOORUIT_M, hoogte });
      const hoek = bocht.hoek(langs, kijk);
      const naar = Math.sign(kijkt === 'maat' ? stoelen[maat!]!.opzij - opzij : opzij);
      const blik = kijkt ? kortsteDraai(bocht.hoek(langs, [0, naar]) - hoek) * DRAAI : 0;
      Object.assign(houding, { x, y, z, hoek, gebaar, blik, gezicht: aandacht?.gezicht });
      // Jouw plek van dit beeld: in een rijdende trein ligt die van het vorige beeld al meters terug.
      const naarWie = aandacht?.voor ? ik : erbij && wie.maat!.houding;
      if (naarWie) Object.assign(houding, { gebaar: aandacht?.gebaar ?? 'luisteren', blik: draaiZittend(houding, naarWie) });
      figuren.zet(plek, { ...houding, x: x - nul.x, y: y - nul.y, z: z - nul.z }, sec);
    },
    klaar: ({ x, y, z }: Plaats) => figuren.klaar(hier.set(x - nul.x, y - nul.y, z - nul.z)),
  };
}

/** Iedereen met een stoel als persoon, met eigen kleren en wie erbij hoort. */
function maakPassagiers(zitters: readonly Zitter[], kleren: readonly Uiterlijk[], zaad: number): Map<Zitter, Passagier> {
  const wie = new Map(zitters.map((zitter, i) => [zitter, maakPassagier(zaad, zitter.stoel, kleren[i % kleren.length]!)]));
  const opStoel = new Map(zitters.map((zitter) => [zitter.stoel, wie.get(zitter)!]));
  for (const [{ maat }, passagier] of wie) passagier.maat = maat === null ? null : opStoel.get(maat)!;
  return wie;
}

/** Een klein aantal figuren dat steeds op de stoelen het dichtst bij de speler zit. */
function maakFiguren(
  bocht: Spoorbocht, stoelen: readonly Stoelplek[], { zitters, zaad }: { zitters: readonly Zitter[]; zaad: number },
  kleren: readonly Uiterlijk[],
) {
  const plekken: (Zitter | null)[] = Array.from({ length: Math.min(MEESTE, zitters.length) }, () => null);
  const figuren = maakPersonages(plekken.map(() => kleren[0]!), { zuinig: true });
  const passen = [...kleren];
  // Een tik op iemand is een tik op de trein.
  for (const deel of figuren.groep.children) deel.raycast = () => {};
  const passagiers = maakPassagiers(zitters, kleren, zaad);
  const beeld = maakStoelbeeld(figuren, bocht, stoelen);

  /** Geeft hooguit één figuur per beeld een andere stoel: dan kost het nooit merkbaar tijd. */
  function verdeel(ik: Plaats): number {
    const { langs, hoogte } = bocht.naarTrein(ik);
    const ver = (z: Zitter) => Math.abs(z.langs - langs) + (Math.abs(z.hoogte - hoogte) > 1 ? VERDIEPING : 0);
    const gewenst = zitters.filter((z) => ver(z) < ZICHT_M).sort((a, b) => ver(a) - ver(b)).slice(0, plekken.length);
    const vrij = plekken.findIndex((z) => z === null || !gewenst.includes(z));
    const nieuw = gewenst.find((z) => !plekken.includes(z)) ?? null;
    if (vrij < 0 || plekken[vrij] === nieuw) return -1;
    plekken[vrij] = nieuw;
    if (nieuw) figuren.zetUiterlijk(vrij, passagiers.get(nieuw)!.uiterlijk);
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
      const nieuw = verdeel(ik);
      plekken.forEach((zitter, i) => zitter && beeld.zet(i, zitter, passagiers.get(zitter)!, { tijd, ik, sec: i === nieuw ? 0 : sec }));
      beeld.klaar(ik);
    },
    /** Wie er nu getekend worden, met het gangpad naast hun stoel waar dat nu ligt. */
    passagiers: (): Passagier[] => plekken.flatMap((zitter) => {
      const passagier = zitter && passagiers.get(zitter);
      if (passagier) passagier.gang = bocht.naarWereld({ langs: zitter.langs, opzij: 0, hoogte: zitter.hoogte });
      return passagier ? [passagier] : [];
    }),
  };
}

/** Mensen op vaste stoelen in de trein. Alleen wie dichtbij is wordt getekend; de anderen houden hun stoel bezet. */
export function maakZitters(bocht: Spoorbocht, stoelen: readonly Stoelplek[], { drukte, zaad, koud = false }: Zittersopzet) {
  const zitters = kiesZitters(stoelen, drukte, maakToeval(zaad));
  const kast = garderobe(koud);
  const groep = new THREE.Group();
  let figuren: ReturnType<typeof maakFiguren> | null = null;
  let tijd = 0;
  return {
    groep,
    /** Nummers van de stoelen waar al iemand zit. */
    bezet: new Set(zitters.map(({ stoel }) => stoel)) as ReadonlySet<number>,
    /** Iedereen die je hier ziet zitten. */
    passagiers: (): Passagier[] => (figuren?.groep.parent && groep.visible ? figuren.passagiers() : []),
    /** Elk beeld. `ik` is waar de speler is, in de wereld. */
    ververs(sec: number, ik: Plaats) {
      if (!figuren) {
        if (!zitters.length || !kast.isKlaar()) return;
        figuren = maakFiguren(bocht, stoelen, { zitters, zaad }, kast.kleren);
        return;
      }
      if (!figuren.groep.parent) {
        if (!figuren.pas()) return;
        groep.add(figuren.groep);
      }
      const { langs, opzij } = bocht.naarTrein(ik);
      groep.visible = langs > -ZICHT_M && langs < bocht.lengte + ZICHT_M && Math.abs(opzij) < ZICHT_M;
      if (!groep.visible) return;
      tijd += sec;
      figuren.ververs(sec, tijd, ik);
    },
    opruimen: () => figuren?.opruimen(),
  };
}

export type Zitters = ReturnType<typeof maakZitters>;
