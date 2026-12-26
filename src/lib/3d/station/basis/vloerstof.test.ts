import { expect, test } from 'vitest';
import { VLOERFUNCTIES } from '../../materiaal/glsl/kies';

const kaal = VLOERFUNCTIES.replace(/\s+/g, ' ');

/** `vloerstof.ts` roept deze twee zelf aan. Verandert er iets, dan blijft de vloer zwart zonder dat een andere test het merkt. */
test('de gedeelde vloeren hebben nog de aanroep die wij gebruiken', () => {
  expect(kaal).toMatch(/Vloer kiesVloer\(int \w+, vec2 \w+, vec2 \w+\)/);
  expect(kaal).toMatch(/void slijt\(inout Vloer \w+, vec2 \w+, vec2 \w+, float \w+, bool \w+, bool \w+\)/);
  for (const veld of ['vec3 kleur', 'float ruw', 'vec2 helling']) {
    const [soort, naam] = veld.split(' ') as [string, string];
    expect(kaal).toMatch(new RegExp(`struct Vloer \\{[^}]*\\b${soort}\\b[^}]*\\b${naam}\\b`));
  }
});
