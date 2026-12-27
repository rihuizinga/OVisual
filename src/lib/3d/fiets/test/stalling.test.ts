import { huurduur } from '../bezit/huurkaart';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { STIL } from '../../wereld/bediening';
import type { Plaats } from '../../wereld/typen';
import { maakFietsen } from '../bezit/fietsen';
import { bewaarFiets, leesFiets, type Opslag } from '../bezit/opslag';
import { bouwStalling } from '../stalling/bouwStalling';
import { plaatsStalling } from '../stalling/plaatsStalling';
import { maakToeval } from '../toeval';
import type { Rijdbaar } from '../typen';

const PLEK = { x: 40, y: -5, z: -20, hoek: 0.7 };
const SEC = 1 / 30;

// jsdom kan niet tekenen; de borden blijven dan leeg.
beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterEach(() => localStorage.clear());

function maakWereld(hoog = 3.1) {
  const stalling = plaatsStalling(bouwStalling({ breed: 24, diep: 26, hoog, toeval: maakToeval(4), bezetting: 0.8, huur: true }), PLEK);
  const buiten: Rijdbaar = ({ y }) => ({ soort: 'fietspad', hoogte: Math.abs(y - PLEK.y) < 2 ? PLEK.y : 0 });
  const rijdbaar: Rijdbaar = (plek) => {
    const [dx, dz] = [plek.x - PLEK.x, plek.z - PLEK.z];
    const diepte = dx * Math.sin(PLEK.hoek) - dz * Math.cos(PLEK.hoek);
    return stalling.rijdbaar(plek) ?? (diepte < 0 ? buiten(plek) : null);
  };
  const loopbaar = (plek: Plaats) => (rijdbaar(plek) ? { ...plek, y: PLEK.y } : null);
  return { stalling, rijdbaar, loopbaar };
}

function maakBezoek(opslag?: Opslag | null) {
  const wereld = maakWereld();
  const fietsen = maakFietsen({ station: 'DT', opslag, ...wereld });
  const doe = (id: string) => {
    const keuze = fietsen.bedienbaar().flatMap((ding) => ding.handelingen()).find((handeling) => handeling.id.startsWith(id));
    if (!keuze) throw new Error(`${id} kan niet; wel: ${fietsen.bedienbaar().flatMap((d) => d.handelingen().map((h) => h.id)).join()}`);
    keuze.doe();
  };
  return { ...wereld, fietsen, doe };
}

function meet(groep: THREE.Object3D) {
  let [opdrachten, driehoeken] = [0, 0];
  groep.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh) || !deel.visible) return;
    const aantal = deel instanceof THREE.InstancedMesh ? deel.count : 1;
    if (aantal === 0) return;
    opdrachten++;
    const { index, attributes } = deel.geometry as THREE.BufferGeometry;
    driehoeken += ((index?.count ?? attributes.position!.count) / 3) * aantal;
  });
  return { opdrachten, driehoeken };
}

describe('stalling', () => {
  it('blijft vol en van dichtbij binnen de afgesproken grens', () => {
    const { groep, plekken, ververs } = bouwStalling({ breed: 24, diep: 26, hoog: 3.1, toeval: maakToeval(1), bezetting: 1, huur: true });
    ververs(0, { x: 5, y: 0, z: -10 });
    const { opdrachten, driehoeken } = meet(groep);
    expect(plekken.length).toBeGreaterThan(300);
    expect(opdrachten).toBeLessThanOrEqual(12);
    console.info('stalling', plekken.length, opdrachten, driehoeken);
    expect(driehoeken).toBeLessThan(120_000);
    ververs(0, { x: 5, y: 0, z: 50 });
    expect(meet(groep).driehoeken).toBeLessThan(driehoeken * 0.6);
  });

  it('zet elke fiets binnen de muren en laat het gangpad vrij', () => {
    const stalling = bouwStalling({ breed: 24, diep: 26, hoog: 3.1, toeval: maakToeval(1), bezetting: 1 });
    for (const { stand } of stalling.plekken) {
      expect(Math.abs(stand.x)).toBeLessThan(11.8);
      expect(stand.z).toBeGreaterThan(-25);
    }
    for (let z = 0; z > -25; z -= 0.5) expect(stalling.rijdbaar({ x: 0, y: 0, z })).not.toBeNull();
    expect(new Set(stalling.plekken.map(({ id }) => id)).size).toBe(stalling.plekken.length);
  });

  it('past zich aan: laag plafond geeft één laag, een klein hokje geen rekken', () => {
    const maak = (breed: number, diep: number, hoog: number) => bouwStalling({ breed, diep, hoog, toeval: maakToeval(1), bezetting: 0.5 });
    expect(maak(20, 20, 2.4).plekken.some(({ boven }) => boven)).toBe(false);
    expect(maak(6, 5, 3).plekken).toHaveLength(0);
  });
});

describe('mijn fiets', () => {
  it('van slot halen, pakken, naar buiten, fietsen en weer op de standaard', () => {
    const { fietsen, doe, stalling, rijdbaar } = maakBezoek();
    const eigen = fietsen.eigen()!;
    let ik: Plaats = eigen.zoek()!.doel;
    expect(eigen.zoek()!.uitleg).toMatch(/^Gang [A-Z], nummer \d+$/);
    expect(rijdbaar(ik)).not.toBeNull();
    doe('open');
    doe('pak');
    const buiten = stalling.naarWereld({ x: 0, y: 0, z: 14, hoek: Math.PI });
    for (let t = 0; t < 90 && Math.hypot(ik.x - buiten.x, ik.z - buiten.z) > 4; t += SEC) {
      const { x, z, hoek } = eigen.stand();
      const binnen = stalling.naarWereld({ x: 0, y: 0, z: 0, hoek: 0 });
      const opPad = Math.abs((x - binnen.x) * Math.cos(PLEK.hoek) + (z - binnen.z) * Math.sin(PLEK.hoek)) < 1;
      const doel = opPad ? buiten : stalling.naarWereld({ x: 0, y: 0, z: -12, hoek: 0 });
      const wens = Math.atan2(doel.x - x, z - doel.z) - hoek;
      const opzij = Math.max(-1, Math.min(1, Math.atan2(Math.sin(wens), Math.cos(wens)) * 2));
      ik = fietsen.ververs(SEC, { opzij, vooruit: 1, rennen: false }, ik) ?? ik;
    }
    expect(Math.hypot(ik.x - buiten.x, ik.z - buiten.z)).toBeLessThan(4.1);
    // Buiten stap je op door gewoon vooruit te gaan.
    for (let t = 0; t < 4; t += SEC) ik = fietsen.ververs(SEC, { ...STIL, vooruit: 1 }, ik)!;
    expect(eigen.modus()).toBe('rijden');
    expect(fietsen.bedienbaar().map(({ naam }) => naam)).toEqual(['Fietsbel']);
    for (let t = 0; t < 4; t += SEC) ik = fietsen.ververs(SEC, { ...STIL, vooruit: eigen.stand().snelheid > 0.2 ? -1 : 0 }, ik)!;
    const knoppen = fietsen.bedienbaar().flatMap((ding) => ding.handelingen());
    expect(knoppen.map(({ naam }) => naam)).toEqual(['Afstappen', 'Neerzetten', 'Bellen']);
    doe('af');
    for (let t = 0; t < 2; t += SEC) ik = fietsen.ververs(SEC, { ...STIL, vooruit: 1 }, ik)!;
    // Wie zelf afstapt, blijft lopen.
    expect(eigen.modus()).toBe('aan de hand');
    for (let t = 0; t < 1; t += SEC) ik = fietsen.ververs(SEC, STIL, ik)!;
    doe('op');
    ik = fietsen.ververs(SEC, STIL, ik)!;
    expect(eigen.modus()).toBe('rijden');
    doe('standaard');
    ik = fietsen.ververs(SEC, STIL, ik)!;
    // Je staat ernaast, niet erin.
    expect(Math.hypot(ik.x - eigen.stand().x, ik.z - eigen.stand().z)).toBeGreaterThan(0.4);
    expect(fietsen.actief()).toBeNull();
    expect(leesFiets()!.plaats).toMatchObject({ station: 'DT', stand: { hoek: expect.any(Number) as number } });
  });

  it('trekt een bovenrek naar beneden en zet de fiets erin', () => {
    const { fietsen, doe, stalling } = maakBezoek(null);
    const eigen = fietsen.eigen()!;
    doe('open');
    doe('pak');
    let ik = eigen.zoek() ? eigen.stand() : { x: 0, y: 0, z: 0 };
    fietsen.ververs(SEC, STIL, ik);
    for (const { id, boven } of stalling.stalling.plekken) if (boven) stalling.stalling.leen(id);
    doe('goot');
    for (let t = 0; t < 2; t += SEC) {
      stalling.ververs(SEC, ik);
      ik = eigen.stand();
      fietsen.ververs(SEC, STIL, ik);
    }
    const rekken = fietsen.bedienbaar().flatMap((d) => d.handelingen()).filter(({ id }) => id.endsWith('boven') && id.startsWith('rek'));
    expect(rekken).toHaveLength(1);
    rekken[0]!.doe();
    for (let t = 0; t < 2; t += SEC) stalling.ververs(SEC, ik);
    fietsen.ververs(SEC, STIL, ik);
    expect(eigen.groep.position.y - PLEK.y).toBeGreaterThan(1.3);
  });

  it('huurt een fiets, heeft hem meteen aan de hand en levert hem weer in', () => {
    const { fietsen, doe, stalling } = maakBezoek(null);
    const aantal = stalling.stalling.huurfietsen().length;
    doe('incheck');
    doe('huur');
    expect(fietsen.ververs(SEC, STIL, { x: 0, y: 0, z: 0 })).toMatchObject({ gebaar: 'staan', fiets: { aanDeHand: true } });
    expect(stalling.stalling.huurfietsen()).toHaveLength(aantal - 1);
    doe('inleveren');
    expect(stalling.stalling.huurfietsen()).toHaveLength(aantal);
    expect(fietsen.bedienbaar().some(({ id }) => id === 'huurfiets')).toBe(false);
  });
});

describe('onthouden', () => {
  const fiets = { type: 'sportfiets', kleur: '#a3342b', opSlot: true, plaats: { station: 'DT', rek: 'A 3' } } as const;

  it('weet na herladen nog waar je fiets staat', () => {
    bewaarFiets(fiets);
    expect(leesFiets()).toEqual(fiets);
    expect(maakBezoek().fietsen.eigen()!.geheugen()).toEqual(fiets);
  });

  it('begint opnieuw als het geheugen kapot, oud of onzin is', () => {
    const kapot = [
      '{', 'null', '[]', '{"versie":9}', JSON.stringify({ versie: 1, ...fiets, type: 'toString' }),
      JSON.stringify({ versie: 1, ...fiets, kleur: 'url(x)' }),
      JSON.stringify({ versie: 1, ...fiets, plaats: { station: 'DT', stand: { x: 'NaN', y: 0, z: 0, hoek: 0 } } }),
    ];
    for (const tekst of kapot) {
      localStorage.setItem('ovisual.fiets', tekst);
      expect(leesFiets()).toBeNull();
      expect(maakBezoek().fietsen.eigen()).not.toBeNull();
    }
    const dicht = { getItem: () => { throw new Error('dicht'); }, setItem: () => { throw new Error('vol'); }, removeItem: () => undefined };
    expect(leesFiets(dicht)).toBeNull();
    expect(() => bewaarFiets(fiets, dicht)).not.toThrow();
  });

  it('zegt bij het inleveren hoe lang je de fiets had, ook na herladen', () => {
    vi.useFakeTimers();
    const eerst = maakBezoek();
    eerst.doe('incheck');
    eerst.doe('huur');
    vi.advanceTimersByTime(12 * 60_000);
    const later = maakBezoek();
    later.doe('inleveren');
    const rek = later.fietsen.bedienbaar().find(({ id }) => id === 'huurfietsen')!;
    expect(rek.reden!()).toBe('Ingeleverd. Je had de fiets 12 minuten');
    vi.advanceTimersByTime(7000);
    expect(rek.handelingen().map(({ id }) => id)).toEqual(['incheck']);
    vi.useRealTimers();
  });

  it('noemt de duur in gewone woorden', () => {
    const duur = (minuten: number) => huurduur(minuten * 60_000);
    expect([0.5, -3, 1, 59, 60, 61, 135, 1440, 3000].map(duur)).toEqual([
      'korter dan een minuut', 'korter dan een minuut', '1 minuut', '59 minuten', '1 uur', '1 uur en 1 minuut', '2 uur en 15 minuten',
      '1 dag', '2 dagen en 2 uur',
    ]);
  });

  it('vraagt opnieuw om in te checken als je lang geen fiets neemt', () => {
    vi.useFakeTimers();
    const { doe } = maakBezoek(null);
    doe('incheck');
    vi.advanceTimersByTime(61_000);
    expect(() => doe('huur')).toThrow('incheck');
    vi.useRealTimers();
  });

  it('vergeet je huurfiets zodra je hem inlevert', () => {
    const bezoek = maakBezoek();
    bezoek.doe('incheck');
    bezoek.doe('huur');
    const later = maakBezoek();
    expect(later.fietsen.gehuurd()).not.toBeNull();
    later.doe('inleveren');
    expect(maakBezoek().fietsen.gehuurd()).toBeNull();
  });

  it('geeft slot en stuur elk hun eigen plek, en in het gangpad alleen vrije rekken', () => {
    const { fietsen, doe } = maakBezoek(null);
    const namen = () => fietsen.bedienbaar().filter((ding) => ding.handelingen().length > 0).map(({ naam }) => naam);
    const bijFiets = () => fietsen.bedienbaar().slice(0, 2).map((ding) => ding.plek());
    doe('open');
    const [stuur, slot] = bijFiets() as [Plaats, Plaats];
    expect(Math.hypot(stuur.x - slot.x, stuur.z - slot.z)).toBeGreaterThan(0.3);
    expect(stuur.y).toBeGreaterThan(slot.y);
    doe('pak');
    fietsen.ververs(SEC, STIL, fietsen.eigen()!.stand());
    expect(namen().every((naam) => naam.startsWith('Rek '))).toBe(true);
    expect(namen().length).toBeLessThanOrEqual(2);
  });

  it('weet na herladen nog waar je huurfiets staat', () => {
    const eerst = maakBezoek();
    const aantal = eerst.stalling.stalling.huurfietsen().length;
    eerst.doe('incheck');
    eerst.doe('huur');
    let ik: Plaats = eerst.fietsen.gehuurd()!.stand();
    const rem = () => (eerst.fietsen.gehuurd()!.stand().snelheid > 0.2 ? -1 : 0);
    for (let t = 0; t < 9; t += SEC) ik = eerst.fietsen.ververs(SEC, { ...STIL, vooruit: t < 7 ? 1 : rem() }, ik)!;
    eerst.doe('standaard');
    eerst.fietsen.ververs(SEC, STIL, ik);
    const { plaats } = eerst.fietsen.gehuurd()!.geheugen();
    eerst.fietsen.opruimen();
    const later = maakBezoek();
    expect(later.fietsen.gehuurd()!.geheugen().plaats).toEqual(plaats);
    expect(later.fietsen.actief()).toBeNull();
    expect(later.stalling.stalling.huurfietsen()).toHaveLength(aantal - 1);
    expect(later.fietsen.eigen()!.geheugen().type).not.toBe('huurfiets');
  });

  it('zegt eerlijk dat je fiets bij een ander station staat', () => {
    bewaarFiets({ ...fiets, plaats: { station: 'LEDN', rek: 'A 3' } });
    const { fietsen } = maakBezoek();
    expect(fietsen.eigen()!.zoek()).toBeNull();
    expect(fietsen.bedienbaar()[0]!.reden!()).toContain('LEDN');
  });
});
