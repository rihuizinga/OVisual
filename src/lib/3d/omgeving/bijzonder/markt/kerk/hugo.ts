import * as THREE from 'three';
import { BRONS, DOF_GOUD, GRANIET } from '../kleuren';
import { schrijf } from '../vorm/letters';
import type { Metselaar } from '../vorm/metselaar';
import { standbeeld } from '../vorm/standbeeld';
import type { Stap } from '../vorm/stap';
import { blok, opPlek, veelhoek, zuil } from '../vorm/vormen';

/**
 * Standbeeld van Hugo de Groot door Frans Stracké (1886), brons op graniet. Gemeten: de plek (BGT), de trede en de totale hoogte van
 * ruim vijf meter (AHN). Naar foto's van de eigenaar: de vorm van de sokkel, het opschrift en de kleuren. Geschat: hoe de hoogte
 * over sokkel en beeld verdeeld is.
 * De maten gelden vanaf de toren van de kerk, waar het beeld met zijn rug naartoe staat.
 */
export const HUGO = { x: -5, z: 32.6, half: 2 } as const;
const SOKKEL = 2.6;
/** Zo staat het op de steen, in het Latijn. In de app heet hij Hugo de Groot. */
const OPSCHRIFT = 'HUGO GROTIUS';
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
    m.laag('klein', () => schrijf(m, OPSCHRIFT, { y: SOKKEL - 0.52, z: 0.795, hoog: 0.13, dik: 0.15 }, DOF_GOUD));
    blok(m, [-0.55, SOKKEL, -0.5], [0.55, SOKKEL + 0.08, 0.5], BRONS);
  });
}

const schaal = BEELD / MENS;
/** De punt van zijn linkerschoen steekt net over de rand van de plaat waar hij op staat. */
export const OP_SOKKEL = opPlek(HUGO.x, SOKKEL + 0.07, HUGO.z).multiply(new THREE.Matrix4().makeScale(schaal, schaal, schaal));
const fijneHugo = standbeeld('hugo', OP_SOKKEL, BRONS, BRONS, 'midden');

/** Het beeld zelf; van ver is een ronde vorm genoeg. Die is smal, zodat zijn schaduw niet over het fijne beeld valt. */
export const bouwHugo: Stap = (m, fijn) => {
  if (fijn) return fijneHugo(m, fijn);
  m.in(opPlek(HUGO.x, SOKKEL, HUGO.z), () => m.rond([[0.25, 0], [0.2, 1.9], [0.1, 2.1], [0.12, 2.4], [0.01, BEELD]], 6, BRONS));
};
