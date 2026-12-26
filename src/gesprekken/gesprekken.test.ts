import { beforeAll, describe, expect, it } from 'vitest';
import { bezwaren, eindes, geenVariaties, kortste, langste, zinnenVan } from './keuring';
import { laadGesprekken, laadLosseZinnen, laadUitwisselingen } from '.';
import { past, type Gesprek, type LosseZin, type Uitwisseling, type Voorwaarden } from '@/lib/gesprek';
import { voorbeeld } from './voorbeeld';

const HOOGSTENS_GELIJK = 0.05;
const MINSTENS = 29;

let gesprekken: Gesprek[];
let uitwisselingen: readonly Uitwisseling[];
let zinnen: readonly LosseZin[];
beforeAll(async () => {
  [gesprekken, uitwisselingen, zinnen] = await Promise.all([laadGesprekken(), laadUitwisselingen(), laadLosseZinnen()]);
});

/** Een plek, tijd en weer waarbij aan alles is voldaan; bewijst dat een voorwaarde kan. */
const kan = (als?: Voorwaarden) => past(als, voorbeeld(als), als?.na ? [als.na] : []);

describe('gesprekken', () => {
  it('zijn er genoeg, met een eigen id en titel', () => {
    expect(gesprekken.length).toBeGreaterThanOrEqual(MINSTENS);
    expect(new Set(gesprekken.map(({ id }) => id)).size).toBe(gesprekken.length);
    expect(new Set(gesprekken.map(({ titel }) => titel)).size).toBe(gesprekken.length);
  });

  it('gaan samen over alle onderwerpen', () => {
    expect(new Set(gesprekken.map(({ over }) => over))).not.toContain(undefined);
  });

  it('hebben geen losse eindjes, onbekende gegevens of te lange zinnen', () => {
    expect(gesprekken.flatMap(bezwaren)).toEqual([]);
  });

  it('zijn diep genoeg en hebben minstens twee eindes', () => {
    const ondiep = gesprekken.filter((deel) =>
      Object.keys(deel.knopen).length < 8 || eindes(deel).length < 2 || kortste(deel) < 3 || langste(deel) < 4);
    expect(ondiep.map(({ id }) => id)).toEqual([]);
  });

  it('kunnen allemaal voorkomen', () => {
    expect(gesprekken.filter(({ als }) => !kan(als)).map(({ id }) => id)).toEqual([]);
    const ids = gesprekken.map(({ id }) => id);
    expect(gesprekken.flatMap(({ als }) => als?.na ?? []).filter((id) => !ids.includes(id))).toEqual([]);
  });

  it('zijn geen variaties op elkaar', () => {
    const paren = geenVariaties(gesprekken);
    expect(paren[0]!.gelijk, `${paren[0]!.a} en ${paren[0]!.b}`).toBeLessThan(HOOGSTENS_GELIJK);
  });

  it('zeggen geen zin twee keer', () => {
    const alles = gesprekken.flatMap(zinnenVan).filter((zin) => zin.length > 25);
    expect(alles.filter((zin, i) => alles.indexOf(zin) !== i)).toEqual([]);
  });
});

describe('korte teksten', () => {
  it('zijn er genoeg uitwisselingen van vier tot acht zinnen', () => {
    expect(uitwisselingen.length).toBeGreaterThanOrEqual(25);
    expect(new Set(uitwisselingen.map(({ id }) => id)).size).toBe(uitwisselingen.length);
    expect(uitwisselingen.filter(({ regels, als }) => regels.length < 4 || regels.length > 8 || !kan(als))).toEqual([]);
  });

  it('zijn er genoeg losse zinnen die kunnen voorkomen', () => {
    expect(zinnen.length).toBeGreaterThanOrEqual(40);
    expect(zinnen.filter(({ als }) => !kan(als))).toEqual([]);
  });

  it('passen in een tekstballon', () => {
    const alles = [...uitwisselingen.flatMap(({ regels }) => regels), ...zinnen.map(({ tekst }) => tekst)];
    expect(alles.filter((tekst) => tekst.length > 140)).toEqual([]);
  });
});
