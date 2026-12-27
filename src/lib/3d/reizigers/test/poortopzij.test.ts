import { afterEach, expect, test, vi } from 'vitest';
import { beginRoute, maakPoorten, volgRoute } from '../../navigatie';
import { poortmaat, voorbij } from '../../navigatie/vloeren/poort';
import { maakDelft, zetKlok } from '../../winkel/station/test/delfthulp';

afterEach(() => void vi.useRealTimers());

const SEC = 1 / 30;
/** Zo ver opzij en voor de ingang duwt de drukte iemand; met `voor` onder nul staat die al in het gangetje ernaast. */
const STANDEN = [-1, -0.8, -0.5, 0.5, 0.8, 1].flatMap((opzij) => [-0.8, 0.35, 0.65].map((voor) => ({ opzij, voor })))
  // Daar staat het kastje zelf.
  .filter(({ opzij, voor }) => voor > 0 || Math.abs(opzij) > 0.5);

test('wie opzij is geduwd, blijft niet in het poortje ernaast staan maar loopt terug naar het open poortje', () => {
  zetKlok('2026-12-28T08:00:00+01:00');
  const delft = maakDelft(4, 1, false, true);
  const { navigatie, station } = delft;
  const vast: string[] = [];
  let geprobeerd = 0;
  for (const vloer of station.vloeren.filter(({ poort }) => poort)) {
    const { x, z, rx, rz, diep } = poortmaat(vloer);
    const y = vloer.hoogte(x, z);
    const plek = (verder: number, opzij = 0) => ({ x: x + rx * verder - rz * opzij, y, z: z + rz * verder + rx * opzij });
    for (const { opzij, voor } of STANDEN) {
      if (!navigatie.vloerBij(plek(-diep - voor, opzij))) continue;
      geprobeerd++;
      const poorten = maakPoorten([vloer], () => station.poorten!.gaDoor(vloer, loper));
      const loper = beginRoute(plek(-diep - 0.45), [plek(-diep - 0.45), plek(diep + 1)], 1.3, 0);
      const stap = () => {
        station.ververs(SEC, delft.speler.stand());
        volgRoute(navigatie, loper, SEC, undefined, undefined, poorten);
      };
      for (let i = 0; i < 60 && loper.poort?.fase !== 'door'; i++) stap();
      loper.plek = plek(-diep - voor, opzij);
      for (let i = 0; i < 300; i++) stap();
      if (voorbij(poortmaat(vloer), loper.plek) < 0) vast.push(`${vloer.id} opzij ${opzij} voor ${voor}`);
    }
  }
  expect(geprobeerd).toBeGreaterThan(50);
  expect(vast).toEqual([]);
  delft.opruimen();
});
