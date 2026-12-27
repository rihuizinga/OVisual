/**
 * De gevel van het stadskantoor van Delft: stroken blauwgroen glas en donkere panelen met bolle lenzen, om en om in
 * wisselende breedtes en per verdieping verschoven. Eronder grote donkere ruiten. Maten en kleuren volgen
 * `station/delft/buiten`, dat van dichtbij in de plaats komt; zo zie je de wissel niet.
 */
export const LENSGEVEL = `
  const float PUI_M = 9.3, PLAAT_M = 10.0, LAAG_M = 3.4;
  vec3 lensgevel(vec2 p, float pix, inout float glans, inout vec3 gloed) {
    if (p.y < PUI_M) {
      glans = 0.45;
      float stijl = max(lijn(p.x, 2.4, 0.09, pix), lijn(p.y, 3.1, 0.07, pix));
      return mix(vec3(0.019, 0.032, 0.038), vec3(0.002), stijl);
    }
    if (p.y < PLAAT_M) return vec3(0.42, 0.33, 0.27);
    float laag = floor((p.y - PLAAT_M) / LAAG_M), hoog = p.y - PLAAT_M - laag * LAAG_M;
    // Twee stroken per vak van 1,5 meter; waar ze elkaar raken verschilt per vak.
    float vak = floor(p.x / 1.5), x = p.x - vak * 1.5;
    float grens = 0.45 + 0.6 * hash(vec2(vak, laag + 11.0));
    bool rechts = x > grens;
    float n = hash(vec2(vak * 2.0 + float(rechts), laag + 3.0)), tint = hash(vec2(n * 91.0, 5.0));
    float paneel = step(n, 0.45);
    vec3 glas = mix(vec3(0.021, 0.096, 0.133), vec3(0.094, 0.239, 0.255), tint);
    glas = mix(vec3(0.008, 0.058, 0.078), glas, 0.35 + 0.65 * hoog / LAAG_M);
    vec2 q = fract(vec2(x, hoog) / 0.24) - 0.5;
    float ver = smoothstep(0.05, 0.16, pix);
    float lens = mix(smoothstep(0.45, 0.05, length(q - vec2(-0.08, 0.12))), 0.3, ver);
    vec3 dicht = mix(vec3(0.013, 0.025, 0.046), vec3(0.025, 0.036, 0.046), tint) + vec3(0.16, 0.20, 0.24) * lens * lens;
    vec3 kleur = mix(glas, dicht, paneel);
    glans = mix(0.42, 0.16, paneel);
    // Een paar kamers met licht aan.
    gloed = vec3(1.0, 0.55, 0.22) * 0.35 * lampen * (1.0 - paneel) * step(0.86, hash(vec2(floor(p.x / 6.0), laag + 23.0)));
    float naad = max(dek(abs(x - grens) - 0.025, pix), dek(min(x, 1.5 - x) - 0.0125, pix));
    kleur = mix(kleur, vec3(0.003), naad * (1.0 - ver * 0.5));
    kleur = mix(kleur, vec3(0.006, 0.010, 0.015), 0.75 * dek(hoog - 0.5, pix));
    // Smaller dan een beeldpunt: alle stroken samen.
    float samen = smoothstep(0.4, 1.4, pix);
    glans = mix(glans, 0.3, samen);
    return mix(kleur, vec3(0.034, 0.082, 0.098), samen);
  }`;
