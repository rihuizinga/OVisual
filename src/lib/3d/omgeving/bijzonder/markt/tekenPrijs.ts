import { STOF } from './vorm/typen';

/** Zoveel meter in de tekening schuift een kaartje op per cent. Zo reist het bedrag mee zonder extra gegevens. */
export const CENT_M = 0.5;
/** Hoogte van een cijfer. */
const HOOG_M = 0.06;

/** Cijfers uit zeven streepjes, zoals op een weegschaal. De bits lopen met de klok mee vanaf boven; de laatste is het midden. */
export const PRIJS_KOP = `
  float streepje(vec2 q, vec2 a, vec2 b) { return length(q - a - (b - a) * clamp(dot(q - a, b - a) / dot(b - a, b - a), 0.0, 1.0)); }
  float cijfer(vec2 q, int n) {
    int aan = int[10](63, 6, 91, 79, 102, 109, 125, 7, 127, 111)[n];
    float d = 9.0;
    vec2 h[8] = vec2[8](vec2(0, 1), vec2(0.5, 1), vec2(0.5, 0.5), vec2(0.5, 0), vec2(0), vec2(0, 0.5), vec2(0, 1), vec2(0));
    for (int i = 0; i < 6; i++) if ((aan >> i & 1) == 1) d = min(d, streepje(q, h[i], h[i + 1]));
    if ((aan >> 6 & 1) == 1) d = min(d, streepje(q, h[5], h[2]));
    return d;
  }
  vec3 prijs(vec3 kleur, vec2 p, float pix) {
    int cent = int(floor(p.x / ${CENT_M.toFixed(1)} + 0.5));
    vec2 q = vec2(p.x - float(cent) * ${CENT_M.toFixed(1)}, p.y) / ${HOOG_M} + vec2(1.22, 0.5);
    q.x -= 0.1 * (q.y - 0.5);
    float d = min(cijfer(q, cent / 100 % 10), min(cijfer(q - vec2(1.12, 0.0), cent / 10 % 10), cijfer(q - vec2(1.94, 0.0), cent % 10)));
    d = min(d, streepje(q, vec2(0.8, 0.02), vec2(0.74, -0.14)));
    float inkt = 1.0 - smoothstep(0.075, 0.075 + max(1.5 * pix / ${HOOG_M}, 0.02), d);
    // Donkere inkt op papier, lichte cijfers op een scherm.
    return mix(kleur, kleur.g > 0.3 ? vec3(0.02, 0.022, 0.03) : vec3(0.35, 0.85, 0.42), inkt);
  }`;

export const PRIJS = `
  if (stof == ${STOF.prijs}) kleur = prijs(kleur, vPlek, pix);`;
