import { describe, expect, it } from 'vitest';
import type { Pixels } from '../plan/lees';
import { hoofdkleuren, maakKleurvlakken, type Rgb } from './kleurvlakken';
import { LEEG, maakRandcellen, maakVerteBeeld } from './randcellen';
import { trekStrak, vindRandlijnen, type Punt } from './randlijnen';
import { vindTekens } from './tekens';

const [BLAUW, GEEL, WIT, ROOD]: [Rgb, Rgb, Rgb, Rgb] = [[0, 70, 150], [255, 205, 30], [240, 240, 240], [190, 0, 0]];

/** Een tekening waarin `kleur` per punt zegt wat er staat. */
function teken(width: number, height: number, kleur: (x: number, y: number) => Rgb): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set([...kleur(i % width, Math.floor(i / width)), 255], i * 4);
  return { width, height, data };
}

/** Zet een plaatje van tekens neer; een punt is de ondergrond. */
const metPlaatje = (rijen: string[], x0: number, y0: number, onder: Rgb, kleuren: Record<string, Rgb>) =>
  teken(80, 40, (x, y) => kleuren[rijen[y - y0]?.[x - x0] ?? ''] ?? onder);

const geenWeg: [Set<number>, [number, number]] = [new Set(), [0, 80]];

/** De plek van een rand wordt in 255 stapjes bewaard; één stapje verschil in kleur is dus geen fout. */
const verwachtKleur = (kleur: Iterable<number>, bedoeld: readonly number[]) =>
  [...kleur].forEach((deel, k) => expect(Math.abs(deel - bedoeld[k]!)).toBeLessThanOrEqual(1));

it('houdt met minder vakjes dezelfde kleuren op dezelfde plek', () => {
  const vlakken = maakKleurvlakken(teken(80, 40, (_, y) => (y < 20 ? BLAUW : GEEL)), ...geenWeg);
  const [fijn, grof] = ([2, 1] as const).map((aantal) => {
    const cellen = maakRandcellen(vlakken, vindRandlijnen(vlakken), aantal);
    return { cellen, verte: maakVerteBeeld(cellen, aantal) };
  });
  expect(fijn!.cellen.vakjes.length).toBe(4 * grof!.cellen.vakjes.length);
  expect([grof!.verte.breed, grof!.verte.hoog]).toEqual([80, 40]);
  for (const y of [5, 19, 20, 35]) {
    const op = (data: Uint8Array) => data.subarray((y * 80 + 30) * 4, (y * 80 + 30) * 4 + 4);
    verwachtKleur(op(grof!.verte.data), op(fijn!.verte.data) as unknown as number[]);
  }
});

describe('kleurvlakken', () => {
  it('vindt de grote kleuren van de lak', () => {
    const kleuren = hoofdkleuren(teken(80, 40, (_, y) => (y < 25 ? BLAUW : GEEL)));
    expect(kleuren.slice(0, 2)).toEqual([BLAUW, GEEL]);
  });

  it('veegt losse vlekjes weg en vult een weggehaald teken met de kleur ernaast', () => {
    const tekening = teken(80, 40, (x, y) => (x > 40 && x < 43 && y === 10 ? [90, 90, 90] : y < 20 ? BLAUW : GEEL));
    const { nummers, kleuren } = maakKleurvlakken(tekening, new Set([15 * 80 + 60]), [0, 80]);
    expect(kleuren[nummers[10 * 80 + 41]!]).toEqual(BLAUW);
    expect(kleuren[nummers[15 * 80 + 60]!]).toEqual(BLAUW);
  });
});

describe('randlijnen', () => {
  it('laat een lange rechte rand precies liggen', () => {
    const lijnen = vindRandlijnen(maakKleurvlakken(teken(80, 40, (_, y) => (y < 20 ? BLAUW : GEEL)), ...geenWeg));
    expect(lijnen).toHaveLength(1);
    for (const [, y] of lijnen[0]!.punten) expect(y).toBeCloseTo(20, 5);
  });

  it('maakt van een trapje een vloeiende schuine lijn', () => {
    const trap = teken(80, 40, (x, y) => (y < 5 + x / 3 ? BLAUW : GEEL));
    const { punten } = vindRandlijnen(maakKleurvlakken(trap, ...geenWeg))[0]!;
    const midden = punten.filter(([x]) => x > 10 && x < 70);
    for (const [x, y] of midden) expect(Math.abs(y - 5 - x / 3)).toBeLessThan(0.7);
    // Zonder trapjes is de lijn nauwelijks langer dan de rechte weg.
    const lang = punten.slice(1).reduce((som, [x, y], i) => som + Math.hypot(x - punten[i]![0], y - punten[i]![1]), 0);
    expect(lang).toBeLessThan(80 * Math.hypot(1, 1 / 3) * 1.03);
  });

  it('trekt een lijn nooit verder dan de speling van zijn plek', () => {
    const trap: Punt[] = Array.from({ length: 40 }, (_, i) => [Math.ceil(i / 2), Math.floor(i / 2)]);
    trekStrak(trap, false).forEach(([x, y], i) => expect(Math.hypot(x - trap[i]![0], y - trap[i]![1])).toBeLessThan(0.63));
  });
});

describe('randcellen', () => {
  it('zet aan elke kant van de lijn de goede kleur', () => {
    const vlakken = maakKleurvlakken(teken(80, 40, (_, y) => (y < 20 ? BLAUW : GEEL)), ...geenWeg);
    const { data, breed } = maakVerteBeeld(maakRandcellen(vlakken, vindRandlijnen(vlakken)));
    const rijen = [[10, BLAUW], [19, BLAUW], [20, GEEL], [30, GEEL]] as const;
    for (const [y, bedoeld] of rijen) verwachtKleur(data.slice((y * breed + 40) * 4, (y * breed + 40) * 4 + 3), bedoeld);
  });

  it('bewaart kleuren op nummer: links en rechts van een staande lijn, en één kleur daarbuiten', () => {
    const vlakken = maakKleurvlakken(teken(80, 40, (x) => (x < 40 ? BLAUW : GEEL)), ...geenWeg);
    const { vakjes, kleuren, breed } = maakRandcellen(vlakken, vindRandlijnen(vlakken));
    const bij = (x: number) => [0, 1].map((k) => kleuren[vakjes[(20 * breed + x) * 4 + k]!]);
    expect(vakjes).toHaveLength(80 * 40 * 2 * 2 * 4);
    expect(bij(20)).toEqual([BLAUW, BLAUW]);
    expect(bij(140)).toEqual([GEEL, GEEL]);
    expect(new Set(bij(79))).toEqual(new Set([BLAUW, GEEL]));
  });

  it('houdt doorzichtig doorzichtig, zonder dat die kleur in de rand lekt', () => {
    const vlakken = maakKleurvlakken(teken(80, 40, (_, y) => (y < 20 ? [...LEEG] : BLAUW)));
    const { data, breed } = maakVerteBeeld(maakRandcellen(vlakken, vindRandlijnen(vlakken)));
    expect(data[(10 * breed + 40) * 4 + 3]).toBe(0);
    verwachtKleur(data.slice((20 * breed + 40) * 4, (20 * breed + 40) * 4 + 4), [...BLAUW, 255]);
  });
});

describe('tekens', () => {
  const soorten = (rijen: string[], onder: Rgb, bij: Rgb = WIT) =>
    vindTekens(metPlaatje(rijen, 30, 10, onder, { '#': bij, r: ROOD }), []).tekens.map(({ soort }) => soort);

  it('houdt een 1 en een 2 uit elkaar, ook als ze even breed zijn', () => {
    expect(soorten(['..##', '.###', '..##', '..##', '..##', '..##', '..##'], BLAUW)).toEqual(['een']);
    expect(soorten(['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'], BLAUW)).toEqual(['twee']);
  });

  it('ziet een rond wit plaatje niet voor een cijfer aan', () => {
    expect(soorten(['.###.', '##.##', '#...#', '##.##', '.###.'], BLAUW)).toEqual([]);
  });

  it('zoekt op een deur geen cijfers', () => {
    const een = metPlaatje(['..#', '.##', '..#', '..#', '..#', '..#'], 30, 10, BLAUW, { '#': WIT });
    expect(vindTekens(een, [], [{ x0: 25, x1: 40, y0: 5, y1: 20 }]).tekens).toEqual([]);
  });

  it('herkent het logo aan zijn twee punten en een rookverbod aan het rode streepje', () => {
    const logo = ['...########..##...', '..##......##..##..', '.##........##..##.', '##################', '.##..##........##.',
      '..##..##......##..', '...##..########...'];
    expect(soorten(logo, GEEL, BLAUW)).toEqual(['logo']);
    expect(soorten(['####r', '###r#', '##r##', '#r###'], BLAUW)).toContain('nietroken');
  });
});
