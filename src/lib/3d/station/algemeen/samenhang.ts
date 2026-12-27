import type { Werk } from '../../navigatie/werk';
import type { Vloer } from '../../wereld/typen';
import type { Punt } from '../../spoor/spoorpad';
import { oppervlakte, PERRON_M2 } from './meetKaart';
import type { Vlakvraag } from './vlakvraag';

const STAP_M = 1.2;
/** Net binnen en net buiten de rand: vloeren die elkaar alleen raken, horen ook bij elkaar. */
const NAAST_M = 0.12;

/** Punten vlak langs de rand van een vloer, aan beide kanten. */
function randpunten(vlak: readonly Punt[]): Punt[] {
  return vlak.flatMap((a, i) => {
    const b = vlak[(i + 1) % vlak.length]!;
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (lengte < 0.01) return [];
    const [dx, dz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const delen = Math.max(1, Math.ceil(lengte / STAP_M));
    return Array.from({ length: delen * 2 }, (_, k): Punt => {
      const [langs, opzij] = [((Math.floor(k / 2) + 0.5) * lengte) / delen, k % 2 ? NAAST_M : -NAAST_M];
      return [a[0] + dx * langs - dz * opzij, a[1] + dz * langs + dx * opzij];
    });
  });
}

export type Buren = ReadonlyMap<Vloer, ReadonlySet<Vloer>>;

/** Welke vloeren in elkaar overlopen: ze liggen op dezelfde plek op dezelfde hoogte. */
export function* vindBuren(vloeren: readonly Vloer[], vraag: Vlakvraag): Werk<Buren> {
  const buren = new Map(vloeren.map((vloer) => [vloer, new Set<Vloer>()]));
  for (const vloer of vloeren) {
    for (const punt of randpunten(vloer.vlak)) {
      const y = vloer.hoogte(...punt);
      for (const ander of vraag.op(punt)) {
        if (ander === vloer || !buren.has(ander) || Math.abs(ander.hoogte(...punt) - y) > 0.35) continue;
        buren.get(vloer)!.add(ander);
        buren.get(ander)!.add(vloer);
      }
    }
    yield;
  }
  return buren;
}

/** Verbindt ook wat bij een lift boven elkaar ligt. */
export function metLiften(buren: Buren, liften: readonly Punt[], vraag: Vlakvraag, mee: (vloer: Vloer) => boolean): Buren {
  const uit = new Map([...buren].map(([vloer, naast]) => [vloer, new Set(naast)]));
  for (const punt of liften) {
    const hier = vraag.op(punt).filter((vloer) => !isTrap(vloer) && mee(vloer));
    for (const a of hier) for (const b of hier) if (a !== b) uit.get(a)!.add(b);
  }
  return uit;
}

/** Verdeelt vloeren in groepen die met elkaar verbonden zijn, de grootste eerst. `mee` bepaalt welke vloeren meedoen. */
export function maakGroepen(buren: Buren, mee: (vloer: Vloer) => boolean = () => true): Set<Vloer>[] {
  const gehad = new Set<Vloer>();
  const groepen: Set<Vloer>[] = [];
  for (const begin of buren.keys()) {
    if (gehad.has(begin) || !mee(begin)) continue;
    const groep = new Set([begin]);
    // Een Set groeit mee tijdens het doorlopen.
    for (const vloer of groep) for (const buur of buren.get(vloer)!) if (mee(buur)) groep.add(buur);
    for (const vloer of groep) gehad.add(vloer);
    groepen.push(groep);
  }
  return groepen.toSorted((a, b) => b.size - a.size);
}

/** De groep met de meeste echte perrons, en bij gelijk aantal de meeste vloeren: daar hoort alles op aan te sluiten. */
export function grootsteGroep(buren: Buren, mee: (vloer: Vloer) => boolean): Set<Vloer> {
  const echt = ({ soort, vlak }: Vloer) => soort === 'perron' && oppervlakte(vlak) >= PERRON_M2;
  const waarde = (groep: Set<Vloer>) => [...groep].filter(echt).length * 1000 + groep.size;
  return maakGroepen(buren, mee).toSorted((a, b) => waarde(b) - waarde(a))[0]!;
}

/**
 * Alles waar je vanaf de straat komt zonder lift. Kent de kaart bij een perron alleen een lift, dan ontbreekt daar een trap: die is er
 * op een groot station altijd. Een los stukje straat telt niet mee: het moet bij `groot` horen, de groep met de meeste perrons.
 */
export function overDeTrap(buren: Buren, mee: (vloer: Vloer) => boolean, groot: Set<Vloer>): Set<Vloer> {
  const buiten = maakGroepen(buren, mee).map((groep) => [...groep].filter((vloer) => groot.has(vloer)))
    .filter((groep) => groep.some(({ soort }) => soort === 'straat'));
  return buiten.length > 0 ? new Set(buiten.flat()) : groot;
}

const isTrap = ({ soort }: Vloer) => soort === 'trap';
/** Alle stukken van één trap of pad samen. */
export const trapVan = ({ id }: Vloer) => id.split(':').slice(0, 2).join(':');

/**
 * Vloeren die nergens heen gaan: een gang of brug zonder perron of straat, zonder trap of met maar één weg ernaartoe. De kaart kent daar
 * het vervolg niet van. Zulke stukken zweven in de lucht, dus we laten ze weg, met de trap ernaartoe.
 */
export function vindDoodlopend(vloeren: readonly Vloer[], buren: Buren, liften: readonly Punt[], vraag: Vlakvraag): Set<Vloer> {
  const weg = new Set<Vloer>();
  const bijLift = liften.map((punt) => new Set(vraag.op(punt)));
  for (let anders = true; anders; ) {
    anders = false;
    for (const groep of maakGroepen(buren, (vloer) => !weg.has(vloer) && !isTrap(vloer))) {
      const lijst = [...groep];
      if (lijst.some(({ soort }) => soort === 'perron' || soort === 'straat')) continue;
      const naast = lijst.flatMap((vloer) => [...buren.get(vloer)!]);
      const trappen = new Set(naast.filter((buur) => isTrap(buur) && !weg.has(buur)).map(trapVan));
      const wegen = trappen.size + bijLift.filter((hier) => lijst.some((vloer) => hier.has(vloer))).length;
      if (wegen > 1 && trappen.size > 0) continue;
      for (const vloer of lijst) weg.add(vloer);
      for (const vloer of vloeren) if (isTrap(vloer) && trappen.has(trapVan(vloer))) weg.add(vloer);
      anders = true;
    }
  }
  return weg;
}
