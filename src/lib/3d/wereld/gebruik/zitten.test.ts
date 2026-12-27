import { expect, test, vi } from 'vitest';
import type { Plaats, Zitplek } from '../typen';
import { maakZitten, OPSTAAN, type Stoel } from './zitten';

const BENEDEN: Stoel = { id: 'beneden', x: 0.6, y: 0.5, z: 0, hoek: 0, gang: { x: 0, y: 0.5, z: 0 } };
const navigatie = { vloerBij: ({ y }: Plaats) => ({ hoogte: () => y }) } as never;

type Proefstand = { mensen?: Plaats[]; stoel?: Zitplek | null; gevraagd?: boolean; uitstappen?: () => (() => void) | null };

function opzet({ mensen = [], stoel = null, gevraagd = false, uitstappen = () => null }: Proefstand = {}) {
  const speler = {
    stand: () => ({ x: 0, y: 0.5, z: 0, hoek: 0 }), bezig: () => 'lopen' as const, stoel: () => stoel, gaZitten: vi.fn(), staOp: vi.fn(),
  };
  const bezet = mensen.map((houding) => ({ houding }));
  return maakZitten({ stoelen: () => [BENEDEN], mensen: () => bezet, speler, navigatie, uitstappen, gevraagd: () => gevraagd });
}

test('een stoel is bezet door wie erop zit, niet door wie een dek hoger zit', () => {
  expect(opzet().dingen()).toHaveLength(1);
  expect(opzet({ mensen: [{ x: 0.6, y: 0.5, z: 0.1 }] }).dingen()).toEqual([]);
  expect(opzet({ mensen: [{ x: 0.6, y: 2.7, z: 0.1 }] }).dingen()).toHaveLength(1);
});

test('zittend kun je opstaan en gebruiken wat bij je stoel hoort', () => {
  const doe = vi.fn();
  const stoel: Stoel = { ...BENEDEN, bijStoel: () => [{ id: 'klaptafel-aan', naam: 'Tafeltje uitklappen', doe }] };
  const [ding] = opzet({ stoel }).dingen();
  expect(ding!.id).toBe(OPSTAAN);
  expect(ding!.handelingen().map(({ naam }) => naam)).toEqual(['Sta op', 'Tafeltje uitklappen']);
  ding!.handelingen()[1]!.doe();
  expect(doe).toHaveBeenCalledOnce();
  expect(opzet({ stoel: BENEDEN }).dingen()[0]!.handelingen()).toHaveLength(1);
});

test('staat je trein stil met open deuren, dan kun je vanaf je stoel meteen uitstappen', () => {
  const eruit = vi.fn();
  const namen = (stoel: Stoel, uitstappen: () => (() => void) | null) =>
    opzet({ stoel, uitstappen }).dingen()[0]!.handelingen().map(({ naam }) => naam);
  expect(namen(BENEDEN, () => eruit)).toEqual(['Sta op', 'Uitstappen']);
  expect(namen(BENEDEN, () => null)).toEqual(['Sta op']);
  // Een bank op het perron is geen treinstoel.
  expect(namen({ ...BENEDEN, gang: undefined }, () => eruit)).toEqual(['Sta op']);
  opzet({ stoel: BENEDEN, uitstappen: () => eruit }).dingen()[0]!.handelingen()[1]!.doe();
  expect(eruit).toHaveBeenCalledOnce();
});

test('je gaat liever aan het raam zitten dan op de stoel ernaast', () => {
  const gaZitten = vi.fn();
  const stand = () => ({ x: 0, y: 0.5, z: 0, hoek: 0 });
  const speler = { stand, bezig: () => 'lopen' as const, stoel: () => null, gaZitten, staOp: vi.fn() };
  const raam: Stoel = { ...BENEDEN, id: 'raam', x: 1, fijn: true };
  maakZitten({ stoelen: () => [BENEDEN, raam], mensen: () => [], speler, navigatie }).zitHier();
  expect(gaZitten).toHaveBeenCalledWith(raam);
});

test('zolang de conducteur je iets vraagt, staat er geen andere knop in de weg', () => {
  expect(opzet({ stoel: BENEDEN, gevraagd: true }).dingen()).toEqual([]);
});

test('rijdt je bus, dan hangt "Sta op" elk beeld bij je stoel van nu', () => {
  let stoel: Stoel = BENEDEN;
  const speler = {
    stand: () => ({ x: 0, y: 0.5, z: 0, hoek: 0 }), bezig: () => 'zitten' as const, stoel: () => stoel, gaZitten: vi.fn(), staOp: vi.fn(),
  };
  const [ding] = maakZitten({ stoelen: () => [], mensen: () => [], speler, navigatie }).dingen();
  const eerst = ding!.plek();
  stoel = { ...BENEDEN, z: -9, gang: { ...BENEDEN.gang!, z: -9 } };
  expect(ding!.plek().z - eerst.z).toBeCloseTo(-9);
});

test('is er vlakbij een fijnere stoel vrij, dan loop je daar eerst heen en ga je daar zitten', () => {
  const gaZitten = vi.fn();
  let ik = { x: 0, y: 0.5, z: 0, hoek: 0 };
  const speler = { stand: () => ik, bezig: () => 'lopen' as const, stoel: () => null, gaZitten, staOp: vi.fn() };
  const raam: Stoel = { ...BENEDEN, id: 'raam', z: 6, gang: { x: 0, y: 0.5, z: 6 }, fijn: true };
  const beter = (stoel: Stoel) => (stoel.id === 'beneden' ? { ...raam.gang!, hoek: 0 } : null);
  const zitten = maakZitten({ stoelen: () => [BENEDEN, raam], mensen: () => [], speler, navigatie, beter });
  zitten.zetLoper((plek, _, na) => {
    ik = plek;
    na();
  });
  zitten.dingen()[0]!.handelingen()[0]!.doe();
  expect(gaZitten).toHaveBeenCalledExactlyOnceWith(raam);
});

test('rijdt je trein, dan gaat de knop om op te staan met je stoel mee', () => {
  let stoel: Stoel = BENEDEN;
  const speler = { stand: () => ({ ...BENEDEN }), bezig: () => 'zitten' as const, stoel: () => stoel, gaZitten: vi.fn(), staOp: vi.fn() };
  const [ding] = maakZitten({ stoelen: () => [], mensen: () => [], speler, navigatie }).dingen();
  const eerst = ding!.plek();
  stoel = { ...BENEDEN, x: BENEDEN.x + 20, gang: { ...BENEDEN.gang!, x: 20 } };
  expect(ding!.plek().x - eerst.x).toBeCloseTo(20);
});
