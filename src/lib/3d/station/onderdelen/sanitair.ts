import type { Meubel } from '../basis/inrichting';
import { buis, doos, draaivorm, voegSamen, zacht, type Verf } from '../basis/vormen';
import { DONKERSTAAL, STAAL, ZWART } from './verven';

const KERAMIEK: Verf = { kleur: '#eceeed', ruw: 0.16 };

/** Hangend toilet aan een voorzetwand, met een spoelknop. */
function toiletpot(): Meubel {
  const rond = (straal: number) => [
    [0.02, 0.1],
    [straal * 0.62, 0.12],
    [straal * 0.92, 0.26],
    [straal, 0.38],
    [straal * 0.82, 0.385],
    [straal * 0.6, 0.27],
    [0.02, 0.22],
  ] as const;
  return {
    dichtbij: voegSamen([
      zacht([0.9, 1.12, 0.16], [0, 0, -0.36], { kleur: '#cfd6d9', ruw: 0.35 }, 0.02),
      draaivorm(rond(0.19), [0, 0, 0.04], KERAMIEK, 20).scale(1, 1, 1.25),
      doos([0.24, 0.24, 0.2], [0, 0.13, -0.2], KERAMIEK),
      draaivorm([[0.12, 0.385], [0.115, 0.405], [0.195, 0.405], [0.2, 0.385]], [0, 0, 0.04], ZWART, 20).scale(1, 1, 1.25),
      doos([0.24, 0.14, 0.012], [0, 0.9, -0.278], STAAL),
      buis(0.05, 0.1, [0.36, 0.72, -0.2], KERAMIEK, 14),
    ]),
    voet: [0.9, 0.88],
    hoogte: 1.12,
    zitjes: [{ x: 0, y: 0.41, z: 0.02 }],
    zicht: 30,
  };
}

/** Kleine wastafel met kraan en zeep; de spiegel hangt erboven. */
function wastafel(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.52, 0.13, 0.36], [0, 0.72, 0], KERAMIEK, 0.04),
      doos([0.38, 0.004, 0.22], [0, 0.849, 0.03], { kleur: '#b9c0c2', ruw: 0.2 }),
      buis(0.025, 0.5, [0, 0.22, -0.1], STAAL, 10),
      buis(0.016, 0.16, [0, 0.85, -0.12], STAAL, 10),
      doos([0.026, 0.02, 0.14], [0, 0.995, -0.06], STAAL),
      zacht([0.1, 0.2, 0.09], [0.32, 1.05, -0.13], { kleur: '#dfe3e4', ruw: 0.4 }, 0.02),
      doos([0.5, 0.72, 0.012], [0, 1.2, -0.174], DONKERSTAAL),
      doos([0.47, 0.69, 0.004], [0, 1.215, -0.166], { kleur: '#cfdadf', ruw: 0.04, metaal: 0.95 }),
    ]),
    voet: [0.52, 0.36],
    hoogte: 1.9,
    zicht: 30,
  };
}

/** Handdroger met een smalle prullenbak eronder. */
function handdroger(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.28, 0.32, 0.17], [0, 1.08, 0], STAAL, 0.04),
      doos([0.14, 0.012, 0.08], [0, 1.07, 0.02], ZWART),
      zacht([0.3, 0.5, 0.16], [0, 0.12, 0], STAAL, 0.02),
      doos([0.22, 0.05, 0.01], [0, 0.52, 0.078], ZWART),
    ]),
    voet: [0.3, 0.18],
    hoogte: 1.42,
    zicht: 30,
  };
}

export const SANITAIR = { toiletpot: toiletpot(), wastafel: wastafel(), handdroger: handdroger() } satisfies Record<string, Meubel>;
