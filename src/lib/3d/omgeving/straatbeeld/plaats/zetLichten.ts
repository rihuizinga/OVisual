import type { Punt } from '../../../spoor/spoorpad';
import type { Lichtsoort } from '../typen';
import { verschil } from './richting';

/** Een stoplicht dat op straatfoto's herkend is; `kijktNaar` in graden, 0 is noord. De plek klopt op een meter of vijf. */
export interface Fotolicht { plek: Punt; kijktNaar: number; soort: Lichtsoort; oud?: boolean }
/** Eén rijrichting van een weg. */
export type Rijlijn = readonly Punt[];

export interface GezetLicht extends Fotolicht { kruising: number; beurt: 0 | 1 }

/** Zo ver mag de foto ernaast zitten. */
const FOTO_M = 15;
/** Een oude foto telt alleen als hij zo dicht bij een paal is die er nog staat, en zoveel anders kijkt dan wat er al hangt. */
const [OUD_M, ANDERS] = [5, 55];
/** Twee palen op de kaart die zo dicht bij elkaar staan, zijn er één. */
const DUBBEL_M = 0.8;
/** Een stoplicht staat rechts van de rijstrook, hooguit zo ver ernaast. */
const NAAST_M = 7;
/** Scheelt de strook meer dan dit met de foto, dan is het een andere straat. */
const HOOGSTENS = 50;
/** Palen die zo dicht bij elkaar staan, horen bij hetzelfde kruispunt. */
const KRUISING_M = 32;
const GRAAD = 180 / Math.PI;

const ver = ([ax, az]: Punt, [bx, bz]: Punt) => Math.hypot(ax - bx, az - bz);
const heel = (graden: number) => ((Math.round(graden) % 360) + 360) % 360;

/** Waar het dichtstbijzijnde stuk van deze strook heen gaat, hoe ver die ligt en of de plek rechts ervan is. */
export function bijStrook([x, z]: Punt, lijn: Rijlijn) {
  let beste = { ver: Infinity, richting: 0, rechts: false, langs: 0 };
  let gehad = 0;
  for (let i = 1; i < lijn.length; i++) {
    const [[ax, az], [bx, bz]] = [lijn[i - 1]!, lijn[i]!];
    const [dx, dz] = [bx - ax, bz - az];
    const lang = Math.hypot(dx, dz);
    if (lang === 0) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lang ** 2));
    const [px, pz] = [x - ax - t * dx, z - az - t * dz];
    const afstand = Math.hypot(px, pz);
    if (afstand < beste.ver) {
      beste = { ver: afstand, richting: Math.atan2(dx, -dz) * GRAAD, rechts: dx * pz - dz * px > 0, langs: gehad + t * lang };
    }
    gehad += lang;
  }
  return beste;
}

/** De strook waar dit licht voor geldt: de bestuurder rijdt het tegemoet en ziet het rechts. */
export function strookVan(plek: Punt, kijktNaar: number, stroken: readonly Rijlijn[]) {
  return stroken.map((lijn, nummer) => ({ nummer, ...bijStrook(plek, lijn) }))
    .filter((een) => een.ver < NAAST_M && een.rechts && verschil(een.richting + 180, kijktNaar) <= HOOGSTENS)
    .sort((a, b) => a.ver - b.ver)[0] ?? null;
}

/** Elke paal krijgt hooguit één foto en andersom, de dichtstbijzijnde eerst. */
function koppel(palen: readonly Punt[], fotos: readonly Fotolicht[], hoogstens = FOTO_M): Fotolicht[] {
  const paren = palen.flatMap((paal, i) => fotos.map((foto, j) => ({ i, j, afstand: ver(paal, foto.plek) })))
    .filter(({ afstand }) => afstand < hoogstens).sort((a, b) => a.afstand - b.afstand);
  const [palenOp, fotosOp] = [new Set<number>(), new Set<number>()];
  return paren.flatMap(({ i, j }) => {
    if (palenOp.has(i) || fotosOp.has(j)) return [];
    palenOp.add(i);
    fotosOp.add(j);
    return [{ ...fotos[j]!, plek: palen[i]! }];
  });
}

/** Nummert de kruispunten: alles wat via stappen van `KRUISING_M` aan elkaar vastzit. */
function nummerKruisingen(plekken: readonly Punt[]): number[] {
  const nummers = plekken.map(() => -1);
  let nummer = 0;
  for (let begin = 0; begin < plekken.length; begin++) {
    if (nummers[begin]! >= 0) continue;
    const rij = [begin];
    nummers[begin] = nummer;
    for (let nu = rij.pop(); nu !== undefined; nu = rij.pop()) {
      plekken.forEach((plek, i) => {
        if (nummers[i]! >= 0 || ver(plek, plekken[nu!]!) >= KRUISING_M) return;
        nummers[i] = nummer;
        rij.push(i);
      });
    }
    nummer++;
  }
  return nummers;
}

/**
 * Een kruispunt waar op recente foto's geen enkel licht een bestuurder aankijkt, mist zijn autolichten. Daar vertellen oudere foto's
 * wat er nog meer aan de palen hangt.
 */
function uitOudeFotos(
  palen: readonly Punt[], nieuw: readonly Fotolicht[], oud: readonly Fotolicht[], voorAuto: (een: Fotolicht) => boolean,
) {
  const nummers = nummerKruisingen(nieuw.map(({ plek }) => plek));
  const compleet = new Set(nummers.filter((_, i) => voorAuto(nieuw[i]!)));
  const zonder = palen.filter((paal) => {
    const bij = nummers.filter((_, i) => ver(nieuw[i]!.plek, paal) < KRUISING_M);
    return bij.length > 0 && !bij.some((nummer) => compleet.has(nummer));
  });
  const nodig = oud.filter(({ plek, soort, kijktNaar }) => soort === 'auto' && !nieuw.some((een) =>
    ver(een.plek, plek) < KRUISING_M / 2 && verschil(een.kijktNaar, kijktNaar) < ANDERS));
  return koppel(zonder, nodig, OUD_M);
}

/**
 * De paal staat precies op de kaart; de foto weet welke kant hij op kijkt en voor wie hij is. Een paal zonder foto laten we weg:
 * de kaart telt ook palen mee waar geen lamp aan hangt.
 */
export function zetLichten(palen: readonly Punt[], fotos: readonly Fotolicht[], stroken: readonly Rijlijn[]): GezetLicht[] {
  const uniek = palen.filter((paal, i) => !palen.slice(0, i).some((eerder) => ver(eerder, paal) < DUBBEL_M));
  const strookBij = ({ plek, kijktNaar, soort }: Fotolicht) => (soort === 'auto' ? strookVan(plek, kijktNaar, stroken) : null);
  const zet = (gekoppeld: Fotolicht[]) => gekoppeld.map(({ plek, kijktNaar, soort }) => {
    const strook = strookBij({ plek, kijktNaar, soort });
    return { plek, soort, kijktNaar: heel(strook ? strook.richting + 180 : kijktNaar) };
  });
  const nieuw = zet(koppel(uniek, fotos.filter(({ oud }) => !oud)));
  const lichten = [...nieuw, ...zet(uitOudeFotos(uniek, nieuw, fotos.filter(({ oud }) => oud), (een) => strookBij(een) !== null))];
  const nummers = nummerKruisingen(lichten.map(({ plek }) => plek));
  return lichten.map((licht, i) => {
    const samen = lichten.filter((_, j) => nummers[j] === nummers[i]);
    const eerste = samen.find(({ soort }) => soort === 'auto') ?? samen[0]!;
    const scheef = verschil(licht.kijktNaar, eerste.kijktNaar);
    // Tegenover elkaar en dezelfde kant op rijden en lopen tegelijk; dwars erop wacht.
    return { ...licht, kruising: nummers[i]!, beurt: Math.min(scheef, 180 - scheef) < 45 ? 0 : 1 };
  });
}
