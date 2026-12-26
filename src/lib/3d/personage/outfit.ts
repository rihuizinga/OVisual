import type { Patroon } from './tekening/stoffen';
import { BROEKKLEUREN, kleuren, SCHOENKLEUREN, STOFKLEUREN } from './kleuren';
import type { Uiterlijk } from './uiterlijk';

export type Toeval = () => number;
type Kleding = Uiterlijk['kleding'];
type Lijf = Uiterlijk['lijf'];

export const uit = <T>(toeval: Toeval, lijst: readonly T[]): T => lijst[Math.min(lijst.length - 1, Math.floor(toeval() * lijst.length))]!;

/** Kiest naar gewicht: hoe hoger het getal, hoe vaker. */
export function weeg<T extends string>(toeval: Toeval, keuzes: Partial<Record<T, number>>): T {
  const rij = Object.entries(keuzes) as [T, number][];
  let rest = toeval() * rij.reduce((som, [, deel]) => som + deel, 0);
  for (const [keuze, deel] of rij) {
    rest -= deel;
    if (rest <= 0) return keuze;
  }
  return rij.at(-1)![0];
}

/** Kleuren die samen een geheel vormen: een rustige jas en broek, en één ding dat opvalt. */
export const PALETTEN = [
  { jas: ['Marineblauw', 'Camel', 'Grijs'], boven: ['Wit', 'Lichtblauw', 'Grijs'], extra: ['Bordeaux', 'Camel', 'Okergeel'] },
  { jas: ['Zwart', 'Grijs', 'Petrol'], boven: ['Zwart', 'Grijs', 'Bordeaux', 'Wit'], extra: ['Rood', 'Petrol', 'Grijs'] },
  { jas: ['Mosgroen', 'Bruin', 'Zand'], boven: ['Okergeel', 'Zand', 'Wit', 'Oranje'], extra: ['Okergeel', 'Bruin', 'Groen'] },
  { jas: ['Camel', 'Bordeaux', 'Zand'], boven: ['Wit', 'Zwart', 'Crème', 'Roze'], extra: ['Roze', 'Bordeaux', 'Bruin'] },
  { jas: ['Blauw', 'Okergeel', 'Rood', 'Groen'], boven: ['Wit', 'Marineblauw', 'Grijs', 'Paars'], extra: ['Oranje', 'Blauw', 'Rood'] },
];
export type Palet = (typeof PALETTEN)[number];

interface Stijl {
  boven: Partial<Record<Kleding['boven']['soort'], number>>;
  jas: Partial<Record<Kleding['jas']['soort'], number>>;
  onder: Partial<Record<Kleding['onder']['soort'], number>>;
  schoenen: Partial<Record<Kleding['schoenen']['soort'], number>>;
}

/** Setjes die je op een perron ziet. */
const NAAR_KANTOOR: Stijl = {
  boven: { overhemd: 5, coltrui: 3, trui: 2 },
  jas: { mantel: 5, blazer: 4, geen: 1 },
  onder: { recht: 6, jeans: 2 },
  schoenen: { nette: 6, enkellaarsjes: 3, sneakers: 2 },
};
const OP_JE_GEMAK: Stijl = {
  boven: { trui: 5, shirt: 3, overhemd: 2, hoodie: 2 },
  jas: { jack: 5, winterjas: 3, regenjas: 2, bodywarmer: 1.5, mantel: 1, geen: 3 },
  onder: { jeans: 7, recht: 3, wijd: 1 },
  schoenen: { sneakers: 6, enkellaarsjes: 2, laarzen: 1 },
};
const JONG: Stijl = {
  boven: { hoodie: 6, shirt: 3, trui: 2 },
  jas: { geen: 5, jack: 3, winterjas: 3 },
  onder: { jeans: 4, wijd: 5, recht: 1 },
  schoenen: { sneakers: 9, laarzen: 1 },
};

function kiesPatroon(toeval: Toeval, soort: Kleding['boven']['soort']): Patroon {
  if (soort === 'trui' || soort === 'coltrui') return 'brei';
  if (soort === 'overhemd') return weeg(toeval, { effen: 6, ruit: 3, strepen: 1 });
  return soort === 'shirt' ? weeg(toeval, { effen: 6, strepen: 3 }) : 'effen';
}

export interface Weer {
  koud: boolean;
}

/** Kleren die bij elkaar, bij de leeftijd en bij het weer passen. `bedekt` hoort bij een hoofddoek. */
export function kiesKleding(toeval: Toeval, lijf: Lijf, bedekt: boolean, { koud }: Weer, palet: Palet): Kleding {
  const jong = lijf.leeftijd === 'kind' || lijf.leeftijd === 'tiener';
  const stijl = jong ? JONG : toeval() < 0.4 ? NAAR_KANTOOR : OP_JE_GEMAK;
  const rokje = lijf.vorm > 0.5 && toeval() < 0.24;
  const jurk = rokje && !bedekt && toeval() < 0.45;

  let jas = weeg(toeval, stijl.jas);
  if (jas === 'geen' && koud) jas = toeval() < 0.6 ? 'winterjas' : 'jack';
  let boven = jurk ? 'jurk' : weeg(toeval, stijl.boven);
  if (bedekt && boven === 'shirt') boven = 'trui';
  const onder = rokje ? (bedekt ? 'langerok' : 'rok') : weeg(toeval, stijl.onder);
  const schoenen = weeg(toeval, stijl.schoenen);

  const broeken =
    onder === 'jeans'
      ? kleuren(BROEKKLEUREN, 'Donker denim', 'Denim', 'Licht denim', 'Zwart')
      : kleuren(BROEKKLEUREN, 'Zwart', 'Grijs', 'Zand', 'Bruin', 'Marineblauw', 'Mosgroen');
  const leer =
    schoenen === 'sneakers'
      ? kleuren(SCHOENKLEUREN, 'Wit', 'Zwart', 'Grijs', 'Blauw', 'Rood')
      : kleuren(SCHOENKLEUREN, 'Zwart', 'Bruin', 'Cognac');
  return {
    boven: { soort: boven, kleur: uit(toeval, kleuren(STOFKLEUREN, ...palet.boven)), patroon: kiesPatroon(toeval, boven) },
    jas: { soort: jas, kleur: uit(toeval, kleuren(STOFKLEUREN, ...palet.jas)) },
    onder: { soort: onder, kleur: uit(toeval, broeken) },
    schoenen: { soort: schoenen, kleur: uit(toeval, leer) },
  };
}

/** Tas, bril, muts en wat er verder meegaat op reis. */
export function kiesAccessoires(toeval: Toeval, lijf: Lijf, { koud }: Weer, palet: Palet): Uiterlijk['accessoires'] {
  const oud = lijf.leeftijd === 'oud';
  const kind = lijf.leeftijd === 'kind';
  const jong = lijf.leeftijd === 'tiener';
  const opvallend = () => uit(toeval, kleuren(STOFKLEUREN, ...palet.extra));
  const hoed = weeg(toeval, { geen: koud ? 60 : 88, muts: koud ? 28 : 5, pet: oud ? 1 : 5, hoed: oud ? 14 : 1 });
  const tas = weeg(toeval, {
    geen: 44,
    rugzak: oud ? 8 : 38,
    schoudertas: kind ? 0 : lijf.vorm > 0.5 ? 20 : 8,
    draagtas: kind || oud ? 0 : 7,
    heuptas: jong ? 6 : 1,
  });
  const koffer = !kind && toeval() < 0.1;
  return {
    hoed: { soort: hoed, kleur: opvallend() },
    bril: weeg(toeval, { geen: oud ? 40 : 74, rond: 13, recht: 13 }),
    tas: { soort: tas, kleur: opvallend() },
    sjaal: toeval() < (koud ? 0.4 : 0.12) ? opvallend() : null,
    das: { soort: 'geen', kleur: '#d99a2b' },
    koptelefoon: !oud && !kind && hoed === 'geen' && toeval() < 0.1,
    koffer: koffer ? opvallend() : null,
    stok: oud && !koffer && toeval() < 0.35,
    inHand: !kind && !koffer && toeval() < 0.1 ? 'koffie' : 'niets',
    handschoenen: null,
    gereedschap: 'geen',
  };
}
