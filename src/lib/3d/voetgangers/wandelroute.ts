import type { Werk } from '../navigatie';
import { maakRij } from '../navigatie/rij';
import type { Plaats } from '../wereld/typen';
import { BREED, NIETS, RIJBAAN, type Stoepkaart } from './stoepkaart';

const BUREN = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]] as const;
/** Na zoveel vakjes mag het volgende beeld. */
const HAP = 24;
/** Verder zoeken dan dit is een omweg die niemand loopt. */
const MEESTE_VAKJES = 9000;
/** Zo ver kijken we vooruit om een stuk recht te trekken. */
const RECHT_M = 14;

type Vakje = readonly [i: number, k: number];
export const vakje = ({ x, z }: Pick<Plaats, 'x' | 'z'>): Vakje => [Math.floor(x), Math.floor(z)];

/** Kun je hier recht oversteken over alleen ruime stoep? */
function isRecht({ isRuim }: Stoepkaart, [i, k]: Vakje, [a, b]: Vakje): boolean {
  const stappen = Math.ceil(Math.hypot(a - i, b - k) * 1.5);
  for (let n = 1; n < stappen; n++) {
    if (!isRuim(Math.round(i + ((a - i) * n) / stappen), Math.round(k + ((b - k) * n) / stappen))) return false;
  }
  return true;
}

/** Vakjes die op één lijn liggen, of waar je recht overheen kunt, vallen weg. */
export function trekRecht(kaart: Stoepkaart, vakjes: readonly Vakje[]): Vakje[] {
  const uit: Vakje[] = [vakjes[0]!];
  for (let van = 0; van < vakjes.length - 1;) {
    let naar = van + 1;
    const [a, b] = [vakjes[van]!, vakjes[van + 1]!];
    const inLijn = (n: number) => ([0, 1] as const).every((as) => vakjes[n]![as] - a[as] === (b[as] - a[as]) * (n - van));
    const zelfde = (n: number) => kaart.soortOp(...vakjes[n]!) === kaart.soortOp(...a);
    for (let n = van + 2; n < vakjes.length && n <= van + RECHT_M; n++) {
      if ((inLijn(n) && zelfde(n)) || isRecht(kaart, a, vakjes[n]!)) naar = n;
    }
    uit.push(vakjes[naar]!);
    van = naar;
  }
  return uit;
}

/** Zoekt in hapjes een weg over de stoep, en gebruikt daarvoor steeds dezelfde rijen. Eén zoektocht tegelijk. */
export function maakWandelzoeker(kaart: Stoepkaart) {
  const meters = new Float32Array(BREED * BREED);
  const vorige = new Int32Array(BREED * BREED);
  const beurt = new Uint32Array(BREED * BREED);
  const klaar = new Uint32Array(BREED * BREED);
  let nummer = 0;

  function terug(eind: number, [i, k]: Vakje): Vakje[] {
    const uit: Vakje[] = [[i, k]];
    for (let plek = eind; vorige[plek]! >= 0;) {
      const [di, dk] = BUREN[vorige[plek]!]!;
      [i, k] = [i - di, k - dk];
      plek = kaart.vak(i, k);
      uit.unshift([i, k]);
    }
    return uit;
  }

  return function* zoek(van: Plaats, naar: Plaats): Werk<Plaats[] | null> {
    nummer++;
    const [begin, [ei, ek]] = [vakje(van), vakje(naar)];
    if (kaart.soortOp(ei, ek) === NIETS) return null;
    const rij = maakRij<Vakje>();
    const eerste = kaart.vak(...begin);
    [meters[eerste], vorige[eerste], beurt[eerste]] = [0, -1, nummer];
    rij.voegToe(begin, 0);
    for (let keer = 1; !rij.leeg() && keer < MEESTE_VAKJES; keer++) {
      const nu = rij.neem();
      const plek = kaart.vak(...nu);
      if (nu[0] === ei && nu[1] === ek) {
        const punten = trekRecht(kaart, terug(plek, nu)).map((een) => kaart.midden(...een));
        return [van, ...punten.slice(1)];
      }
      if (klaar[plek] === nummer) continue;
      klaar[plek] = nummer;
      BUREN.forEach(([di, dk, ver], welke) => {
        const [i, k] = [nu[0] + di, nu[1] + dk];
        // De kaart is een venster: voorbij de helft kom je er aan de andere kant weer in.
        if (Math.max(Math.abs(i - begin[0]), Math.abs(k - begin[1])) >= BREED / 2) return;
        const totaal = meters[plek]! + ver * kaart.kost(i, k);
        const buur = kaart.vak(i, k);
        if (totaal === Infinity || (beurt[buur] === nummer && totaal >= meters[buur]! - 0.001)) return;
        [meters[buur], vorige[buur], beurt[buur]] = [totaal, welke, nummer];
        rij.voegToe([i, k], totaal + Math.hypot(ei - i, ek - k));
      });
      if (keer % HAP === 0) yield;
    }
    return null;
  };
}

/** Komt iemand op dit stuk van de route van de stoep op de rijbaan? */
export const staptOpWeg = ({ soortOp }: Stoepkaart, van: Plaats, naar: Plaats): boolean =>
  soortOp(...vakje(van)) !== RIJBAAN && soortOp(...vakje(naar)) === RIJBAAN;
