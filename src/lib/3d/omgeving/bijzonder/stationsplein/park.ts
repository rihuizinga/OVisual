import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Hindernis, Zitplek } from '../../../wereld/typen';
import { ligtOp } from '../../straat/kaart/zoekGrond';
import type { Gronddeel } from '../../straat/typen';
import { legBalk, legVlak, legZijkant, type Bak, type Plek } from './bak';

/** Het park tussen het hotel en het kantoor, in meters vanaf de zuidoosthoek van het Huis van Delft. */
const PARK: readonly Punt[] = [[58, 176], [98, 176], [108, 292], [80, 292], [58, 240]];
/**
 * Lage randen van beton om op te zitten. Hun plek en breedte zijn de smalle stroken om het groen op de kaart. De hoogte en de openingen
 * zijn geschat: op de hoogtekaart (AHN) is dit nog een bouwplaats.
 */
export const PARKRAND = { hoog: 0.42, breed: 0.6, lang: 9, open: 2 } as const;
/** Banken volgens de BGT die op zo'n rand staan. Daar ligt hout met een leuning, en de rand loopt er door. */
const BANKEN: readonly Punt[] = [[73.2, 205.9], [74.6, 210.2], [84.2, 189.8]];
const BANK = { half: 0.9, dik: 0.06, leuning: [0.68, 0.84] } as const;
const PAD: ReadonlySet<Gronddeel['soort']> = new Set(['natuursteen', 'stoeprand', 'klinkerHalfsteens']);
const STAP_M = 1;

/** Eén rand, als strook tussen het pad en het groen. */
export interface Parkrand {
  /** Langs het pad, en even veel punten aan de groene kant. */
  buiten: Punt[];
  binnen: Punt[];
}

/** Deelt een ring in stukken van hooguit een meter; de hoeken blijven. */
function verdeel(ring: readonly Punt[]): Punt[] {
  return ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    const aantal = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STAP_M);
    return Array.from({ length: aantal }, (_, j): Punt => [a[0] + ((b[0] - a[0]) * j) / aantal, a[1] + ((b[1] - a[1]) * j) / aantal]);
  });
}

/** Loodrecht op de rand in punt `i`, het groen in. */
function naarGroen(punten: readonly Punt[], i: number, kant: number): Punt {
  const [a, b] = [punten.at(i - 1)!, punten[(i + 1) % punten.length]!];
  const ver = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(-(b[1] - a[1]) / ver) * kant, ((b[0] - a[0]) / ver) * kant];
}

/** Verdeelt de punten waar een rand mag in rijen van hooguit `lang` meter, met een opening ertussen. Bij een bank loopt hij door. */
function knipOpen(punten: readonly Punt[], mag: (i: number) => boolean, bijBank: (plek: Punt) => boolean): number[][] {
  const rijen: number[][] = [[]];
  let open = 0;
  punten.forEach((punt, i) => {
    if (!mag(i)) open = 1;
    else if (open > 0 && !bijBank(punt)) open--;
    else {
      open = 0;
      rijen.at(-1)!.push(i);
      if (rijen.at(-1)!.length <= PARKRAND.lang || bijBank(punt)) return;
      open = PARKRAND.open - 1;
    }
    if (rijen.at(-1)!.length) rijen.push([]);
  });
  return rijen.filter(({ length }) => length > 2);
}

const oppervlakte = ({ ringen }: Gronddeel) => Math.abs(oppervlak(ringen[0]!));
/** Gemiddelde breedte van een lange strook. */
function breedte(deel: Gronddeel): number {
  const ring = deel.ringen[0]!;
  const omtrek = ring.reduce((som, [x, z], i) => som + Math.hypot(x - ring.at(i - 1)![0], z - ring.at(i - 1)![1]), 0);
  return (2 * oppervlakte(deel)) / omtrek;
}

/** Een rand op elke smalle strook tussen het groen en een pad, met openingen om het gras op te lopen. */
export function kiesParkranden(delen: readonly Gronddeel[], [hx, hz]: Punt): Parkrand[] {
  const park = PARK.map(([x, z]): Punt => [x + hx, z + hz]);
  const hier = delen.filter(({ ringen, peil }) => peil === 'hoog' && ringen[0]?.some((plek) => ligtIn(plek, park)));
  const stroken = hier.filter((deel) => deel.soort === 'stoeprand' && breedte(deel) > 0.5 && breedte(deel) < 0.8);
  // Naast een strook die dubbel loopt of aan een berm grenst kun je niet staan.
  const paden = hier.filter((deel) => !stroken.includes(deel) && PAD.has(deel.soort));
  const isGroen = ({ soort }: Gronddeel) => soort === 'gras' || soort === 'beplanting';
  return hier.filter((deel) => isGroen(deel) && oppervlakte(deel) > 50).flatMap(({ ringen }) => {
    const punten = verdeel(ringen[0]!);
    const kant = oppervlak(ringen[0]!) > 0 ? 1 : -1;
    const opzij = ([x, z]: Punt, i: number, ver: number): Punt => {
      const [nx, nz] = naarGroen(punten, i, kant);
      return [x + nx * ver, z + nz * ver];
    };
    const ligt = (op: readonly Gronddeel[], i: number, ver: number) => op.some((deel) => ligtOp(opzij(punten[i]!, i, -ver), deel.ringen));
    const langsPad = punten.map((punt, i) => ligtIn(punt, park) && ligt(stroken, i, PARKRAND.breed / 2) && ligt(paden, i, 1.2));
    const bijBank = ([x, z]: Punt) => BANKEN.some(([bx, bz]) => Math.hypot(hx + bx - x, hz + bz - z) < BANK.half + 0.6);
    return knipOpen(punten, (i) => langsPad[i]!, bijBank).map((rij) => ({
      buiten: rij.map((i) => opzij(punten[i]!, i, -PARKRAND.breed)), binnen: rij.map((i) => punten[i]!),
    }));
  });
}

const omtrek = ({ buiten, binnen }: Parkrand): Punt[] => [...buiten, ...binnen.toReversed()];

interface Bankplek { midden: Punt; langs: Punt; naarPad: Punt }

const tussen = ([ax, az]: Punt, [bx, bz]: Punt): Punt => [(ax + bx) / 2, (az + bz) / 2];
const midden = ({ buiten, binnen }: Parkrand, i: number) => tussen(buiten[i]!, binnen[i]!);

/** Waar het hout op de randen ligt. */
function bankplekken(randen: readonly Parkrand[], [hx, hz]: Punt): Bankplek[] {
  return BANKEN.flatMap(([x, z]) => {
    const bij = randen.flatMap((rand) => rand.binnen.slice(1, -1).map((_, k) => ({ rand, i: k + 1 })))
      .map((plek) => ({ ...plek, midden: midden(plek.rand, plek.i) }))
      .map((plek) => ({ ...plek, ver: Math.hypot(plek.midden[0] - hx - x, plek.midden[1] - hz - z) }))
      .sort((a, b) => a.ver - b.ver)[0];
    if (!bij || bij.ver > 1.5) return [];
    const [van, naar] = [midden(bij.rand, bij.i - 1), midden(bij.rand, bij.i + 1)];
    const lang = Math.hypot(naar[0] - van[0], naar[1] - van[1]);
    const [b, g] = [bij.rand.buiten[bij.i]!, bij.rand.binnen[bij.i]!];
    const breed = Math.hypot(b[0] - g[0], b[1] - g[1]);
    return [{
      midden: bij.midden, langs: [(naar[0] - van[0]) / lang, (naar[1] - van[1]) / lang],
      naarPad: [(b[0] - g[0]) / breed, (b[1] - g[1]) / breed],
    }];
  });
}

/** Houten zitting met een leuning aan de groene kant. */
function legBank(bak: Bak, { midden: [x, z], langs: [lx, lz], naarPad: [nx, nz] }: Bankplek) {
  const op = (langs: number, dwars: number, y: number): Plek => [x + lx * langs + nx * dwars, y, z + lz * langs + nz * dwars];
  const y = PARKRAND.hoog + BANK.dik / 2;
  legBalk(bak, op(-BANK.half, 0.05, y), op(BANK.half, 0.05, y), [0.46, BANK.dik], 'hout');
  for (const hoog of BANK.leuning) legBalk(bak, op(-BANK.half, -0.22, hoog), op(BANK.half, -0.22, hoog), [0.04, 0.11], 'hout');
  for (const kant of [-0.7, 0.7]) legBalk(bak, op(kant, -0.26, PARKRAND.hoog), op(kant, -0.26, 0.9), [0.05, 0.05], 'staal');
}

export function legParkranden(bak: Bak, randen: readonly Parkrand[], hoek: Punt) {
  for (const rand of randen) {
    legVlak(bak, [omtrek(rand)], 'beton', PARKRAND.hoog);
    legZijkant(bak, [omtrek(rand)], 'beton', -0.05, PARKRAND.hoog);
  }
  bankplekken(randen, hoek).forEach((bank) => legBank(bak, bank));
}

/** De losse bank van de kaart vervalt, want daar ligt al hout op de rand. */
export const isParkbank = ([x, z]: Punt, [hx, hz]: Punt) => BANKEN.some(([bx, bz]) => Math.hypot(hx + bx - x, hz + bz - z) < 0.5);

export const parkhindernissen = (randen: readonly Parkrand[]): Hindernis[] =>
  randen.map((rand) => ({ vlak: omtrek(rand), van: 0, tot: PARKRAND.hoog }));

/** Twee plaatsen op elke bank en op elke rand zonder bank, met je voeten op het pad. */
export function parkzitjes(randen: readonly Parkrand[], hoek: Punt): Zitplek[] {
  const banken = bankplekken(randen, hoek);
  const zit = (id: string, [x, z]: Punt, [nx, nz]: Punt, hoog: number): Zitplek => ({
    id, x: x + nx * 0.12, y: 0, z: z + nz * 0.12, hoek: Math.atan2(nx, -nz), zitvlak: { hoog },
  });
  const opBank = banken.flatMap(({ midden: [x, z], langs: [lx, lz], naarPad }, nummer) => [-0.45, 0.45].map((langs) =>
    zit(`parkbank-${nummer}-${langs < 0 ? 'a' : 'b'}`, [x + lx * langs, z + lz * langs], naarPad, PARKRAND.hoog + BANK.dik)));
  const opRand = randen.flatMap(({ buiten, binnen }, nummer) => [...new Set([1, buiten.length - 2])].flatMap((i) => {
    const [[bx, bz], [gx, gz]] = [buiten[i]!, binnen[i]!];
    const plek = tussen([bx, bz], [gx, gz]);
    if (banken.some((bank) => Math.hypot(bank.midden[0] - plek[0], bank.midden[1] - plek[1]) < 2)) return [];
    const breed = Math.hypot(bx - gx, bz - gz);
    return zit(`park-${nummer}-${i}`, plek, [(bx - gx) / breed, (bz - gz) / breed], PARKRAND.hoog);
  }));
  return [...opBank, ...opRand];
}
