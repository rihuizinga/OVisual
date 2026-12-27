import type * as THREE from 'three';
import { bovenstuk, sjaal } from './kleding/boven';
import { das } from './kleding/das';
import { gereedschap } from './kleding/gereedschap';
import { baard, hoed } from './kleding/hoofdtooi';
import { jas } from './kleding/jas';
import { benen, onderstuk } from './kleding/onder';
import { rolstoel } from './kleding/rolstoel';
import { schoen } from './kleding/schoen';
import { spullen } from './kleding/spullen';
import { draagtas, heuptas, rugzak, schoudertas } from './kleding/tassen';
import type { Gereedschap, Uiterlijk } from './uiterlijk';
import { Bouwsel, rondAf } from './vorm/bouwsel';
import { haar } from './vorm/haar';
import { hoofd } from './vorm/hoofd';
import { hals, hand } from './vorm/lijf';
import { DEEL } from './vorm/stof';
import { midden } from './vorm/ver/midden';
import { kiesStukken } from './vorm/ver/stukken';
import { schim, stip, VERRE_STUKKEN, verweg } from './vorm/ver/verweg';

function huid(): Bouwsel {
  const bouw = new Bouwsel();
  hoofd(bouw, true);
  hals(bouw, 22, 8);
  hand(bouw, true);
  return bouw;
}

function losseSjaal(): Bouwsel {
  const bouw = new Bouwsel();
  sjaal(bouw);
  return bouw;
}

type Soort<T> = T extends { soort: infer S } ? S : never;
const MAKERS: Record<string, (soort: string) => Bouwsel> = {
  huid,
  benen,
  spullen,
  rugzak,
  rolstoel,
  schoudertas,
  draagtas,
  heuptas,
  midden,
  verweg,
  stip,
  schim,
  sjaal: losseSjaal,
  das: (s) => das(s as Exclude<Soort<Uiterlijk['accessoires']['das']>, 'geen'>),
  haar: (s) => haar(s as Exclude<Soort<Uiterlijk['haar']>, 'kaal'>),
  baard: (s) => baard(s as 'snor' | 'kort' | 'vol'),
  boven: (s) => bovenstuk(s as Soort<Uiterlijk['kleding']['boven']>),
  jas: (s) => jas(s as Exclude<Soort<Uiterlijk['kleding']['jas']>, 'geen'>),
  onder: (s) => onderstuk(s as Soort<Uiterlijk['kleding']['onder']>),
  schoen: (s) => schoen(s as Soort<Uiterlijk['kleding']['schoenen']>),
  gereedschap: (s) => gereedschap(s as Exclude<Gereedschap, 'geen'>),
  hoed: (s) => hoed(s as Exclude<Soort<Uiterlijk['accessoires']['hoed']>, 'geen'>),
};

const gemaakt = new Map<string, THREE.BufferGeometry>();

/** Vorm van een onderdeel, zoals `haar:kort`. Pas gemaakt als iemand het draagt, en daarna bewaard. */
export const onderdeel = (naam: string): THREE.BufferGeometry => rondAf(onderdeelInStapjes(naam));

/** Hetzelfde, met een adempauze na elk stukje rekenwerk. */
export function* onderdeelInStapjes(naam: string): Generator<void, THREE.BufferGeometry> {
  const [groep, soort = ''] = naam.split(':');
  const vorm = gemaakt.get(naam) ?? (yield* MAKERS[groep!]!(soort).inStapjes());
  // Heeft iemand anders hem intussen gemaakt, dan delen we die.
  if (!gemaakt.has(naam)) gemaakt.set(naam, vorm);
  return gemaakt.get(naam)!;
}

/** Legt een vorm klaar die op de achtergrond is uitgerekend, zie `kleding/achtergrond/kledingrekenaar.ts`. */
export function bewaarOnderdeel(naam: string, vorm: THREE.BufferGeometry): void {
  if (!gemaakt.has(naam)) gemaakt.set(naam, vorm);
}

export const isGemaakt = (naam: string): boolean => gemaakt.has(naam);

export const bloteBenen = ({ boven, onder }: Uiterlijk['kleding']) =>
  boven.soort === 'jurk' || ['rok', 'langerok', 'kort'].includes(onder.soort);

/** Twee knotjes passen niet onder een hoed: dan zit het haar in één knot in de nek. */
const onderHoed = (soort: Uiterlijk['haar']['soort'], hoedOp: boolean) => (hoedOp && soort === 'dubbeleknot' ? 'knot' : soort);

/** Jassen waar de mouwen van de trui uit komen. */
const ZONDER_MOUW: readonly Uiterlijk['kleding']['jas']['soort'][] = ['geen', 'hesje', 'schort', 'bodywarmer', 'dienstvest'];
const KORTE_MOUW: readonly Uiterlijk['kleding']['boven']['soort'][] = ['shirt', 'overhemdkort', 'jurk'];

/** Zie je de mouwen van wat onder de jas zit, en zijn de onderarmen dan bloot? */
export const eigenMouwen = ({ jas: { soort } }: Uiterlijk['kleding']) => ZONDER_MOUW.includes(soort);
export const bloteArmen = (kleding: Uiterlijk['kleding']) => eigenMouwen(kleding) && KORTE_MOUW.includes(kleding.boven.soort);

/** Een das in de hals van een open jas herken je ook van ver. */
const dasInZicht = ({ jas: { soort } }: Uiterlijk['kleding'], das: string) =>
  soort === 'uniform' || (das !== 'geen' && das !== 'naamkaartje' && ['blazer', 'dienstblazer', 'dienstvest'].includes(soort));

/** Een tas opzij komt in een rolstoel tussen de wielen; een rugzak ligt op schoot. */
const opHeup = (tas: Uiterlijk['accessoires']['tas']['soort']) => tas !== 'geen' && tas !== 'rugzak';

/** Wat iemand van dichtbij draagt. Een jurk heeft geen broek of rok nodig. */
export function kiesOnderdelen({ haar: h, kleding: k, accessoires: a }: Uiterlijk): string[] {
  return [
    'huid',
    `boven:${k.boven.soort}`,
    `schoen:${k.schoenen.soort}`,
    k.boven.soort !== 'jurk' && `onder:${k.onder.soort}`,
    bloteBenen(k) && 'benen',
    h.soort !== 'kaal' && `haar:${onderHoed(h.soort, a.hoed.soort !== 'geen')}`,
    h.baard !== 'geen' && h.baard !== 'stoppels' && `baard:${h.baard}`,
    k.jas.soort !== 'geen' && `jas:${k.jas.soort}`,
    a.hoed.soort !== 'geen' && h.soort !== 'hoofddoek' && `hoed:${a.hoed.soort}`,
    a.tas.soort !== 'geen' && !(a.rolstoel && opHeup(a.tas.soort)) && a.tas.soort,
    a.gereedschap !== 'geen' && `gereedschap:${a.gereedschap}`,
    a.rolstoel && 'rolstoel',
    a.sjaal && h.soort !== 'hoofddoek' && 'sjaal',
    a.das.soort !== 'geen' && (a.das.soort === 'naamkaartje' || (!a.sjaal && h.soort !== 'hoofddoek')) && `das:${a.das.soort}`,
  ].filter((naam): naam is string => typeof naam === 'string');
}

const bit = (deel: number, aan: boolean) => (aan ? 1 << deel : 0);
const IN_SPULLEN = [
  'brilRond', 'brilRecht', 'koptelefoon', 'stok', 'telefoon', 'beker', 'koffer', 'pas', 'scanner', 'boek',
] as const;
export const SPULLEN = IN_SPULLEN.reduce((som, naam) => som | (1 << DEEL[naam]), 0);

/** Bits van de onderdelen die in gedeelde vormen zitten; telefoon en beker komen erbij zodra iemand ze vasthoudt. */
export function maakMasker({ haar: { soort }, kleding, accessoires: a }: Uiterlijk): number {
  const los = ['bob', 'lang', 'golvend', 'dreads'].includes(soort);
  const bol = soort === 'afro' || soort === 'krullen';
  return (
    bit(DEEL.brilRond, a.bril === 'rond') |
    bit(DEEL.brilRecht, a.bril === 'recht') |
    bit(DEEL.koptelefoon, a.koptelefoon) |
    bit(DEEL.stok, a.stok && !a.koffer && !a.rolstoel) |
    bit(DEEL.koffer, a.koffer !== null && !a.rolstoel) |
    bit(DEEL.haarLang, los) |
    bit(DEEL.haarBol, bol) |
    bit(DEEL.haarKort, !los && !bol && soort !== 'kaal' && soort !== 'hoofddoek') |
    bit(DEEL.knot, ['knot', 'dubbeleknot', 'staart'].includes(soort)) |
    bit(DEEL.hoofddoek, soort === 'hoofddoek') |
    bit(DEEL.muts, a.hoed.soort !== 'geen' && soort !== 'hoofddoek') |
    bit(DEEL.mouw, eigenMouwen(kleding)) |
    bit(DEEL.pand, ['mantel', 'regenjas'].includes(kleding.jas.soort)) |
    bit(DEEL.rok, kleding.boven.soort === 'jurk' || kleding.onder.soort === 'rok' || kleding.onder.soort === 'langerok') |
    bit(DEEL.uniform, ['uniform', 'dienstblazer', 'politie'].includes(kleding.jas.soort)) |
    bit(DEEL.das, dasInZicht(kleding, a.das.soort)) |
    bit(DEEL.dienstpet, a.hoed.soort === 'dienstpet' && soort !== 'hoofddoek') |
    bit(DEEL.rugzak, a.tas.soort === 'rugzak') |
    bit(DEEL.tas, !a.rolstoel && ['schoudertas', 'draagtas'].includes(a.tas.soort))
  );
}

/** Jassen waar je de trui ook van een meter of tien onder ziet. */
const WIJD_OPEN: readonly Uiterlijk['kleding']['jas']['soort'][] = ['jack', 'blazer', 'dienstblazer', 'vest'];

/** De vormen waarmee je iemand van een afstand ziet: wat iedereen heeft, en losse stukken voor wat deze persoon draagt. */
export function kiesVanVer(uiterlijk: Uiterlijk): { midden: string[]; verweg: string[] } {
  const { haar: h, kleding: { jas: buiten }, accessoires: a } = uiterlijk;
  const stukken = kiesStukken(maakMasker(uiterlijk));
  if (a.sjaal && h.soort !== 'hoofddoek') stukken.push('sjaal');
  if (a.koptelefoon) stukken.push('koptelefoon');
  if (a.tas.soort === 'schoudertas') stukken.push('dwarsband');
  if (buiten.soort === 'schort') stukken.push('schort');
  if (buiten.soort === 'politie') stukken.push('borstband');
  if (WIJD_OPEN.includes(buiten.soort)) stukken.push('openjas');
  return {
    midden: ['midden', ...stukken.map((stuk) => `midden:${stuk}`)],
    verweg: ['verweg', ...stukken.filter((stuk) => VERRE_STUKKEN.includes(stuk)).map((stuk) => `verweg:${stuk}`)],
  };
}

/** Alle vormen die nodig zijn om deze mensen op elke afstand te tekenen, om van tevoren klaar te zetten. */
export const alleVormen = (uiterlijken: readonly Uiterlijk[]): string[] => [
  ...new Set([
    'spullen', 'stip', 'schim', 'midden:telefoon',
    ...uiterlijken.flatMap((u) => [...kiesOnderdelen(u), ...Object.values(kiesVanVer(u)).flat()]),
  ]),
];
