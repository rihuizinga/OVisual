import { beforeAll, describe, expect, it } from 'vitest';
import { bezwaren, eindes, geenVariaties, kortste, langste, zinnenVan } from './keuring';
import { laadDienstzinnen, laadGesprekken, laadLosseZinnen, laadUitwisselingen } from '.';
import {
  DIENSTACTIES, ONDERWERPEN, antwoord, begin, leegGeheugen, maakPersoon, onderbreek, onthoud, past, kiesDienstzin, kiesGesprek, stop,
  type Gesprek, type LosseZin, type Stand, type Uitwisseling, type Voorwaarden,
} from '@/lib/gesprek';
import { voorbeeld } from './voorbeeld';

const HOOGSTENS_GELIJK = 0.02;
const MINSTENS = 210;
/** Hoogstens dit deel van de keuzes mag er niets toe doen: elk antwoord dezelfde reactie. */
const HOOGSTENS_ZONDER_GEVOLG = 0.04;

let gesprekken: Gesprek[];
let uitwisselingen: readonly Uitwisseling[];
let zinnen: readonly LosseZin[];
beforeAll(async () => {
  [gesprekken, uitwisselingen, zinnen] = await Promise.all([laadGesprekken(), laadUitwisselingen(), laadLosseZinnen()]);
});

/** Een plek, tijd en weer waarbij aan alles is voldaan; bewijst dat een voorwaarde kan. */
const kan = (als?: Voorwaarden) => past(als, voorbeeld(als), als?.na ? [als.na] : []);

/** Elke knoop die je met echte antwoorden kunt bereiken, op de eindes na. */
function alleStanden(start: Stand): Stand[] {
  const gezien = new Map([[start.knoop, start]]);
  for (const stand of gezien.values()) {
    stand.keuzes.map((_, nummer) => antwoord(stand, nummer)).forEach((naar) => {
      if (!naar.klaar && !gezien.has(naar.knoop)) gezien.set(naar.knoop, naar);
    });
  }
  return [...gezien.values()];
}

describe('gesprekken', () => {
  it('zijn er genoeg, met een eigen id en titel', () => {
    expect(gesprekken.length).toBeGreaterThanOrEqual(MINSTENS);
    expect(new Set(gesprekken.map(({ id }) => id)).size).toBe(gesprekken.length);
    expect(new Set(gesprekken.map(({ titel }) => titel)).size).toBe(gesprekken.length);
  });

  it('gaan samen over alle onderwerpen', () => {
    expect(new Set(gesprekken.map(({ over }) => over))).toEqual(new Set(ONDERWERPEN));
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
    const eindigt = new Set(gesprekken.flatMap(({ id, knopen }) =>
      [id, ...Object.keys(knopen).filter((naam) => knopen[naam]!.keuzes.length === 0).map((naam) => `${id}/${naam}`)]));
    expect(gesprekken.flatMap(({ als }) => als?.na ?? []).filter((na) => !eindigt.has(na))).toEqual([]);
  });

  it('zijn geen variaties op elkaar', () => {
    const paren = geenVariaties(gesprekken);
    expect(paren[0]!.gelijk, `${paren[0]!.a} en ${paren[0]!.b}`).toBeLessThan(HOOGSTENS_GELIJK);
  });

  it('reageren op wat je zegt', () => {
    const keuzes = gesprekken.flatMap(({ knopen }) => Object.values(knopen)).map((knoop) => knoop.keuzes)
      .filter(({ length }) => length > 0);
    const zonder = keuzes.filter((lijst) => new Set(lijst.map(({ naar, reactie }) => `${naar}|${reactie}`)).size === 1);
    expect(zonder.length / keuzes.length).toBeLessThan(HOOGSTENS_ZONDER_GEVOLG);
  });

  it('kun je overal afbreken en daarna hervatten', () => {
    for (const deel of gesprekken) {
      const nu = voorbeeld(deel.als);
      const wie = maakPersoon(1, deel.leeftijd?.[0], { rol: deel.rol, kenmerk: deel.kenmerk });
      const persoon = { ...wie, afstand: deel.haast ? 'haast' as const : undefined };
      const vorige = { gesprek: deel.als?.na ?? '', knoop: 'begin', klaar: true, gezegd: [], afgerond: [deel.als?.na ?? ''], wanneer: 0 };
      const eerder = { ...leegGeheugen(), mensen: { [persoon.id]: vorige } };
      for (const stand of alleStanden(begin({ soort: 'gesprek', gesprek: deel, vanaf: 'begin', inleiding: [] }, nu, persoon))) {
        for (const klaar of [onderbreek(stand), stop(stand)]) {
          expect(klaar).toMatchObject({ knoop: stand.knoop, keuzes: [] });
          expect(klaar.bellen).toHaveLength(1);
        }
        const verder = kiesGesprek([deel], nu, persoon, onthoud(eerder, onderbreek(stand)));
        expect(verder, `${deel.id}/${stand.knoop}`).toMatchObject({ soort: 'gesprek', gesprek: { id: deel.id }, vanaf: stand.knoop });
      }
    }
  });

  it('zeggen geen zin twee keer', () => {
    const alles = gesprekken.flatMap(zinnenVan).filter((zin) => zin.length > 25);
    expect(alles.filter((zin, i) => alles.indexOf(zin) !== i)).toEqual([]);
  });
});

describe('korte teksten', () => {
  it('zijn er genoeg uitwisselingen van vier tot acht zinnen', () => {
    expect(uitwisselingen.length).toBeGreaterThanOrEqual(88);
    expect(new Set(uitwisselingen.map(({ id }) => id)).size).toBe(uitwisselingen.length);
    expect(uitwisselingen.filter(({ regels, als }) => regels.length < 4 || regels.length > 8 || !kan(als))).toEqual([]);
  });

  it('zijn er genoeg losse zinnen die kunnen voorkomen', () => {
    expect(zinnen.length).toBeGreaterThanOrEqual(145);
    expect(zinnen.filter(({ als }) => !kan(als))).toEqual([]);
  });

  it('passen in een tekstballon', () => {
    const alles = [...uitwisselingen.flatMap(({ regels }) => regels), ...zinnen.map(({ tekst }) => tekst)];
    expect(alles.filter((tekst) => tekst.length > 140)).toEqual([]);
  });

  it('laten personeel op alles wat je doet op zes manieren reageren', async () => {
    const dienst = await laadDienstzinnen();
    expect(Object.keys(dienst).sort()).toEqual([...DIENSTACTIES].sort());
    const alles = Object.values(dienst).flat();
    expect(new Set(alles).size).toBe(alles.length);
    expect(alles.filter((zin) => zin.length > 140)).toEqual([]);
    for (const actie of DIENSTACTIES) {
      const lijst = dienst[actie];
      expect(lijst.length, actie).toBeGreaterThanOrEqual(6);
      lijst.forEach((zin) => [0, 0.5, 0.999].forEach((kans) => {
        const volgende = kiesDienstzin(dienst, actie, zin, () => kans);
        expect(lijst).toContain(volgende);
        expect(volgende).not.toBe(zin);
      }));
    }
  });
});
