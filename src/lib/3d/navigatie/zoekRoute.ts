import type { Loopwensen, Plaats } from '../wereld/typen';
import type { Vloerdeel } from './cellen';
import type { Looppunt, Looppunten } from './looppunten';
import { isDoorgang, isTrap, MAX_STAP_M } from './staan';
import { sleutel, vakVan } from './vakken';
import type { Werk } from './werk';
import { poortmaat } from './vloeren/poort';
import { isOpen, isRijbaan, maakZoektocht, vloerfactor, type Deurvraag, type Plekvraag, type Schatting, type Zoekwijze } from './zoektocht';
import type { Etappe, Kosten, maakVloergraaf } from './vloergraaf';

/** Zo dicht bij begin, eind of een open deur mag je op de perronrand komen. */
const BIJ_EIND_M = 2.5;
const BIJ_DEUR_M = 1.6;
/** Verder dan dit van een vloer af weten we niet waar je bedoelt. */
const ZOEK_VAKKEN = 2;
/** Minder plekken dan dit bij elkaar is een hoekje waar je niet uit komt. */
const EILAND = 12;
/** Zo smal kun je je even maken. */
const SMAL_M = 0.15;
/** Zo vaak proberen we andere vloeren voor we over alles tegelijk zoeken. */
const POGINGEN = 4;

const afstand2 = (a: Plaats, x: number, z: number) => (a.x - x) ** 2 + (a.z - z) ** 2;

type Vloervraag = (deel: Vloerdeel) => boolean;

/** Kom je vanaf hier ergens, of zijn het maar een paar plekken bij elkaar? */
function gaatVerder(punten: Looppunten, begin: Looppunt, mag: Vloervraag): boolean {
  const gezien = new Set([begin]);
  for (const punt of gezien) {
    if (gezien.size >= EILAND) return true;
    for (const buur of punten.buren(punt)) {
      if (!gezien.has(buur.naar) && isOpen(buur.naar, mag) && punten.kan(punt, buur) && isOpen(buur, mag)) gezien.add(buur.naar);
    }
  }
  return false;
}

/** Het dichtstbijzijnde looppunt waar je vanaf deze plek recht naartoe kunt. */
function dichtstbij(punten: Looppunten, plek: Looppunt, mag: Vloervraag, metKaart: boolean): Looppunt | null {
  const [ix, iz] = [vakVan(plek.x), vakVan(plek.z)];
  const kansen: { punt: Looppunt; ver: number }[] = [];
  for (let dx = -ZOEK_VAKKEN; dx <= ZOEK_VAKKEN; dx++) {
    for (let dz = -ZOEK_VAKKEN; dz <= ZOEK_VAKKEN; dz++) {
      for (const punt of punten.bij(ix + dx, iz + dz)) {
        if (Math.abs(punt.y - plek.y) > MAX_STAP_M * 2 || !isOpen(punt, mag)) continue;
        kansen.push({ punt, ver: afstand2(plek, punt.x, punt.z) });
      }
    }
  }
  kansen.sort((a, b) => a.ver - b.ver);
  const deuren = metKaart ? 'kaart' : 'route';
  const kanHeen = ({ punt }: { punt: Looppunt }, straal?: number) => punten.vrij(plek, punt, () => true, mag, deuren, straal);
  // Wie klem staat of in een hoekje is geduwd waar het niet verder gaat, maakt zich smal en stapt eerst weg.
  const goed = kansen.find((kans) => kanHeen(kans) && gaatVerder(punten, kans.punt, mag))
    ?? kansen.find((kans) => kanHeen(kans, SMAL_M) && gaatVerder(punten, kans.punt, mag));
  return (goed ?? kansen.find((kans) => kanHeen(kans)) ?? kansen.find(({ punt }) => punt.deel === plek.deel))?.punt ?? null;
}

/** Op de perronrand kom je alleen bij het begin, het eind of een open deur. */
function magKrap(punten: Looppunten, van: Plaats, naar: Plaats, mag: Vloervraag): Plekvraag {
  /** Punten in een open deur, vlak bij dit vak: per vraag één keer uitgezocht. */
  const perVak = new Map<number, Looppunt[]>();
  const inDeuren = (ix: number, iz: number) => {
    const bekend = perVak.get(sleutel(ix, iz));
    if (bekend) return bekend;
    const uit: Looppunt[] = [];
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        uit.push(...punten.bij(ix + dx, iz + dz).filter((punt) => punt.deel.isDeur && isOpen(punt, mag)));
      }
    }
    perVak.set(sleutel(ix, iz), uit);
    return uit;
  };
  const bijDeur = (x: number, z: number) => inDeuren(vakVan(x), vakVan(z)).some((punt) => afstand2(punt, x, z) < BIJ_DEUR_M ** 2);
  return (x, z) => afstand2(van, x, z) < BIJ_EIND_M ** 2 || afstand2(naar, x, z) < BIJ_EIND_M ** 2 || bijDeur(x, z);
}

/** Een rechte lijn door een poortje mag alleen met de pijl mee. */
function tegenPijl({ vloer }: Vloerdeel, van: Plaats, naar: Plaats): boolean {
  if (!vloer.poort || vloer.poort.beide) return false;
  const { rx, rz } = poortmaat(vloer);
  return (naar.x - van.x) * rx + (naar.z - van.z) * rz < 0;
}

/** Slaat tussenpunten over zolang je er in een rechte lijn langs kunt: zo loopt niemand langs een raster. */
function* trekRecht(punten: Looppunten, weg: Looppunt[], krapMag: Plekvraag, mag: Vloervraag, metKaart: boolean): Werk<Looppunt[]> {
  const kan = (i: number, j: number) => {
    if (j === i + 1) return true;
    if (Math.hypot(weg[i]!.x - weg[j]!.x, weg[i]!.z - weg[j]!.z) <= 0.01) return false;
    // Recht oversteken: een rechte lijn mag geen extra stuk over de rijbaan gaan.
    const rijdt = isRijbaan(weg[i]!.deel);
    if (weg.slice(i, j + 1).some(({ deel }) => isRijbaan(deel) !== rijdt)) return false;
    const magHier = (deel: Vloerdeel) => isRijbaan(deel) === rijdt && mag(deel) && !tegenPijl(deel, weg[i]!, weg[j]!);
    return punten.vrij(weg[i]!, weg[j]!, krapMag, magHier, metKaart ? 'kaart' : 'route');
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

/**
 * `zonderLiften`: voor wie te lang op de lift stond te wachten.
 * `stapVoorStap`: met een punt in elk vak. Voor wie vastliep: op een lange rechte lijn vlak langs een trapgat
 * kom je na een duw soms niet meer uit, en van vak naar vak wel.
 */
export type Wensen = Loopwensen & { zonderLiften?: boolean; stapVoorStap?: boolean };

/** Meters die nog te gaan zijn over deze reeks vloeren. */
function langsEtappes(etappes: readonly Etappe[], kosten: Kosten): Schatting {
  const perDeel = new Map<Vloerdeel, Etappe[]>();
  for (const etappe of etappes) perDeel.set(etappe.deel, [...(perDeel.get(etappe.deel) ?? []), etappe]);
  return ({ deel, x, z }) => {
    let laagst = Infinity;
    // Een drempel of poortje ligt midden in een andere vloer: daar mag je onderweg altijd overheen.
    const hier = perDeel.get(deel) ?? (deel.isDeur && kosten(deel) < Infinity ? etappes : []);
    for (const { uit, rest } of hier) laagst = Math.min(laagst, Math.hypot(uit.x - x, uit.z - z) + rest);
    return laagst;
  };
}

type Vloergraaf = ReturnType<typeof maakVloergraaf>;

export function maakRoutezoeker(punten: Looppunten, { zoekVloeren, verdeel }: Vloergraaf, zonderKaart: () => void) {
  const zoek = maakZoektocht(punten);

  /**
   * Eerst grof over de vloeren, dan precies over de looppunten. Loopt dat stuk op een hek midden op een vloer, dan weten we
   * dat voortaan en kiezen we andere vloeren. Helpt dat niet, dan zoeken we over alle vloeren.
   */
  function* zoekWeg(begin: Looppunt, eind: Looppunt, krapMag: Plekvraag, kosten: Kosten, wijze: Zoekwijze): Werk<boolean> {
    const mag: Deurvraag = (deur) => kosten(deur) < Infinity;
    for (let poging = 0; poging < POGINGEN; poging++) {
      const etappes = yield* zoekVloeren(begin, eind, kosten);
      if (!etappes && poging === 0) return false;
      if (!etappes) break;
      if (yield* zoek(begin, eind, krapMag, langsEtappes(etappes, kosten), mag, wijze)) return true;
      for (const { deel } of etappes) yield* verdeel(deel);
    }
    const hemelsbreed = (punt: Looppunt) => (kosten(punt.deel) === Infinity ? Infinity : Math.hypot(punt.x - eind.x, punt.z - eind.z));
    return yield* zoek(begin, eind, krapMag, hemelsbreed, mag, wijze);
  }

  return function* zoekRoute(
    van: Plaats, naar: Plaats,
    { zonderTrappen = false, zonderLiften = false, metKaart = false, stapVoorStap = false }: Wensen, wijze: Zoekwijze,
  ): Werk<Plaats[] | null> {
    const [hier, daar] = [punten.opPlek(van), punten.opPlek(naar)];
    let dichtePoort = false;
    const kosten: Kosten = (deel) => {
      const dicht = !isDoorgang(deel, metKaart);
      if (dicht && deel.vloer.poort) dichtePoort = true;
      const verboden = (zonderTrappen && isTrap(deel)) || (zonderLiften && deel.vloer.soort === 'lift');
      return dicht || verboden ? Infinity : vloerfactor(deel);
    };
    const mag = (deel: Vloerdeel) => kosten(deel) < Infinity;
    const [begin, eind] = [hier && dichtstbij(punten, hier, mag, metKaart), daar && dichtstbij(punten, daar, mag, metKaart)];
    if (!hier || !daar || !begin || !eind) return null;
    const krapMag = magKrap(punten, van, naar, mag);
    if (!(yield* zoekWeg(begin, eind, krapMag, kosten, wijze))) {
      if (dichtePoort) zonderKaart();
      return null;
    }
    const weg: Looppunt[] = [daar];
    for (let punt: Looppunt | null = eind; punt; punt = punt[wijze].via) weg.unshift(punt);
    weg.unshift(hier);
    const punt = stapVoorStap ? weg : yield* trekRecht(punten, weg, krapMag, mag, metKaart);
    return punt.map(({ x, y, z }): Plaats => ({ x, y, z }));
  };
}
