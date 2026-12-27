import { BAAN_M } from './kramen/maten';
import { STOF } from './vorm/typen';

/**
 * Koopwaar op de markt, getekend in plaats van gebouwd: ronde stukken die dicht op elkaar en een beetje door elkaar liggen, met elk een
 * eigen tint. Het licht valt er bol op, en tussen de stukken zie je de donkere kratbodem. Van ver wordt het één rustige kleur.
 */
export const WAREN_KOP = `
  // Halve maat van een stuk, en hoe hoekig het is: fruit, kaas, brood, stroopwafels en opgevouwen kleding.
  vec3 waarmaat(int stof) {
    return stof == ${STOF.fruit} ? vec3(0.044, 0.06, 2.0) : stof == ${STOF.kaas} ? vec3(0.14, 0.135, 2.0)
      : stof == ${STOF.brood} ? vec3(0.14, 0.075, 2.6) : stof == ${STOF.wafel} ? vec3(0.068, 0.066, 2.0) : vec3(0.15, 0.065, 7.0);
  }
  // Een platte kaas van boven: de korst als rand, en bij de helft is er een punt uit gesneden.
  vec3 kaas(vec3 korst, vec2 q, float tint, float pix) {
    float ver = length(q), rand = max(pix, 0.02);
    vec3 stuk = korst * (0.86 + 0.14 * smoothstep(0.86 + rand, 0.86 - rand, ver));
    stuk *= 1.0 - 0.25 * smoothstep(rand, 0.0, abs(ver - 0.86));
    if (tint < 0.5) return stuk;
    float draai = 6.28 * fract(tint * 13.0);
    vec2 punt = mat2(cos(draai), sin(draai), -sin(draai), cos(draai)) * q;
    float hoek = abs(atan(punt.y, punt.x));
    // Binnenin is de kaas licht, met een randje korst; op de bodem van de snee is het donkerder.
    vec3 binnen = vec3(0.72, 0.5, 0.17) * (punt.y > 0.0 ? 1.0 : 0.72);
    return mix(binnen, stuk, smoothstep(-rand, rand, (hoek - 0.62) * ver));
  }
  // Een stroopwafel van boven: ruitjes, een donkerder rand en hier en daar wat stroop.
  vec3 wafel(vec3 deeg, vec2 q, float tint, float pix) {
    vec2 ruit = abs(fract(mat2(0.8, 0.6, -0.6, 0.8) * q * 3.2) - 0.5);
    float groef = smoothstep(0.32, 0.47, max(ruit.x, ruit.y)) * (1.0 - smoothstep(0.1, 0.35, pix));
    return deeg * (1.0 - 0.45 * groef) * (1.0 - 0.35 * smoothstep(0.8, 0.95, length(q))) * (0.85 + 0.3 * tint);
  }
  vec3 waren(int stof, vec3 kleur, vec2 p, float pix, out vec2 helling) {
    vec3 maat = waarmaat(stof);
    // Rijen verspringen om en om, en liggen iets dichter op elkaar dan de stukken groot zijn.
    vec2 stap = maat.xy * vec2(1.8, stof == ${STOF.fruit} ? 1.56 : 1.75);
    // Kazen en stroopwafels liggen plat naast elkaar.
    bool plat = stof == ${STOF.kaas} || stof == ${STOF.wafel};
    if (plat) stap = maat.xy * 2.06;
    float los = stof == ${STOF.fruit} ? 0.32 : plat ? 0.02 : 0.12;
    float rij = floor(p.y / stap.y), hoogst = 0.0, tint = 0.5;
    vec2 beste = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
      float r = rij + float(j), scheef = 0.5 * mod(r, 2.0), kol = floor(p.x / stap.x - scheef);
      for (int i = -1; i <= 1; i++) {
        vec2 cel = vec2(kol + float(i), r);
        vec2 toeval = vec2(hash(cel + 3.0), hash(cel + 71.0));
        vec2 q = p - (vec2(cel.x + scheef + 0.5, r + 0.5) + (toeval - 0.5) * los) * stap;
        q /= maat.xy * (plat ? 1.0 : 0.9 + 0.2 * toeval.y);
        float ver = pow(pow(abs(q.x), maat.z) + pow(abs(q.y), maat.z), 1.0 / maat.z);
        float hoog = sqrt(max(1.0 - ver * ver, 0.0)) * (0.8 + 0.35 * toeval.x);
        if (ver < 1.0 && hoog > hoogst) { hoogst = hoog; beste = q; tint = hash(cel + 19.0); }
      }
    }
    vec3 stuk = kleur * (0.72 + 0.5 * tint);
    if (stof == ${STOF.fruit}) {
      stuk *= mix(vec3(1.12, 0.84, 0.8), vec3(0.94, 1.14, 0.85), fract(tint * 7.0));
      stuk *= 1.0 - 0.6 * smoothstep(0.2, 0.08, length(beste - vec2(tint - 0.5, 0.25)));
    } else if (plat) {
      stuk = stof == ${STOF.kaas} ? kaas(kleur * (0.9 + 0.2 * tint), beste, tint, pix / maat.x) : wafel(kleur, beste, tint, pix / maat.x);
      hoogst = min(hoogst * 4.0, 1.0);
    }
    else if (stof == ${STOF.brood}) {
      float snee = abs(fract(beste.x * 2.2 + beste.y * 0.5) - 0.5);
      float meel = 0.7 * smoothstep(0.13, 0.03, snee) * smoothstep(0.75, 0.5, abs(beste.y));
      stuk = mix(stuk * (0.7 + 0.45 * hoogst), vec3(0.62, 0.45, 0.24), meel);
    } else stuk *= mix(vec3(1.0), 0.5 + vec3(hash(vec2(tint, 1.0)), hash(vec2(tint, 2.0)), hash(vec2(tint, 3.0))), 0.6);
    float ligt = step(0.001, hoogst);
    vec3 bodem = plat ? vec3(0.1, 0.062, 0.034) : vec3(0.022, 0.015, 0.009);
    vec3 dicht = mix(bodem, stuk * mix(0.22, 1.08, smoothstep(0.0, 0.85, hoogst + 0.18 * beste.y)), ligt);
    float veraf = smoothstep(0.25, 0.9, pix / maat.y);
    helling = beste * pow(length(beste), stof == ${STOF.stapel} ? 5.0 : plat ? 9.0 : 1.0) * ligt * (1.0 - veraf);
    return mix(dicht, kleur * 0.72, veraf);
  }`;

export const WAREN = `
  if (stof == ${STOF.zeil}) {
    // Vanuit het midden van de kraam om en om; van ver loopt de rand zacht over.
    float baan = vPlek.x / ${BAAN_M.toFixed(4)}, rand = max(groei.x / ${BAAN_M.toFixed(4)}, 1e-3);
    float wit = smoothstep(-rand, rand, 0.25 - abs(fract(baan * 0.5 + 0.25) - 0.5));
    kleur = mix(kleur, vec3(0.783, 0.752, 0.676), mix(wit, 0.5, smoothstep(0.4, 1.2, rand)));
  } else if ((stof >= ${STOF.fruit} && stof <= ${STOF.stapel}) || stof == ${STOF.wafel}) {
    vec2 helling;
    kleur = waren(stof, kleur, vPlek, pix, helling);
    vec3 naast = normalize(vec3(vStand.z, 0.0, -vStand.x) + vec3(1e-5, 0.0, 0.0));
    bobbel = 1.5 * (naast * helling.x + cross(vStand, naast) * helling.y);
  }`;
