import { describe, expect, it } from 'vitest';
import {
  kiesGesprek, leegGeheugen, maakPersoon, past, uitkomstVan, UITKOMSTEN, type Gebeurtenis, type Gesprek, type Omgeving, type Persoon,
  type Rol,
} from '@/lib/gesprek';
import { laadFietsdiefstalzinnen, laadGesprekken, laadZwartrijzinnen } from './index';
import { eindes, zinnenVan } from './keuring';
import { voorbeeld } from './voorbeeld';

const lijst = await laadGesprekken();
const over = (zaak: Gebeurtenis) => lijst.filter(({ als }) => als?.gebeurt === zaak);
const alles = (deel: Gesprek) => [
  ...zinnenVan(deel),
  ...Object.values(deel.knopen).flatMap(({ keuzes, weerzien }) => [...keuzes.map(({ tekst }) => tekst), weerzien ?? '']),
];
const mis = (delen: readonly Gesprek[], zoek: RegExp) =>
  delen.flatMap((deel) => alles(deel).filter((zin) => zoek.test(zin)).map((zin) => `${deel.id}: ${zin}`));
/** Nooit dreigen, geen geweld en geen echte bedragen. */
const NOOIT = /\d|€|\b(euro|gevangenis|cel|handboeien|arrest\w*|slaan|sla je|pistool|wapenstok|aangifte|rechter)\b/i;
const keurKort = (zinnen: Readonly<Record<string, readonly string[]>>) => {
  expect(Object.values(zinnen).every(({ length }) => length >= 6)).toBe(true);
  const plat = Object.values(zinnen).flat();
  expect(new Set(plat).size).toBe(plat.length);
  expect(plat.filter((zin) => zin.length > 70 || NOOIT.test(zin) || /[{}]/.test(zin))).toEqual([]);
};
const einden = (deel: Gesprek) => Object.keys(deel.knopen).filter((naam) => eindes(deel).includes(deel.knopen[naam]!));

describe('zwartrijden', () => {
  const delen = over('zwartrijden');
  const HAL: Omgeving = { ...voorbeeld({ plek: ['hal'], gebeurt: 'zwartrijden' }), ingecheckt: false };
  const kan = (rol: Rol, nu: Partial<Omgeving>) => delen.filter((deel) => deel.rol === rol && past(deel.als, { ...HAL, ...nu }));

  it('kan met de NS-medewerker op minstens zes manieren, en klopt met hoe je binnenkwam', () => {
    expect(delen.filter(({ rol }) => rol === 'service').length).toBeGreaterThanOrEqual(6);
    for (const hoe of ['gesprongen', 'meegeglipt'] as const) expect(kan('service', { hoe }).length, hoe).toBeGreaterThanOrEqual(5);
    expect(kan('service', { hoe: 'gesprongen' }).some(({ id }) => id.startsWith('glip'))).toBe(false);
    expect(kan('service', { hoe: 'meegeglipt' }).some(({ als }) => als?.hoe === 'gesprongen')).toBe(false);
    expect(kan('service', {}).length).toBeGreaterThanOrEqual(2);
    expect(kan('service', { gebeurt: [] })).toEqual([]);
  });

  it('komt in de trein nog eens terug, bij de conducteur', () => {
    expect(kan('conducteur', { plek: 'trein' }).length).toBeGreaterThanOrEqual(2);
    expect(kan('conducteur', { plek: 'perron' })).toEqual([]);
  });

  it('eindigt altijd met iets waar het spel mee verder kan', () => {
    const mogelijk: readonly string[] = UITKOMSTEN.zwartrijden;
    const anders = delen.flatMap((deel) => einden(deel).filter((naam) => !mogelijk.includes(naam)).map((naam) => `${deel.id}/${naam}`));
    expect(anders).toEqual([]);
    for (const deel of delen) {
      const nodig = deel.rol === 'service' ? mogelijk : ['kaartje', 'boete'];
      expect(einden(deel), deel.id).toEqual(expect.arrayContaining([...nodig]));
    }
    expect(uitkomstVan({ knoop: 'boete', klaar: 'einde' })).toBe('boete');
    expect(uitkomstVan({ knoop: 'boete', klaar: 'gestopt' })).toBeNull();
    expect(uitkomstVan({ knoop: 'eindwafel', klaar: 'einde' })).toBeNull();
  });

  it('gaat voor op ander werk en op de kaartcontrole', () => {
    const proeven = [['service', { ...HAL, hoe: 'gesprongen' }], ['conducteur', {
      ...HAL, plek: 'trein', rijdt: true, gebeurt: ['kaartcontrole', 'zwartrijden'],
    }]] as const;
    for (const [rol, nu] of proeven) {
      for (const toeval of [0, 0.5, 0.99]) {
        const aanbod = kiesGesprek(lijst, nu, maakPersoon(4, 'volwassen', { rol }), leegGeheugen(), () => toeval);
        expect(aanbod?.soort === 'gesprek' && aanbod.gesprek.als?.gebeurt).toBe('zwartrijden');
      }
    }
  });

  it('is nooit dreigend, en een boete is altijd in speelgeld', () => {
    expect(mis(delen, NOOIT)).toEqual([]);
    for (const deel of delen) expect(alles(deel).join(' '), deel.id).toContain('speelgeld');
  });

  it('heeft korte zinnen voor aankomen, wegrennen en de conducteur', async () => {
    keurKort(await laadZwartrijzinnen());
  });
});

describe('fietsdiefstal', () => {
  const politie = over('fietsdiefstal');
  const eigenaar = over('fietsTerug');
  const STRAAT: Omgeving = voorbeeld({ plek: ['buiten'] });

  it('kan met de politie op zes manieren, en met de eigenaar op elke leeftijd', () => {
    expect(politie.length).toBeGreaterThanOrEqual(6);
    expect(politie.every(({ rol }) => rol === 'politie')).toBe(true);
    expect(eigenaar.some(({ rol }) => rol)).toBe(false);
    for (const leeftijd of ['kind', 'jong', 'volwassen', 'oud'] as const) {
      expect(eigenaar.some((deel) => !deel.leeftijd || deel.leeftijd.includes(leeftijd)), leeftijd).toBe(true);
    }
  });

  it('eindigt altijd met teruggeven, lenen of doorfietsen, en al die drie kunnen', () => {
    const alledrie = [...UITKOMSTEN.fietsdiefstal].sort();
    for (const deel of [...politie, ...eigenaar]) expect(einden(deel).sort(), deel.id).toEqual(alledrie);
    expect(uitkomstVan({ knoop: 'teruggeven', klaar: 'einde' })).toBe('teruggeven');
    expect(uitkomstVan({ knoop: 'nee', klaar: null })).toBeNull();
  });

  it('is het eerste waar ze over beginnen, ook als de eigenaar haast heeft', () => {
    const krijgt = (gebeurt: Gebeurtenis, wie: Partial<Persoon>) => {
      const aanbod = kiesGesprek(lijst, { ...STRAAT, gebeurt: [gebeurt] }, { ...maakPersoon(4, 'oud'), ...wie }, leegGeheugen());
      return aanbod?.soort === 'gesprek' && aanbod.gesprek.als?.gebeurt;
    };
    expect(krijgt('fietsdiefstal', { rol: 'politie' })).toBe('fietsdiefstal');
    for (const afstand of [undefined, 'haast', 'rust', 'koptelefoon'] as const)
      expect(krijgt('fietsTerug', { afstand })).toBe('fietsTerug');
  });

  it('dreigt nooit, en een agent zegt altijd u', async () => {
    expect(mis([...politie, ...eigenaar], NOOIT)).toEqual([]);
    const vanAgent = politie.flatMap(zinnenVan).filter((zin) => /\b(jij|jou|jouw)\b/i.test(zin));
    expect(vanAgent).toEqual([]);
    keurKort(await laadFietsdiefstalzinnen());
  });
});
