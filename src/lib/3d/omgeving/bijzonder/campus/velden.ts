import type { Maaksel, Plek3, Sport, Verf } from './maaksel';
import { HONKBAL, VELDEN, type Veld } from './maten';

/** Een haar boven de grond, zodat gras en asfalt er niet doorheen flikkeren. */
const HOOG_M = 0.02;
const WIT: Verf = { kleur: '#eceeec' };
const NET: Verf = { kleur: '#23292a' };
const MAST: Verf = { kleur: '#8c9296' };
const LAMP: Verf = { kleur: '#f6f3e4', gloed: 1 };
/** Lichtmasten staan op de hoeken van een groot veld. */
const MAST_M = 15;
/** Zijkant van het honkbalveld waar zand ligt, vanaf de thuisplaat. */
const ZAND_M = 44;

type Plaats = (langs: number, opzij: number, y?: number) => Plek3;
const plaatsOp = ({ x, z, hoek }: Pick<Veld, 'x' | 'z' | 'hoek'>): Plaats => {
  const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
  return (langs, opzij, y = HOOG_M) => [x + langs * c - opzij * s, y, z + langs * s + opzij * c];
};

/** Doel met een net: breedte en hoogte in meters. Rugbypalen lopen hoog door boven de lat. */
function doel(maak: Maaksel, op: Plaats, langs: number, [breed, hoog, palen]: readonly [number, number, number]) {
  const [half, achter] = [breed / 2, langs + Math.sign(langs) * 1.2];
  for (const kant of [-half, half]) maak.staaf(op(langs, kant), op(langs, kant, palen), 0.12, WIT);
  maak.staaf(op(langs, -half, hoog), op(langs, half, hoog), 0.12, WIT);
  if (palen > hoog) return;
  for (const kant of [-half, half]) maak.staaf(op(achter, kant), op(langs, kant, hoog), 0.05, NET);
  for (let i = 0; i <= 10; i++) maak.staaf(op(achter, -half + (breed * i) / 10), op(langs, -half + (breed * i) / 10, hoog), 0.025, NET);
  for (let i = 1; i < 5; i++) {
    const [ver, y] = [achter + ((langs - achter) * i) / 5, (hoog * i) / 5];
    maak.staaf(op(ver, -half, y), op(ver, half, y), 0.025, NET);
  }
}

function net(maak: Maaksel, op: Plaats, langs: number, [half, onder, boven]: readonly [number, number, number]) {
  maak.vlak([op(langs, -half, onder), op(langs, half, onder), op(langs, half, boven), op(langs, -half, boven)], NET);
  maak.staaf(op(langs, -half, boven), op(langs, half, boven), 0.06, WIT);
  for (const kant of [-half, half]) maak.staaf(op(langs, kant), op(langs, kant, boven + 0.05), 0.08, MAST);
}

const DOEL = { hockey: [3.66, 2.14, 2.14], voetbal: [7.32, 2.44, 2.44], rugby: [5.6, 3, 11] } as const;
/** Van de rand van het kunstgras tot de lijn: rondom blijft een strook over. */
export const UITLOOP = { hockey: 3.5, voetbal: 3, rugby: 6 } as const;

function masten(maak: Maaksel, op: Plaats, { lang, breed }: Veld) {
  for (const a of [-0.3, 0.3]) {
    for (const kant of [-1, 1]) {
      const opzij = kant * (breed / 2 + 1);
      maak.staaf(op(a * lang, opzij, 0), op(a * lang, opzij, MAST_M), 0.22, MAST);
      maak.staaf(op(a * lang - 1.1, opzij - kant * 0.2, MAST_M), op(a * lang + 1.1, opzij - kant * 0.2, MAST_M), 0.4, LAMP);
    }
  }
}

function zetSpullen(maak: Maaksel, op: Plaats, veld: Veld) {
  const { sport, lang } = veld;
  if (sport === 'tennis') return net(maak, op, 0, [6.4, HOOG_M, 1]);
  if (sport === 'strand') return [-1, 0, 1].forEach((i) => net(maak, op, i * 13, [4.6, 1.4, 2.4]));
  if (sport === 'korfbal') {
    for (const kant of [-1, 1]) {
      maak.staaf(op(kant * 13.3, 0), op(kant * 13.3, 0, 3.5), 0.09, MAST);
      const [x, , z] = op(kant * 13.3 - kant * 0.25, 0);
      maak.kegel([x, z], [3.2, 0.2], [3.5, 0.2], 10, { kleur: '#e6b422' });
    }
    return;
  }
  if (sport === 'honkbal') return;
  // Dwars over een groot hockeyveld wordt ook klein gespeeld; op een kwart veld staan geen grote masten.
  const achterlijn = lang / 2 - UITLOOP[sport];
  for (const kant of [-1, 1]) doel(maak, op, kant * achterlijn, DOEL[sport]);
  if (lang > 60) masten(maak, op, veld);
}

const GRAS: Verf = { kleur: '#4f7a35', soort: 'gras' };
const KLEUR = {
  hockey: '#3f7a48', voetbal: '#437a3a', rugby: '#567f38', tennis: '#b5533a', strand: '#cdb88a', korfbal: '#3d7d4e', honkbal: '#a9785a',
} as const;

/** Hier branden 's avonds de masten. */
const VERLICHT: ReadonlySet<Sport> = new Set(['hockey', 'voetbal', 'tennis', 'rugby']);

/** De vloeren van de velden: gekleurd, met de lijnen van hun sport. */
export function bouwVloeren(maak: Maaksel) {
  for (const veld of VELDEN) {
    const { sport, lang, breed } = veld;
    const [op, l, b] = [plaatsOp(veld), lang / 2, breed / 2];
    const verf: Verf = { kleur: KLEUR[sport], soort: sport, gloed: VERLICHT.has(sport) ? 0.22 : 0 };
    maak.vlak([op(-l, b), op(l, b), op(l, -b), op(-l, -b)], verf, [lang, breed]);
  }
  for (const { gras, thuis: [x, z], hoek } of HONKBAL) {
    maak.dek(gras, () => HOOG_M, GRAS);
    const op = plaatsOp({ x, z, hoek });
    maak.vlak(
      [op(0, 0, 0.03), op(ZAND_M, 0, 0.03), op(ZAND_M, -ZAND_M, 0.03), op(0, -ZAND_M, 0.03)],
      { kleur: KLEUR.honkbal, soort: 'honkbal' }, [ZAND_M, ZAND_M],
    );
  }
}

/** Doelen, netten en lichtmasten. */
export function bouwVeldspullen(maak: Maaksel) {
  for (const veld of VELDEN) zetSpullen(maak, plaatsOp(veld), veld);
}
