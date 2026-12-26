import { FOTOKLEUR } from './fotokleur';

/** Tot deze hoogte halen we gebouwen boven het spoor weg: daar rijden de treinen onderdoor. */
const DOORRIJHOOGTE = 7;

/** Muurkleur en ramen per bouwstijl; `n` is een vast toevalsgetal per gebouw. */
export const GEVELFUNCTIES = `
  ${FOTOKLEUR}
  float inVak(vec2 cel, vec2 van, vec2 tot) {
    return step(van.x, cel.x) * step(cel.x, tot.x) * step(van.y, cel.y) * step(cel.y, tot.y);
  }
  vec3 muurkleur(float stijl, float n) {
    if (stijl < 0.5) {
      if (n < 0.45) return vec3(0.27, 0.105, 0.07);
      if (n < 0.7) return vec3(0.17, 0.10, 0.075);
      return n < 0.88 ? vec3(0.38, 0.19, 0.11) : vec3(0.62, 0.58, 0.49);
    }
    if (stijl < 1.5) return n < 0.6 ? vec3(0.30, 0.13, 0.085) : vec3(0.36, 0.20, 0.12);
    if (stijl < 2.5) return n < 0.5 ? vec3(0.45, 0.38, 0.27) : vec3(0.40, 0.385, 0.36);
    if (stijl < 3.5) return n < 0.5 ? vec3(0.38, 0.24, 0.16) : vec3(0.47, 0.39, 0.29);
    if (stijl < 4.5) return n < 0.4 ? vec3(0.21, 0.17, 0.15) : n < 0.75 ? vec3(0.42, 0.30, 0.22) : vec3(0.55, 0.53, 0.49);
    return n < 0.5 ? vec3(0.13, 0.17, 0.20) : vec3(0.22, 0.24, 0.25);
  }
  /** Van binnen zie je een lichte kap met stalen liggers, geen gevel. */
  vec3 halbinnenkant(bool plafond) {
    vec2 plek = plafond ? vWereld.xz : vec2(vWereld.x + vWereld.z, vWereld.y);
    vec2 ligger = fract(plek / vec2(9.0, 9.0));
    vec2 lat = fract(plek / vec2(1.5, 1.5));
    vec3 paneel = plafond ? vec3(0.52, 0.49, 0.44) : vec3(0.40, 0.38, 0.35);
    paneel *= 0.93 + 0.07 * step(0.04, lat.x) * step(0.04, lat.y);
    return mix(vec3(0.16, 0.165, 0.17), paneel, step(0.05, ligger.x) * step(0.05, ligger.y));
  }
  /** Breedte en hoogte van een raamvak in meters, en welk deel ervan raam is. */
  vec4 raamvak(float stijl) {
    if (stijl < 0.5) return vec4(1.9, 3.5, 0.5, 0.62);
    if (stijl < 1.5) return vec4(2.6, 3.1, 0.66, 0.5);
    if (stijl < 2.5) return vec4(3.2, 2.9, 0.86, 0.5);
    if (stijl < 3.5) return vec4(2.7, 2.8, 0.56, 0.48);
    if (stijl < 4.5) return vec4(2.4, 3.0, 0.6, 0.74);
    return vec4(1.5, 3.6, 0.93, 0.84);
  }`;

/** Kleurt daken uit de luchtfoto en tekent metselwerk, kozijnen en ramen op de muren. */
export const gevelpatroon = (overSpoor: boolean) => `
  ${overSpoor ? `if (vWereld.y < ${DOORRIJHOOGTE.toFixed(1)}) discard;` : ''}
  if (length(vViewPosition) < vrij) discard;
  vec3 gloed = vec3(0.0);
  float spiegelend = 0.0;
  float ver = smoothstep(480.0, 90.0, length(vViewPosition));
  if (${overSpoor} && !gl_FrontFacing) {
    diffuseColor.rgb = halbinnenkant(abs(vNormaal.y) > 0.35);
    spiegelend = 0.0;
  } else if (abs(vNormaal.y) > 0.35) {
    vec2 foto = vec2(vWereld.x, -vWereld.z) / fotomaat + 0.5;
    bool binnenFoto = foto.x > 0.0 && foto.x < 1.0 && foto.y > 0.0 && foto.y < 1.0;
    diffuseColor.rgb = binnenFoto ? fotokleur(texture2D(luchtfoto, foto).rgb) : vec3(0.2, 0.17, 0.17);
    vec2 ruiten = fract(vWereld.xz / 2.4);
    float roede = 1.0 - inVak(ruiten, vec2(0.05), vec2(0.95));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.16, 0.22, 0.26), vec3(0.5), roede), 0.65 * vStijl.y);
    spiegelend = 0.7 * vStijl.y * (1.0 - roede);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.94), sneeuw * 0.88);
  } else {
    float gebouw = floor(vGebouw + 0.5);
    float stijl = floor(vStijl.x + 0.5);
    float toeval = rand(vec2(gebouw, 3.7));
    vec4 vak = raamvak(stijl);
    float langs = dot(vWereld.xz, normalize(vec2(-vNormaal.z, vNormaal.x)));
    vec2 raster = vec2(langs / vak.x + toeval, vWereld.y / vak.y);
    vec2 cel = fract(raster);
    vec2 half_ = vak.zw * 0.5;
    vec2 midden = vec2(0.5, 0.52);
    float kozijn = inVak(cel, midden - half_, midden + half_);
    vec2 rand_ = vec2(0.07, 0.08) / vak.xy;
    float ruit = inVak(cel, midden - half_ + rand_, midden + half_ - rand_);
    if (stijl < 1.5) ruit *= 1.0 - inVak(cel, vec2(0.0, 0.66), vec2(1.0, 0.685));
    if (stijl < 0.5 || stijl > 1.5) ruit *= 1.0 - inVak(cel, vec2(0.485, 0.0), vec2(0.515, 1.0));

    vec3 muur = muurkleur(stijl, toeval) * (0.86 + 0.28 * rand(vec2(gebouw, 9.1)));
    // Stenen en voegen zie je alleen van dichtbij.
    vec2 steen = vec2(langs / 0.22 + 0.5 * mod(floor(vWereld.y / 0.065), 2.0), vWereld.y / 0.065);
    float nabij = smoothstep(60.0, 12.0, length(vViewPosition)) * (1.0 - step(4.5, stijl));
    muur *= mix(1.0, 0.82 + 0.3 * rand(floor(steen)), nabij);
    muur = mix(muur, muur * 1.35 + 0.03, nabij * 0.5 * (1.0 - inVak(fract(steen), vec2(0.0), vec2(0.95, 0.84))));
    // Vuil en vocht: donkerder vlak boven de grond en in grote vlekken.
    muur *= 0.86 + 0.14 * smoothstep(0.0, 3.5, vWereld.y);
    muur *= 0.94 + 0.12 * rand(floor(vec2(raster.x * 3.0, raster.y * 5.0)) + gebouw);

    vec3 kozijnkleur = stijl < 1.5 || (stijl > 2.5 && stijl < 3.5) ? vec3(0.74, 0.72, 0.66) : vec3(0.07, 0.075, 0.08);
    float diepte = smoothstep(midden.y + half_.y, midden.y + half_.y - 0.16, cel.y);
    vec3 glaskleur = mix(vec3(0.05, 0.07, 0.085), vec3(0.11, 0.14, 0.16), rand(floor(raster) + 5.0)) * (0.45 + 0.55 * diepte);
    float gordijn = step(0.62, rand(floor(raster) + 21.0)) * step(0.5, abs(cel.x - 0.5) * 2.0 / vak.z * 0.75) * (1.0 - step(4.5, stijl));
    glaskleur = mix(glaskleur, vec3(0.34, 0.32, 0.28), gordijn * 0.55);
    vec3 detail = mix(mix(muur, kozijnkleur, kozijn), glaskleur, ruit);
    vec3 gemiddeld = mix(muur, vec3(0.13, 0.14, 0.15), vak.z * vak.w * 0.75);
    diffuseColor.rgb = mix(gemiddeld, detail, max(ver, 0.3));
    spiegelend = ruit * max(ver, 0.3) * (1.0 - gordijn);
    float aan = step(1.0 - 0.38 * lampen, rand(floor(raster) + gebouw * 0.37));
    gloed = vec3(1.0, 0.6, 0.24) * ruit * aan * (0.7 + 0.6 * rand(floor(raster) + 9.0));
  }`;
