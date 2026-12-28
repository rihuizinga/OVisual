import type { Loopwensen, Plaats } from '../wereld/typen';
import type { Vloerdeel } from './cellen';
import type { Looppunt, Looppunten } from './looppunten';
import { isSmalPoortje, type Rijvraag, type Rolstoel } from './rolstoel/rolstoel';
import { isDoorgang, isTrap, MAX_STAP_M } from './staan';
import { sleutel, vakVan } from './vakken';
import type { Werk } from './werk';
import { gestrand, kanVanRand } from './rolstoel/omweg';
import { zoekTegemoet } from './rolstoel/tegemoet';
import { isOpenGrond } from './vloeren/open';
import { poortmaat, tegenPijl, tegenPoort, voorbij } from './vloeren/poort';
import {
  isDraaideur, isOpen, isRijbaan, maakZoektocht, vloerfactor,
  type Deurvraag, type Plekvraag, type Schatting, type Stapvraag, type Zoekwijze,
} from './zoektocht';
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
const KLEM_M = 0.05;
/** Sta je al op een trap die je liever mijdt, dan loop je er langs de kortste kant af. */
const VAN_TRAP_AF_FACTOR = 20;
/**
 * Wie niet om een lift vroeg, neemt de trap of roltrap. Een lift kost aan wachten en deuren zo'n 45 meter lopen; drie keer zoveel
 * betekent dat hij pas wint als hij ook nog ruim een minuut scheelt.
 */
const LIEVER_DE_TRAP = 3;
const metTrap: Kosten = (deel) => (deel.vloer.soort === 'lift' ? LIEVER_DE_TRAP : vloerfactor(deel));
/** Sta je in een dicht poortje, dan mag de andere kant hoogstens zoveel verder zijn dan de dichtstbijzijnde. */
const OVERKANT_M = 0.8;
/** Zo dicht bij het begin mag het voor een rolstoel smaller zijn. */
const WEGKOMEN_M = 1.5;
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

/** Looppunten rond een plek, de dichtstbijzijnde eerst. */
function kansenRond(punten: Looppunten, plek: Looppunt, mag: Vloervraag): { punt: Looppunt; ver: number }[] {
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
  return kansen.sort((a, b) => a.ver - b.ver);
}

/** Wat doe je bij deze plek: begint de weg hier, of eindigt hij hier? */
type Kant = 'begin' | 'eind';

/** Het dichtstbijzijnde looppunt waar je vanaf deze plek recht naartoe kunt; aan het eind juist andersom. */
function dichtstbij(punten: Looppunten, plek: Looppunt, mag: Vloervraag, metKaart: boolean, kant: Kant): Looppunt | null {
  // Ook deze eerste of laatste stap gaat in een draaideur of poortje niet over het midden terug.
  const rond = kansenRond(punten, plek, mag).filter(({ punt }) => {
    const [van, naar] = kant === 'begin' ? [plek, punt] : [punt, plek];
    return !tegenPoort(plek.deel.vloer, van, naar);
  });
  // Wie klem tussen twee poortjes staat, begint niet in het poortje ernaast: daar loopt het dood.
  const inAnderePoort = ({ punt }: { punt: Looppunt }) => Boolean(punt.deel.vloer.poort) && punt.deel !== plek.deel;
  const kansen = [...rond.filter((kans) => !inAnderePoort(kans)), ...rond.filter(inAnderePoort)];
  const deuren = metKaart ? 'kaart' : 'route';
  const kanHeen = ({ punt }: { punt: Looppunt }, straal?: number) => punten.vrij(plek, punt, () => true, mag, deuren, straal);
  // Wie klem staat of in een hoekje is geduwd waar het niet verder gaat, maakt zich smal en stapt eerst weg.
  const goed = kansen.find((kans) => kanHeen(kans) && gaatVerder(punten, kans.punt, mag))
    ?? kansen.find((kans) => kanHeen(kans, SMAL_M) && gaatVerder(punten, kans.punt, mag));
  return (goed ?? kansen.find((kans) => kanHeen(kans)) ?? kansen.find(({ punt }) => punt.deel === plek.deel))?.punt ?? null;
}

/**
 * Ging een deur of poortje dicht terwijl je erin stond, dan loop je er nog wel uit: naar de dichtstbijzijnde plek
 * erbuiten, en die aan de andere kant. Niet tegen de pijl in, en zonder kaart niet alsnog door een poortje.
 */
function uitDeur(punten: Looppunten, plek: Looppunt, mag: Vloervraag, metKaart: boolean): Looppunt[] {
  const { deel } = plek;
  const buiten = (ander: Vloerdeel) => ander !== deel && mag(ander) && ander.vloer.soort !== 'lift';
  const magUit = (punt: Looppunt) => {
    if (!deel.vloer.poort) return true;
    const maat = poortmaat(deel.vloer);
    const [hier, daar] = [voorbij(maat, plek), voorbij(maat, punt)];
    return !tegenPoort(deel.vloer, plek, punt) && (metKaart || hier * daar > 0);
  };
  const rond = kansenRond(punten, plek, buiten).filter(({ punt }) => magUit(punt));
  const metStraal = (straal: number) => rond.filter(({ punt }) =>
    punten.vrij(plek, punt, () => true, (ander) => ander === deel || buiten(ander), deel, straal) && gaatVerder(punten, punt, buiten));
  const ruim = metStraal(SMAL_M);
  const kansen = ruim.length > 0 ? ruim : metStraal(KLEM_M);
  const eerst = kansen[0];
  if (!eerst) return [];
  const isOverkant = ({ x, z }: Looppunt) => (x - plek.x) * (eerst.punt.x - plek.x) + (z - plek.z) * (eerst.punt.z - plek.z) < 0;
  const overkant = kansen.find(({ punt, ver }) => isOverkant(punt) && Math.sqrt(ver) < Math.sqrt(eerst.ver) + OVERKANT_M);
  return overkant ? [eerst.punt, overkant.punt] : [eerst.punt];
}

function beginplekken(punten: Looppunten, uit: Looppunt | null, hier: Looppunt, mag: Vloervraag, metKaart: boolean): Looppunt[] {
  if (uit) return uitDeur(punten, uit, mag, metKaart);
  const begin = dichtstbij(punten, hier, mag, metKaart, 'begin');
  return begin ? [begin] : [];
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

/** Recht oversteken: een rechte lijn mag geen extra stuk over de rijbaan of het gras gaan. */
const grondslag = (deel: Vloerdeel) => (isRijbaan(deel) ? 'rijbaan' : isOpenGrond(deel) ? 'open' : 'gewoon');

/** Slaat tussenpunten na `vanaf` over zolang je er in een rechte lijn langs kunt: zo loopt niemand langs een raster. */
function* trekRecht(
  punten: Looppunten, weg: Looppunt[], vanaf: number, krapMag: Plekvraag, mag: Vloervraag, metKaart: boolean, past: Rijvraag | null,
): Werk<Looppunt[]> {
  const kan = (i: number, j: number) => {
    if (j === i + 1) return true;
    if (Math.hypot(weg[i]!.x - weg[j]!.x, weg[i]!.z - weg[j]!.z) <= 0.01) return false;
    const hier = grondslag(weg[i]!.deel);
    if (weg.slice(i, j + 1).some(({ deel }) => grondslag(deel) !== hier)) return false;
    const magHier = (deel: Vloerdeel) => grondslag(deel) === hier && mag(deel) && !tegenPijl(deel.vloer, weg[i]!, weg[j]!);
    const deuren = metKaart ? 'kaart' : 'route';
    return punten.vrij(weg[i]!, weg[j]!, krapMag, magHier, deuren) && (!past || past(weg[i]!, weg[j]!, deuren));
  };
  const uit = weg.slice(0, vanaf + 1);
  let i = vanaf;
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
/** `open`: open grond doet mee. */
export type Vraag = Wensen & { open?: boolean };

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

/** De gevonden weg, van het begin naar hier. */
function terugkijken(eind: Looppunt, wijze: Zoekwijze): Looppunt[] {
  const weg: Looppunt[] = [];
  for (let punt: Looppunt | null = eind; punt; punt = punt[wijze]!.via) weg.unshift(punt);
  return weg;
}

/** Wie op een krappe plek begint, moet daar wel weg kunnen. */
const pastVanaf = ({ kan }: Rolstoel, begin: Looppunt): Stapvraag => (punt, buur) =>
  kan(punt, buur) || afstand2(begin, buur.naar.x, buur.naar.z) < WEGKOMEN_M ** 2;

const isBij = (begin: Looppunt) => (punt: Looppunt) => afstand2(begin, punt.x, punt.z) < WEGKOMEN_M ** 2;

type Vloergraaf = ReturnType<typeof maakVloergraaf>;

export function maakRoutezoeker(
  punten: Looppunten, { zoekVloeren, verdeel }: Vloergraaf, rolstoelen: Rolstoel, zonderKaart: () => void,
) {
  const zoek = maakZoektocht(punten);

  /**
   * Eerst grof over de vloeren, dan precies over de looppunten. Loopt dat stuk op een hek midden op een vloer, dan weten we
   * dat voortaan en kiezen we andere vloeren. Helpt dat niet, dan zoeken we over alle vloeren.
   */
  function* zoekWeg(
    begin: Looppunt, eind: Looppunt, krapMag: Plekvraag, kosten: Kosten, wijze: Zoekwijze, past: Stapvraag | null, open: boolean,
  ): Werk<boolean> {
    const [mag, smal]: [Deurvraag, Set<Plaats>] = [(deur) => kosten(deur) < Infinity, new Set()];
    for (let poging = 0; poging < POGINGEN && !open; poging++) {
      const etappes = yield* zoekVloeren(begin, eind, kosten, past && { kan: rolstoelen.kan, smal });
      const ernaast = past && !etappes ? kansenRond(punten, begin, mag) : [];
      if (!etappes && poging === 0 && !(yield* kanVanRand(zoekVloeren, rolstoelen.kan, ernaast, begin, eind, kosten))) return false;
      if (!etappes) break;
      if (yield* zoek(begin, eind, krapMag, langsEtappes(etappes, kosten), mag, wijze, past)) return true;
      if (past) {
        const strand = gestrand(etappes, begin, wijze);
        if (!strand) break;
        smal.add(strand);
      } else for (const { deel } of etappes) yield* verdeel(deel);
    }
    const hemelsbreed = (punt: Looppunt) => (kosten(punt.deel) === Infinity ? Infinity : Math.hypot(punt.x - eind.x, punt.z - eind.z));
    return yield* zoek(begin, eind, krapMag, hemelsbreed, mag, wijze, past);
  }

  return function* zoekMet(
    van: Plaats, naar: Plaats,
    { zonderTrappen, zonderLiften, metKaart = false, stapVoorStap, rolstoel, open = false }: Vraag, wijze: Zoekwijze,
  ): Werk<Plaats[] | null> {
    const opVloer = punten.opPlek(van);
    const [hier, daar] = [opVloer ?? punten.inDichteDeur(van), punten.opPlek(naar)];
    // Een deur die dichtging terwijl je erin stond: je komt er nog wel uit.
    const uit = opVloer ? null : hier;
    let dichtePoort = false;
    const kosten: Kosten = (deel) => {
      const dicht = !isDoorgang(deel, metKaart) || (!open && isOpenGrond(deel));
      if (dicht && deel.vloer.poort) dichtePoort = true;
      if (dicht || (zonderLiften && deel.vloer.soort === 'lift') || (rolstoel && isSmalPoortje(deel.vloer))) return Infinity;
      if (!(zonderTrappen || rolstoel)) return metTrap(deel);
      if (!isTrap(deel) && !isDraaideur(deel)) return vloerfactor(deel);
      return deel === hier?.deel ? VAN_TRAP_AF_FACTOR : Infinity;
    };
    const mag = (deel: Vloerdeel) => kosten(deel) < Infinity;
    const eind = daar && dichtstbij(punten, daar, mag, metKaart, 'eind');
    if (!hier || !eind) return null;
    const krapMag = magKrap(punten, van, naar, mag);
    let [weg, kortst]: [Looppunt[] | null, number] = [null, Infinity];
    for (const punt of beginplekken(punten, uit, hier, mag, metKaart)) {
      const past = rolstoel ? pastVanaf(rolstoelen, punt) : null;
      const tocht = zoekWeg(punt, eind, krapMag, kosten, wijze, past, open);
      if (!(yield* past ? zoekTegemoet(tocht, punten, eind, isBij(punt), mag, past) : tocht)) continue;
      const lang = Math.hypot(punt.x - van.x, punt.z - van.z) + eind[wijze]!.kosten;
      if (lang < kortst) [weg, kortst] = [[hier, ...terugkijken(eind, wijze), daar], lang];
    }
    if (!weg) {
      if (!metKaart && (dichtePoort || uit?.deel.vloer.poort)) zonderKaart();
      return null;
    }
    const rij = rolstoel ? rolstoelen.langs : null;
    const recht = stapVoorStap ? weg : yield* trekRecht(punten, weg, uit ? 1 : 0, krapMag, mag, metKaart, rij);
    return recht.map(({ x, y, z }): Plaats => ({ x, y, z }));
  };
}
