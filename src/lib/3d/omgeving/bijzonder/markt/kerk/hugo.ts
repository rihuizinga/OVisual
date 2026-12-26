import * as THREE from 'three';
import { maakBeeld, type Beeld } from '@/lib/3d/personage/beelden';
import { BRONS, DOF_GOUD, GRANIET } from '../kleuren';
import { schrijf } from '../vorm/letters';
import type { Metselaar } from '../vorm/metselaar';
import { blok, opPlek, veelhoek, zuil } from '../vorm/vormen';

/**
 * Standbeeld van Hugo de Groot door Frans Stracké (1886), brons op graniet. Gemeten: de plek (BGT), de trede en de totale hoogte van
 * ruim vijf meter (AHN). Naar foto's van de eigenaar: de vorm van de sokkel, het opschrift en de kleuren. Geschat: hoe de hoogte
 * over sokkel en beeld verdeeld is.
 * De maten gelden vanaf de toren van de kerk, waar het beeld met zijn rug naartoe staat.
 */
export const HUGO = { x: -5, z: 32.6, half: 2 } as const;
const SOKKEL = 2.6;
/** Hoogte van het beeld, en van de mens waar het van gemaakt is. */
const [BEELD, MENS] = [2.5, 1.75];
/** Bovenkant van de brede plaat onderaan; daar kun je op zitten. */
export const ZITHOOGTE = 0.42;

/** Vierkant blok in het midden, `half` breed naar elke kant. */
const vierkant = (m: Metselaar, half: number, van: number, tot: number) => {
  blok(m, [-half, van, -half], [half, tot, half], GRANIET);
  // Wat uitsteekt, zie je ook van onderen.
  if (van > 1) m.vlak([[-half, van, -half], [half, van, -half], [half, van, half], [-half, van, half]], GRANIET);
};

/** Eén brede lage plaat, een getrapte voet, een blok dat iets smaller wordt en een uitstekende dekplaat. */
export function bouwSokkel(m: Metselaar, fijn: boolean) {
  m.in(opPlek(HUGO.x, 0, HUGO.z), () => {
    vierkant(m, HUGO.half, 0, ZITHOOGTE);
    zuil(m, veelhoek(4, 0.86), 0.8, SOKKEL - 0.24, GRANIET, { krimp: 0.88 });
    vierkant(m, 0.98, SOKKEL - 0.16, SOKKEL);
    if (!fijn) return;
    vierkant(m, 1.2, ZITHOOGTE, 0.58);
    vierkant(m, 1.06, 0.58, 0.72);
    vierkant(m, 0.95, 0.72, 0.84);
    vierkant(m, 0.86, SOKKEL - 0.26, SOKKEL - 0.16);
    for (const [woord, y] of [['HUGO', 1.62], ['GROTIUS', 1.3]] as const) schrijf(m, woord, { y, z: 0.84, hoog: 0.2, dik: 0.15 }, DOF_GOUD);
    blok(m, [-0.55, SOKKEL, -0.5], [0.55, SOKKEL + 0.08, 0.5], BRONS);
  });
}

let beeld: Beeld | null = null;

/** Het beeld zelf. Het maken kost rekentijd, dus het ontstaat maar één keer; van ver is een ronde vorm genoeg. */
export function bouwHugo(m: Metselaar, fijn: boolean) {
  if (!fijn) {
    m.in(opPlek(HUGO.x, SOKKEL, HUGO.z), () => m.rond([[0.5, 0], [0.4, 1.9], [0.12, 2.1], [0.15, 2.4], [0.01, BEELD]], 6, BRONS));
    return;
  }
  const vorm = (beeld ??= maakBeeld('hugo'));
  const schaal = BEELD / MENS;
  const plek = opPlek(HUGO.x, SOKKEL + 0.07, HUGO.z).multiply(new THREE.Matrix4().makeScale(schaal, schaal, schaal));
  m.in(plek, () => m.neem(vorm, BRONS));
}
