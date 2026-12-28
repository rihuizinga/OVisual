import type { Kleur, Kozijn, Materiaal } from '../typen';

export type Keuze = readonly [gewicht: number, waarde: { kleur: Kleur; materiaal: Materiaal; kozijnen: readonly Kozijn[] }];

const wit: readonly Kozijn[] = ['wit', 'wit', 'creme'];
const oud: readonly Kozijn[] = ['wit', 'creme', 'groen'];
const grijs: readonly Kozijn[] = ['antraciet', 'grijs', 'wit'];

const steen = (gewicht: number, kleur: Kleur, kozijnen = wit): Keuze => [gewicht, { kleur, materiaal: 'baksteen', kozijnen }];
const pleister = (gewicht: number, kleur: Kleur, kozijnen = wit): Keuze => [gewicht, { kleur, materiaal: 'stuc', kozijnen }];
const vlak = (gewicht: number, materiaal: Materiaal, kleur: Kleur): Keuze => [gewicht, { kleur, materiaal, kozijnen: grijs }];

/**
 * Geschatte gevelkleuren per tijd: wat in Nederland gewoon was, met hoe vaak ongeveer. Geen enkele kleur hieruit is gemeten.
 */
export const GEVELKLEUREN = {
  binnenstad: [
    steen(20, [112, 76, 66], oud), steen(16, [146, 84, 66], oud), steen(12, [126, 68, 56], oud), steen(8, [182, 152, 110], oud),
    steen(5, [138, 116, 98], oud), pleister(16, [228, 224, 212]), pleister(9, [222, 208, 180]), pleister(5, [186, 188, 182]),
    pleister(4, [208, 178, 126]), pleister(3, [92, 98, 94]), pleister(2, [150, 172, 176]),
  ],
  statig: [
    steen(26, [152, 82, 64], oud), steen(20, [128, 68, 55], oud), steen(10, [172, 108, 76], oud), steen(10, [190, 160, 114], oud),
    steen(8, [110, 80, 70], oud), pleister(9, [230, 226, 214]), pleister(4, [214, 200, 172]),
  ],
  jarenDertig: [
    steen(24, [142, 80, 63]), steen(14, [158, 96, 70]), steen(20, [124, 76, 62]), steen(4, [186, 150, 104]), steen(14, [106, 68, 58]),
    pleister(4, [230, 226, 216]),
  ],
  naoorlogs: [
    steen(16, [190, 164, 122]), steen(16, [160, 112, 84]), steen(12, [148, 90, 70]), steen(10, [170, 156, 136]), steen(8, [134, 108, 90]),
  ],
  rijtjes: [
    steen(18, [168, 104, 78]), steen(16, [150, 88, 70]), steen(14, [186, 154, 118]), steen(12, [134, 104, 88]), steen(10, [172, 150, 130]),
    steen(6, [198, 184, 162]), steen(6, [104, 86, 78]),
  ],
  nieuwbouw: [
    steen(14, [122, 82, 68], grijs), steen(14, [96, 84, 78], grijs), steen(13, [188, 166, 138], grijs), steen(11, [160, 100, 76], grijs),
    steen(9, [206, 200, 190], grijs), steen(7, [142, 134, 126], grijs), steen(5, [74, 70, 69], grijs), pleister(8, [232, 230, 224], grijs),
    vlak(5, 'hout', [150, 112, 78]), vlak(2, 'metaal', [128, 136, 140]),
  ],
  flat: [
    steen(16, [176, 152, 118]), steen(14, [152, 104, 80]), steen(8, [126, 88, 72]), vlak(16, 'beton', [188, 184, 174]),
    vlak(10, 'beton', [206, 204, 198]), pleister(8, [226, 222, 212]),
  ],
  kantoor: [
    vlak(14, 'beton', [192, 188, 178]), vlak(10, 'natuursteen', [198, 186, 164]), vlak(9, 'metaal', [172, 178, 182]),
    steen(12, [142, 92, 74], grijs), steen(9, [184, 162, 132], grijs), steen(6, [92, 84, 80], grijs), vlak(8, 'metaal', [92, 98, 104]),
  ],
  glas: [
    vlak(10, 'glasgevel', [104, 120, 128]), vlak(8, 'glasgevel', [84, 94, 99]), vlak(6, 'glasgevel', [128, 142, 144]),
    vlak(4, 'glasgevel', [76, 84, 94]),
  ],
  loods: [
    vlak(12, 'metaal', [180, 184, 184]), vlak(8, 'metaal', [120, 128, 134]), vlak(4, 'metaal', [88, 110, 128]),
    vlak(3, 'metaal', [206, 204, 196]),
    steen(10, [156, 112, 86], grijs), steen(6, [178, 160, 134], grijs),
  ],
  schuur: [steen(10, [146, 100, 78]), steen(6, [172, 148, 120]), vlak(9, 'hout', [118, 92, 70]), vlak(4, 'hout', [70, 66, 62])],
} satisfies Record<string, readonly Keuze[]>;

export type Gevelsoort = keyof typeof GEVELKLEUREN;

/** Schone dakkleuren. De luchtfoto kiest welke, en trekt de kleur een stuk naar de werkelijkheid. */
export const DAKKLEUREN: Partial<Record<Materiaal, Kleur>> = {
  dakpan: [152, 92, 72], vlakkepan: [78, 76, 78], lei: [84, 90, 100], zink: [150, 158, 164], bitumen: [78, 78, 80],
  grind: [108, 107, 104], sedum: [118, 128, 78], lichtdak: [142, 146, 148], glasdak: [96, 118, 128], trapdak: [150, 156, 160],
};
