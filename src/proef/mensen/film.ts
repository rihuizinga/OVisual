import { maakToeval } from '@/lib/3d/mensen/bezetting';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import { schrede } from '@/lib/3d/personage/beweging/lopen/tempo';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { toonRij, type Rol } from '../hulp/rij';

/**
 * Eén pas in acht beelden van opzij, om naast foto's en metingen van echte mensen te leggen.
 * In de console: `film(wie, snelheid, deel)`.
 */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const rol = Array.from({ length: 4 }, (): Rol => {
    const u = willekeurigUiterlijk(toeval, { feest: null, leeftijd: 'volwassen' });
    Object.assign(u.accessoires, { koffer: null, stok: false, inHand: 'niets', tas: { ...u.accessoires.tas, soort: 'geen' } });
    Object.assign(u.kleding, { jas: { ...u.kleding.jas, soort: 'geen' }, onder: { soort: 'jeans', kleur: '#8c97a8' } });
    return [u, {}];
  });
  const figuren = toonRij(canvas, rol);
  const plekken = rol.map((): Personagehouding => ({ x: 0, y: 0, z: 0, hoek: 0, snelheid: 0, gebaar: 'lopen' }));
  const { kijk } = window as unknown as { kijk: (van: number[], naar: number[]) => void };
  Object.assign(window, {
    film(wie: number, snelheid: number, deel: number) {
      const sec = (schrede(snelheid) / snelheid) * deel;
      const stappen = Math.max(1, Math.round(sec * 120));
      rol.forEach((_, i) => figuren.zet(i, { ...plekken[i]!, x: i * 30 }, 0));
      const h = plekken[wie]!;
      Object.assign(h, { snelheid, x: wie * 30 });
      for (let i = 0; i < stappen; i++) {
        h.z -= (snelheid * sec) / stappen;
        figuren.zet(wie, h, sec / stappen);
      }
      kijk([h.x + 3.4, 0.95, h.z], [h.x, 0.9, h.z]);
    },
  });
}
