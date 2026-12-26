import type { Loopwensen, Plaats } from '../wereld/typen';
import type { Vloerdeel } from './cellen';
import type { Looppunt, Looppunten } from './looppunten';
import { isDoorgang, isTrap, MAX_STAP_M } from './staan';
import { vakVan } from './vakken';
import type { Werk } from './werk';
import { isOpen, isRijbaan, maakZoektocht, vloerfactor, type Plekvraag, type Zoekwijze } from './zoektocht';
import type { Etappe, Kosten, maakVloergraaf } from './vloergraaf';

/** Zo dicht bij begin, eind of een open deur mag je op de perronrand komen. */
const BIJ_EIND_M = 2.5;
const BIJ_DEUR_M = 1.6;
/** Verder dan dit van een vloer af weten we niet waar je bedoelt. */
const ZOEK_VAKKEN = 2;

const afstand2 = (a: Plaats, x: number, z: number) => (a.x - x) ** 2 + (a.z - z) ** 2;

type Vloervraag = (deel: Vloerdeel) => boolean;

/** Het dichtstbijzijnde looppunt waar je vanaf deze plek recht naartoe kunt. */
function dichtstbij(punten: Looppunten, plek: Looppunt, mag: Vloervraag): Looppunt | null {
  const [ix, iz] = [vakVan(plek.x), vakVan(plek.z)];
  const kansen: { punt: Looppunt; ver: number }[] = [];
  for (let dx = -ZOEK_VAKKEN; dx <= ZOEK_VAKKEN; dx++) {
    for (let dz = -ZOEK_VAKKEN; dz <= ZOEK_VAKKEN; dz++) {
      for (const punt of punten.bij(ix + dx, iz + dz)) {
        if (Math.abs(punt.y - plek.y) > MAX_STAP_M * 2 || !isOpen(punt)) continue;
        kansen.push({ punt, ver: afstand2(plek, punt.x, punt.z) });
      }
    }
  }
  kansen.sort((a, b) => a.ver - b.ver);
  // Wie tegen een rand aan staat, stapt eerst weg op dezelfde vloer.
  const recht = kansen.find(({ punt }) => punten.vrij(plek, punt, () => true, mag));
  return (recht ?? kansen.find(({ punt }) => punt.deel === plek.deel))?.punt ?? null;
}

/** Op de perronrand kom je alleen bij het begin, het eind of een open deur. */
function magKrap(punten: Looppunten, van: Plaats, naar: Plaats): Plekvraag {
  const bijDeur = (x: number, z: number) => {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (const punt of punten.bij(vakVan(x) + dx, vakVan(z) + dz)) {
          if (punt.deel.isDeur && isOpen(punt) && afstand2(punt, x, z) < BIJ_DEUR_M ** 2) return true;
        }
      }
    }
    return false;
  };
  return (x, z) => afstand2(van, x, z) < BIJ_EIND_M ** 2 || afstand2(naar, x, z) < BIJ_EIND_M ** 2 || bijDeur(x, z);
}

/** Slaat tussenpunten over zolang je er in een rechte lijn langs kunt: zo loopt niemand langs een raster. */
function* trekRecht(punten: Looppunten, weg: Looppunt[], krapMag: Plekvraag, mag: Vloervraag): Werk<Looppunt[]> {
  const kan = (i: number, j: number) => {
    if (j === i + 1) return true;
    if (Math.hypot(weg[i]!.x - weg[j]!.x, weg[i]!.z - weg[j]!.z) <= 0.01) return false;
    // Recht oversteken: een rechte lijn mag geen extra stuk over de rijbaan gaan.
    const rijdt = isRijbaan(weg[i]!.deel);
    if (weg.slice(i, j + 1).some(({ deel }) => isRijbaan(deel) !== rijdt)) return false;
    return punten.vrij(weg[i]!, weg[j]!, krapMag, (deel) => isRijbaan(deel) === rijdt && mag(deel));
  };
  const uit = [weg[0]!];
  let i = 0;
  while (i < weg.length - 1) {
    // Steeds dubbel zo ver kijken en dan terug: lange perrons kosten zo maar een paar blikken.
    let [goed, sprong] = [i + 1, 2];
    while (i + sprong < weg.length && kan(i, i + sprong)) {
      goed = i + sprong;
      sprong *= 2;
      yield;
    }
    for (let bij = sprong / 4; bij >= 1; bij /= 2) {
      yield;
      if (goed + bij < weg.length && kan(i, goed + bij)) goed += bij;
    }
    i = goed;
    uit.push(weg[i]!);
  }
  return uit;
}

/** `zonderLiften`: voor wie te lang op de lift stond te wachten. */
export type Wensen = Loopwensen & { zonderLiften?: boolean };

export function maakRoutezoeker(punten: Looppunten, zoekVloeren: ReturnType<typeof maakVloergraaf>) {
  const zoek = maakZoektocht(punten);

  /** Eerst grof over de vloeren, dan precies over de looppunten. Blijkt een overgang te smal, dan zoeken we over alle vloeren. */
  function* zoekWeg(begin: Looppunt, eind: Looppunt, krapMag: Plekvraag, kosten: Kosten, wijze: Zoekwijze): Werk<boolean> {
    const etappes = yield* zoekVloeren(begin, begin.deel, eind, eind.deel, kosten);
    if (!etappes) return false;
    const perDeel = new Map<Vloerdeel, Etappe[]>();
    for (const etappe of etappes) perDeel.set(etappe.deel, [...(perDeel.get(etappe.deel) ?? []), etappe]);
    const viaEtappes = ({ deel, x, z }: Looppunt) => {
      let laagst = Infinity;
      // Een drempel of poortje ligt midden in een andere vloer: daar mag je onderweg altijd overheen.
      const hier = perDeel.get(deel) ?? (deel.isDeur && kosten(deel) < Infinity ? etappes : []);
      for (const { uit, rest } of hier) laagst = Math.min(laagst, Math.hypot(uit.x - x, uit.z - z) + rest);
      return laagst;
    };
    const hemelsbreed = (punt: Looppunt) => (kosten(punt.deel) === Infinity ? Infinity : Math.hypot(punt.x - eind.x, punt.z - eind.z));
    return (yield* zoek(begin, eind, krapMag, viaEtappes, wijze)) || (yield* zoek(begin, eind, krapMag, hemelsbreed, wijze));
  }

  return function* zoekRoute(
    van: Plaats, naar: Plaats, { zonderTrappen = false, zonderLiften = false }: Wensen, wijze: Zoekwijze,
  ): Werk<Plaats[] | null> {
    const [hier, daar] = [punten.opPlek(van), punten.opPlek(naar)];
    const kosten: Kosten = (deel) => {
      const dicht = !isDoorgang(deel);
      const verboden = (zonderTrappen && isTrap(deel)) || (zonderLiften && deel.vloer.soort === 'lift');
      return dicht || verboden ? Infinity : vloerfactor(deel);
    };
    const mag = (deel: Vloerdeel) => kosten(deel) < Infinity;
    const [begin, eind] = [hier && dichtstbij(punten, hier, mag), daar && dichtstbij(punten, daar, mag)];
    if (!hier || !daar || !begin || !eind) return null;
    const krapMag = magKrap(punten, van, naar);
    if (!(yield* zoekWeg(begin, eind, krapMag, kosten, wijze))) return null;
    const weg: Looppunt[] = [daar];
    for (let punt: Looppunt | null = eind; punt; punt = punt[wijze].via) weg.unshift(punt);
    weg.unshift(hier);
    return (yield* trekRecht(punten, weg, krapMag, mag)).map(({ x, y, z }): Plaats => ({ x, y, z }));
  };
}
