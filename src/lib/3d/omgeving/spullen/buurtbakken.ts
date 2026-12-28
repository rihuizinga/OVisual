import type { Meubel } from '../../station/basis/inrichting';
import { buis, doos, profiel, voegSamen, zacht, type Verf } from '../../station/basis/vormen';
import { GEEL, WIT, ZWART } from '../../station/onderdelen/verven';

const POSTORANJE: Verf = { kleur: '#f4681c', ruw: 0.42 };
const POOT: Verf = { kleur: '#aeb3b5', ruw: 0.5, metaal: 0.3 };
const ANTRACIET: Verf = { kleur: '#5a6267', ruw: 0.55 };
const DEKSEL: Verf = { kleur: '#a9b0b3', ruw: 0.5, metaal: 0.3 };
const PLAAT: Verf = { kleur: '#83888a', ruw: 0.6, metaal: 0.5 };
const STICKER: Verf = { kleur: '#cfd3e6', ruw: 0.6 };

/** Oranje kast op twee grijze poten, met twee gleuven onder een schuine klep. Zonder logo; nagemaakt naar straatfoto's. */
const brievenbus: Meubel = {
  dichtbij: voegSamen([
    ...[-0.36, 0.36].map((x) => zacht([0.1, 0.98, 0.14], [x, 0, -0.02], POOT, 0.02)),
    doos([0.82, 0.06, 0.2], [0, 0.92, -0.02], POOT),
    zacht([0.98, 0.34, 0.42], [0, 0.98, 0], POSTORANJE, 0.05),
    zacht([0.98, 0.16, 0.34], [0, 1.28, -0.04], POSTORANJE, 0.05),
    doos([0.84, 0.13, 0.03], [0, 1.27, 0.125], ZWART),
    ...[-0.21, 0.21].flatMap((x) => [doos([0.38, 0.045, 0.012], [x, 1.345, 0.14], WIT), doos([0.34, 0.02, 0.014], [x, 1.3, 0.14], WIT)]),
    doos([0.16, 0.05, 0.01], [-0.3, 1.06, 0.208], WIT),
  ]),
  ver: voegSamen([
    ...[-0.36, 0.36].map((x) => doos([0.1, 0.98, 0.14], [x, 0, -0.02], POOT)),
    doos([0.98, 0.46, 0.4], [0, 0.98, 0], POSTORANJE), doos([0.84, 0.1, 0.02], [0, 1.28, 0.2], ZWART),
  ]),
  voet: [1, 0.45], hoogte: 1.45, zicht: 130,
};

/** Zijaanzicht van de zuil: het deksel loopt af naar voren. */
const ZIJ = [[-0.42, 0.03], [0.42, 0.03], [0.42, 0.88], [-0.42, 1.08]] as const;
const DAK = [[-0.46, 1.08], [0.46, 0.86], [0.46, 0.92], [-0.46, 1.14]] as const;

/** Zuil van een ondergrondse container, op een stalen plaat in de stoep. De echte bak zit eronder. */
const container: Meubel = {
  dichtbij: voegSamen([
    doos([1.72, 0.025, 1.72], [0, 0, 0], PLAAT), doos([1.6, 0.004, 0.02], [0, 0.025, 0.62], ZWART),
    profiel(ZIJ, 0.9, [0, 0, 0], ANTRACIET), profiel(DAK, 0.98, [0, 0, 0], DEKSEL),
    zacht([0.62, 0.3, 0.05], [0, 0.52, 0.42], DEKSEL, 0.02), doos([0.3, 0.03, 0.03], [0, 0.5, 0.46], ZWART),
    buis(0.03, 0.02, [0.33, 0.45, 0.42], GEEL, 8), doos([0.3, 0.24, 0.006], [0, 0.18, 0.421], STICKER),
  ]),
  ver: voegSamen([
    doos([1.72, 0.025, 1.72], [0, 0, 0], PLAAT), profiel(ZIJ, 0.9, [0, 0, 0], ANTRACIET), profiel(DAK, 0.98, [0, 0, 0], DEKSEL),
  ]),
  voet: [1.72, 0.92], hoogte: 1.14, zicht: 130,
};

export const BUURTBAKKEN = { brievenbus, container };
