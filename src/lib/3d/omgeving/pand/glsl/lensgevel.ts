/**
 * De gevel van het stadskantoor van Delft: ruiten van blauw tot zeegroen glas en matte donkergrijze panelen met kleine
 * noppen, om en om en per verdieping verschoven. Eronder een donkere strook en grote donkere ruiten. Maten en kleuren volgen
 * `station/delft/buiten`, dat van dichtbij in de plaats komt; zo zie je de wissel niet.
 */
export const LENSGEVEL = `
  const float PUI_M = 4.7, PLAAT_M = 5.6, LAAG_M = 3.4;
  // Doorschijnend glas, van middenblauw naar zeegroen.
  vec3 lensglas(float n) {
    if (n < 0.125) return vec3(0.114, 0.296, 0.434);
    if (n < 0.250) return vec3(0.078, 0.238, 0.366);
    if (n < 0.375) return vec3(0.175, 0.386, 0.456);
    if (n < 0.500) return vec3(0.105, 0.323, 0.332);
    if (n < 0.625) return vec3(0.212, 0.451, 0.434);
    if (n < 0.750) return vec3(0.061, 0.188, 0.328);
    if (n < 0.875) return vec3(0.275, 0.503, 0.565);
    return vec3(0.144, 0.376, 0.332);
  }
  vec3 lensgevel(vec2 p, float pix, inout float glans, inout vec3 gloed) {
    if (p.y < PUI_M) {
      glans = 0.45;
      float stijl = max(lijn(p.x, 2.4, 0.09, pix), lijn(p.y, 3.1, 0.07, pix));
      return mix(vec3(0.019, 0.032, 0.038), vec3(0.002), stijl);
    }
    if (p.y < PLAAT_M) return vec3(0.007, 0.010, 0.012);
    float laag = floor((p.y - PLAAT_M) / LAAG_M), hoog = p.y - PLAAT_M - laag * LAAG_M;
    // Om en om een ruit en een dicht paneel, elk ongeveer 1,2 meter breed; elke verdieping begint anders.
    float schuif = p.x + 1.2 * mod(laag, 2.0), vak = floor(schuif / 2.4), x = schuif - vak * 2.4;
    float grens = 1.0 + 0.4 * hash(vec2(vak, laag + 11.0));
    float paneel = step(grens, x), tint = hash(vec2(vak * 3.0 + paneel, laag + 5.0));
    // Bijna de helft van de ruiten heeft onderin een andere tint.
    float onder = step(tint * 7.0 - floor(tint * 7.0), 0.45) * step(hoog, 1.7 + tint);
    vec3 glas = lensglas(mix(tint, fract(tint * 13.0), onder)) * (0.62 + 0.38 * hoog / LAAG_M);
    vec2 q = fract(vec2(x, hoog) / 0.24) - 0.5;
    float ver = smoothstep(0.05, 0.16, pix);
    float lens = mix(smoothstep(0.45, 0.05, length(q - vec2(-0.08, 0.12))), 0.3, ver);
    vec3 dicht = mix(vec3(0.048, 0.055, 0.064), vec3(0.082, 0.092, 0.100), tint) + vec3(0.05) * lens * lens;
    vec3 kleur = mix(glas, dicht, paneel);
    glans = mix(0.42, 0.16, paneel);
    // Een paar kamers met licht aan.
    gloed = vec3(1.0, 0.55, 0.22) * 0.35 * lampen * (1.0 - paneel) * step(0.86, hash(vec2(floor(p.x / 6.0), laag + 23.0)));
    float naad = max(dek(abs(x - grens) - 0.025, pix), dek(min(x, 2.4 - x) - 0.0125, pix));
    kleur = mix(kleur, vec3(0.003), naad * (1.0 - ver * 0.5));
    kleur = mix(kleur, vec3(0.007, 0.010, 0.012), 0.75 * dek(hoog - 0.12, pix));
    // Smaller dan een beeldpunt: alle stroken samen.
    float samen = smoothstep(0.4, 1.4, pix);
    glans = mix(glans, 0.3, samen);
    return mix(kleur, vec3(0.091, 0.175, 0.203), samen);
  }`;
