import type { Bouwplaats } from '../basis/bouwplaats';
import type { Pandmaat, Winkelpand } from './pand';

const KOZIJN = { kleur: '#1b1d1f', ruw: 0.4, metaal: 0.5 };
/** Breedte van het vaste glas, en hoe dik een stijl is. */
const [GLAS_M, STIJL_M, BALK_M] = [1.9, 0.07, 0.12];

/** Zwart kozijn waarvan de glazen deuren overdag open staan, voor het vaste glas geschoven. */
export function zetSchuifpui(plaats: Bouwplaats, { breed, hoog, y }: Winkelpand, { op, blok, vlak }: Pandmaat) {
  const half = breed / 2;
  const [a, b] = [-half + 0.12, -half + 0.12 + GLAS_M];
  plaats.lak(blok([breed, BALK_M, 0.12], [0, hoog - BALK_M, 0], KOZIJN));
  // Achter elkaar: het vaste glas en de opengeschoven deur, elk met een eigen raamwerk.
  for (const [diep, schuif] of [[0, 0], [-0.07, 0.06]] as const) {
    const [p, q] = [a + schuif, b + schuif];
    plaats.vlak('glas').wand([op(diep, p), op(diep, q)], y + 0.06, y + hoog - BALK_M, { onder: 1 });
    plaats.lak(
      blok([q - p, 0.07, 0.045], [diep, 0.01, (p + q) / 2], KOZIJN),
      ...[p, (p + q) / 2, q].map((opzij) => blok([STIJL_M, hoog - BALK_M, 0.045], [diep, 0, opzij], KOZIJN)),
    );
  }
  plaats.lak(blok([0.03, 0.9, 0.05], [-0.12, 0.7, b - 0.06], { kleur: '#c9ced1', ruw: 0.25, metaal: 0.8 }));
  plaats.hindernis(vlak(-0.12, 0.05, -half, b + 0.08), y, y + hoog);
}
