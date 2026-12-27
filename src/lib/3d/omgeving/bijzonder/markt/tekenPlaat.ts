import { STOF } from './vorm/typen';

/** Grote gladde vlakken van een modern gebouw: stalen platen, een pui met hoge ruiten en een plafond van houten delen. */
export const PLAAT_KOP = `
  // Elke plaat heeft een eigen tint, met een smalle donkere naad ertussen.
  vec3 stalenplaat(vec3 kleur, vec2 p, float pix, inout float metaal) {
    vec2 maat = vec2(1.6, 5.2), cel = floor(p / maat);
    float naad = max(lijn(p.x, maat.x, 0.025, pix), lijn(p.y, maat.y, 0.025, pix));
    metaal = 0.8 * (1.0 - naad);
    return kleur * (0.93 + 0.14 * mix(hash(cel), 0.5, smoothstep(0.15, 0.6, pix))) * (1.0 - 0.45 * naad);
  }
  // Hoge ruiten in een grijs raamwerk. Achter het glas is het onderin lichter dan bovenin.
  vec3 pui(vec3 kleur, vec2 p, float pix, inout float spiegelt, out float raam) {
    vec2 ruit = vec2(1.8, 3.2), cel = floor(p / ruit);
    float net = max(lijn(p.x, ruit.x, 0.06, pix), lijn(p.y, ruit.y, 0.08, pix));
    float tint = mix(0.88 + 0.24 * hash(cel), 1.0, smoothstep(0.2, 0.8, pix));
    raam = 1.0 - net;
    spiegelt = 0.45 * raam;
    return mix(kleur * tint, vec3(0.24, 0.25, 0.26), net);
  }
  vec3 houtendelen(vec3 kleur, vec2 p, float pix) {
    float deel = floor(p.x / 0.22);
    float tint = mix(0.84 + 0.32 * hash(vec2(deel, floor(p.y / 3.6 + hash(vec2(deel, 4.0))))), 1.0, smoothstep(0.06, 0.35, pix));
    return kleur * tint * (1.0 - 0.5 * lijn(p.x, 0.22, 0.015, pix)) * (1.0 - 0.45 * lijn(p.x, 2.2, 0.07, pix));
  }`;
export const PLAAT = `
  if (stof == ${STOF.staal}) kleur = stalenplaat(kleur, vPlek, pix, metaal);
  else if (stof == ${STOF.pui}) {
    float raam = 0.0;
    kleur = pui(kleur, vPlek, pix, spiegelt, raam);
    gloed = vec3(1.0, 0.74, 0.46) * lampen * raam * (0.3 + 0.3 * smoothstep(18.0, 0.0, vWereld.y));
  } else if (stof == ${STOF.delen}) {
    kleur = houtendelen(kleur, vPlek, pix);
    // Het licht dat van het plein omhoog kaatst, en 's avonds de lampen onder de luifel.
    gloed = kleur * (0.06 + 0.2 * lampen);
  }`;
