import * as THREE from 'three';
import type { Drager } from './beweging/hand/drager';
import { NS_GEEL } from '../merken/ns';
import { bloteArmen, bloteBenen, eigenMouwen, maakMasker } from './onderdelen';
import { PATRONEN } from './tekening/stoffen';
import { BLAD, zetMasker } from './tekening/bladen';
import type { Uiterlijk } from './uiterlijk';
import { FLUITPLEK, rekVan } from './vorm/skelet';
import { STOF } from './vorm/stof';

/** Gele biezen op het uniform. */
const ACCENT = NS_GEEL;
/** Geel dat ook in het donker opvalt. */
const POLITIEGEEL = '#dbe52a';
/** Op deze kleding zit iets geels. */
const METGEEL: readonly string[] = ['uniform', 'dienstvest', 'dienstblazer', 'politie'];
const kleur = new THREE.Color();
const WIT = 0.7;

/** Kaak breder, wangen voller, gezicht langer, neus groter. */
const GEZICHT: Record<Uiterlijk['gezicht']['vorm'], readonly [number, number, number, number]> = {
  ovaal: [0, 0, 0, 0],
  rond: [0.35, 1, -0.55, 0.15],
  hoekig: [1, -0.1, 0.1, 0.5],
  smal: [-0.55, -0.7, 0.8, 0.35],
  hart: [-0.9, 0.55, 0, -0.35],
};

const HOOFDMAAT: Record<Uiterlijk['lijf']['leeftijd'], number> = { kind: 1.26, tiener: 1.1, volwassen: 1.045, oud: 1.045 };
/** Kruin in de rusthouding: van de nek tot boven op het hoofd. */
const [NEK, KRUIN] = [1.575, 0.206];

/** Hoeveel buik, borst, heupen en dikte iemand heeft ten opzichte van de vorm in rust. */
function maten({ leeftijd, bouw, vorm }: Uiterlijk['lijf']): [number, number, number, number] {
  const kind = leeftijd === 'kind';
  return [
    Math.max(0, bouw - 0.3) * 0.11 + (leeftijd === 'oud' ? 0.012 : 0),
    kind ? 0 : Math.max(0, vorm - 0.5) * 2 * 0.043,
    kind ? -0.006 : (vorm - 0.42) * 0.034,
    -0.007 + bouw * 0.024,
  ];
}

/** Hoe ver de armen van het lijf blijven: bij een stevig lijf, een dikke jas of een tas opzij verder. */
function ruimteVoorArmen(bouw: number, jas: Uiterlijk['kleding']['jas']['soort'], tas: Uiterlijk['accessoires']['tas']['soort']) {
  const stevig = Math.max(0, bouw - 0.4);
  const dik = jas === 'winterjas' || jas === 'bodywarmer' ? 0.06 : 0;
  const opzij = tas === 'schoudertas' || tas === 'draagtas' ? 0.04 + stevig * 0.2 : 0;
  return stevig * 0.24 + Math.max(dik, opzij);
}

export function maakDrager({ lijf, kleding: k, accessoires: a }: Uiterlijk): Drager {
  const hoofd = HOOFDMAAT[lijf.leeftijd];
  const mijn = maten(lijf);
  return {
    hoofd,
    schaal: lijf.lengte / (NEK + KRUIN * hoofd),
    oud: lijf.leeftijd === 'oud',
    koffer: a.koffer !== null && !a.rolstoel,
    stok: a.stok && !a.rolstoel,
    rolstoel: !!a.rolstoel,
    zijtas: !a.rolstoel && (a.tas.soort === 'schoudertas' || a.tas.soort === 'draagtas'),
    rugzak: a.tas.soort === 'rugzak',
    inHand: a.inHand,
    gereedschap: a.gereedschap,
    fluit: k.jas.soort === 'uniform',
    ruim: ruimteVoorArmen(lijf.bouw, k.jas.soort, a.tas.soort),
    bol: rekVan(FLUITPLEK).reduce((som, rek, i) => som + rek * mijn[i]!, 0),
  };
}

/** Tint die bij de huid past: bij iedereen anders, dus uitgerekend en niet gekozen. */
const donkerder = (hex: string, deel: number) => `#${new THREE.Color(hex).multiplyScalar(deel).getHexString()}`;

function kleuren({ gezicht, haar, kleding: k, accessoires: a }: Uiterlijk): [stof: number, kleur: string, ruw: number][] {
  const jurk = k.boven.soort === 'jurk';
  const metJas = k.jas.soort !== 'geen';
  const bloot = k.onder.soort === 'kort' && !jurk;
  const kous = bloot || k.schoenen.kleur !== '#1c1b1f' ? gezicht.huid : '#26242b';
  const blotebenen = jurk || ['rok', 'langerok', 'kort'].includes(k.onder.soort);
  const accent = k.jas.soort === 'politie' ? POLITIEGEEL : ACCENT;
  const mouw = eigenMouwen(k) ? k.boven.kleur : k.jas.kleur;
  const leer = k.schoenen.soort === 'sneakers' ? 0.72 : 0.42;
  return [
    [STOF.huid, gezicht.huid, 0.56],
    [STOF.hand, a.handschoenen ?? gezicht.huid, a.handschoenen ? 0.45 : 0.56],
    [STOF.haar, haar.kleur, 0.6],
    [STOF.kroes, haar.kleur, 0.95],
    [STOF.baard, haar.kleur, 0.7],
    [STOF.boven, k.boven.kleur, 0.9],
    [STOF.kraag, '#efe9dc', 0.8],
    [STOF.jas, metJas ? k.jas.kleur : k.boven.kleur, { winterjas: 0.5, bodywarmer: 0.5, regenjas: 0.34 }[k.jas.soort as string] ?? 0.84],
    [STOF.hemd, k.boven.kleur, 0.9],
    [STOF.mouw, mouw, 0.84],
    [STOF.onderarm, bloteArmen(k) ? gezicht.huid : mouw, 0.8],
    [STOF.broek, k.onder.kleur, 0.88],
    [STOF.rok, jurk ? k.boven.kleur : k.onder.kleur, 0.88],
    [STOF.onderbeen, blotebenen ? kous : k.onder.kleur, 0.8],
    [STOF.kous, kous, bloot ? 0.56 : 0.7],
    [STOF.schoen, k.schoenen.kleur, leer],
    [STOF.zool, k.schoenen.soort === 'sneakers' ? '#dcd7cb' : '#17161a', 0.8],
    [STOF.hoed, a.hoed.kleur, a.hoed.soort === 'helm' ? 0.3 : 0.92],
    [STOF.sjaal, a.sjaal ?? a.das.kleur, 0.95],
    [STOF.tas, a.tas.kleur, 0.72],
    [STOF.bril, '#1b191c', 0.25],
    [STOF.metaal, '#b9bdc4', 0.28],
    [STOF.wit, '#f2ede2', 0.95],
    [STOF.koffer, a.rolstoel ?? a.koffer ?? '#2f7f86', 0.35],
    [STOF.scherm, '#8fb7e8', 0.15],
    [STOF.beker, '#e9dfcf', 0.7],
    [STOF.hout, '#6b4426', 0.45],
    [STOF.donker, '#232127', a.rolstoel ? 0.85 : 0.5],
    [STOF.merk, accent, 0.7],
    [STOF.opschrift, accent, 0.7],
    [STOF.merkje, k.jas.kleur, 0.84],
    [STOF.band, METGEEL.includes(k.jas.soort) ? accent : k.boven.kleur, 0.6],
  ];
}

/** Een overhemd onder een nette jas zit in de broek. */
const ingestopt = ({ boven, jas }: Uiterlijk['kleding']) =>
  boven.soort.startsWith('overhemd') && ['mantel', 'blazer', 'dienstblazer', 'uniform', 'dienstvest', 'vest'].includes(jas.soort);
const inLaars = ({ schoenen, onder }: Uiterlijk['kleding']) => schoenen.soort === 'laarzen' && onder.soort !== 'wijd';

const STOPPELS: Record<Uiterlijk['haar']['baard'], number> = { geen: 0, stoppels: 0.6, snor: 0.12, kort: 0.75, vol: 0.9 };

/** Schrijft alles wat vast is aan iemand in één rij van het kleurenblad. */
export function schrijfUiterlijk(getallen: Float32Array, i: number, u: Uiterlijk, extraMasker = 0) {
  const rij = i * BLAD.breedte * 4;
  const zet = (kolom: number, a: number, b: number, c: number, d: number) => {
    const k = rij + kolom * 4;
    [getallen[k], getallen[k + 1], getallen[k + 2], getallen[k + 3]] = [a, b, c, d];
  };
  const zetKleur = (kolom: number, hex: string, d: number) => {
    kleur.set(hex);
    // Echte stof kaatst nooit alles terug; wit blijft zo onder de gloed van de zon.
    zet(kolom, kleur.r * WIT, kleur.g * WIT, kleur.b * WIT, d);
  };
  for (const [stof, hex, ruw] of kleuren(u)) zetKleur(stof, hex, ruw);
  const { leeftijd, bouw, vorm } = u.lijf;
  const kind = leeftijd === 'kind';
  const [oud, vrouwelijk] = [leeftijd === 'oud', kind ? 0 : Math.max(0, vorm - 0.5) * 2];
  zet(BLAD.lijf, ...maten(u.lijf));
  const [kaak, wang, lang, neus] = GEZICHT[u.gezicht.vorm];
  const vol = (bouw - 0.35) * 0.9;
  zet(
    BLAD.gezicht,
    kaak - vrouwelijk * 0.4 + vol * 0.6 - (kind ? 0.2 : 0),
    wang + vol + (kind ? 0.8 : 0),
    lang - (kind ? 0.6 : 0),
    neus - vrouwelijk * 0.35 - (kind ? 0.9 : 0) + (oud ? 0.5 : 0),
  );
  zetKleur(BLAD.ogen, u.gezicht.ogen, oud ? 1 : 0);
  const brauw = u.haar.soort === 'hoofddoek' ? '#2a1c14' : donkerder(u.haar.kleur, 0.62);
  zetKleur(BLAD.wenkbrauw, brauw, kind ? 0.7 : 1.12 - vrouwelijk * 0.32);
  zet(
    BLAD.overig,
    0,
    (u.kleding.jas.soort === 'geen' || u.kleding.jas.soort === 'schort' ? 0 : 1) +
      (inLaars(u.kleding) ? 2 : 0) +
      (ingestopt(u.kleding) ? 4 : 0) +
      (u.kleding.boven.soort === 'jurk' ? 8 : 0) +
      (inLaars(u.kleding) || bloteBenen(u.kleding) ? 0 : 16) +
      (u.kleding.boven.soort === 'hoodie' ? 32 : 0),
    STOPPELS[u.haar.baard],
    1 - vrouwelijk,
  );
  zetMasker(getallen, i, maakMasker(u) | extraMasker);
  const { boven, jas, onder } = u.kleding;
  const patroon = PATRONEN.indexOf(boven.patroon);
  const breimuts = u.accessoires.hoed.soort === 'muts' || u.accessoires.sjaal ? 1 : 0;
  const plat = u.accessoires.hoed.soort !== 'geen' ? 2 : 0;
  zet(
    BLAD.patroon,
    patroon,
    jas.soort === 'geen' ? patroon : jas.soort === 'vest' ? PATRONEN.indexOf('brei') : 0,
    onder.soort === 'jeans' ? PATRONEN.indexOf('denim') : 0,
    breimuts + plat,
  );
}
