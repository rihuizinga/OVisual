import { expect, test, vi } from 'vitest';
import type { Halte } from '../halte/halte';
import { maakVervoer, type Rijdend } from './vervoer';

const PLEK = { x: 0, y: 0, z: 0 };

function opzet() {
  const halte = { ververs: vi.fn(() => ({ plaats: PLEK, draai: 0 })), opruimen: vi.fn(), binnen: () => false };
  const rit = { bron: { snelheid: () => 0 }, opruimen: vi.fn(), binnen: () => true };
  return { halte, rit, vervoer: maakVervoer(halte as unknown as Halte), rijdend: rit as unknown as Rijdend };
}

test('ben je met de trein weg, dan komen er op het oude station geen treinen meer', () => {
  const { halte, vervoer, rijdend } = opzet();
  expect(vervoer.ververs(0.1, 0, PLEK, PLEK)).not.toBeNull();
  vervoer.stapOver(rijdend);
  expect(vervoer.ververs(0.1, 0, PLEK, PLEK)).toBeNull();
  expect(halte.ververs).toHaveBeenCalledOnce();
  expect(vervoer.binnen()).toBe(true);
});

test('sluit je de wereld halverwege een rit, dan gaat ook de rijdende trein weg en het oude station niet twee keer', () => {
  const { halte, rit, vervoer, rijdend } = opzet();
  vervoer.stapOver(rijdend);
  vervoer.ontruim();
  vervoer.ontruim();
  expect(halte.opruimen).toHaveBeenCalledOnce();
  expect(rit.opruimen).not.toHaveBeenCalled();
  vervoer.opruimen();
  expect(halte.opruimen).toHaveBeenCalledOnce();
  expect(rit.opruimen).toHaveBeenCalledOnce();
});
