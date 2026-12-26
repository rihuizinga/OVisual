import { beforeEach, describe, expect, it } from 'vitest';
import { deelOver, leesTas, LEGE_TAS, maakTas } from '../tas';
import { maakEigenTas, TAS_SLEUTEL } from '../tasopslag';

describe('tas', () => {
  beforeEach(() => localStorage.clear());

  it('laat je in happen eten en houdt afval over', () => {
    const tas = maakTas();
    tas.stop('broodje-kaas');
    const { id } = tas.inhoud().dingen[0]!;
    expect(tas.neemHap(id)).toEqual({ op: false, afval: null });
    expect(deelOver(tas.inhoud().dingen[0]!)).toBe(0.75);
    tas.neemHap(id);
    tas.neemHap(id);
    expect(tas.neemHap(id)).toEqual({ op: true, afval: 'zakje' });
    expect(tas.inhoud()).toEqual({ dingen: [], afval: ['zakje'] });
    expect(tas.pakAfval()).toBe('zakje');
    expect(tas.pakAfval()).toBeNull();
  });

  it('eet geen krant op en geeft weg wat je wilt', () => {
    const tas = maakTas();
    tas.stop('krant', 'appel');
    const [krant, appel] = tas.inhoud().dingen;
    expect(tas.neemHap(krant!.id)).toBeNull();
    expect(tas.geefWeg(appel!.id)).toBe('appel');
    expect(tas.geefWeg(99)).toBeNull();
    expect(tas.inhoud().dingen).toHaveLength(1);
  });

  it('onthoudt de tas op dit toestel', () => {
    const tas = maakEigenTas();
    tas.stop('water', 'drop');
    tas.neemHap(tas.inhoud().dingen[0]!.id);
    expect(maakEigenTas().inhoud()).toEqual(tas.inhoud());
    const later = maakEigenTas();
    later.stop('appel');
    expect(new Set(later.inhoud().dingen.map(({ id }) => id)).size).toBe(3);
  });

  it.each(['{', 'null', '[]', '{"versie":2,"dingen":[]}', '{"versie":1,"dingen":"x","afval":4}'])('begint leeg bij %s', (tekst) => {
    localStorage.setItem(TAS_SLEUTEL, tekst);
    expect(maakEigenTas().inhoud()).toEqual(LEGE_TAS);
  });

  it('gooit alleen weg wat niet klopt', () => {
    const dingen = [
      { id: 1, product: 'cola', over: 99 }, { id: 1, product: 'cola', over: 1 }, { id: 2, product: 'bestaat niet', over: 1 },
      { id: -3, product: 'appel', over: 1 }, null, { id: 4, product: 'appel', over: 2 },
    ];
    expect(leesTas({ versie: 1, dingen, afval: ['beker', 'kernafval', 7] })).toEqual({
      dingen: [{ id: 1, product: 'cola', over: 4 }, { id: 4, product: 'appel', over: 2 }], afval: ['beker'],
    });
  });
});
