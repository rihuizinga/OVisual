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
  // Ruimte achter een staande ruit: vloer, achterwand en plafond op de plek waar de kijklijn ze raakt.
  vec3 achterglas(vec2 p, vec3 blik, vec3 buiten, vec3 plafond) {
    vec3 langs = normalize(vec3(buiten.z, 0.0, -buiten.x) + vec3(1e-5, 0.0, 0.0));
    float erin = max(-dot(blik, buiten), 0.05), wand = 16.0 / erin;
    float vloer = blik.y < -1e-3 ? p.y / -blik.y : 1e4, dak = blik.y > 1e-3 ? max(11.0 - p.y, 0.6) / blik.y : 1e4;
    float ver = min(wand, min(vloer, dak)), diep = ver * erin;
    float x = p.x + dot(blik, langs) * ver, y = p.y + blik.y * ver;
    vec3 kleur = vec3(0.20, 0.21, 0.21) * (0.75 + 0.5 * smoothstep(0.0, 8.0, y));
    // Een galerij langs de achterwand en een kolom om de negen meter geven maat.
    kleur *= 1.0 - 0.45 * smoothstep(0.35, 0.2, abs(y - 4.6)) - 0.35 * smoothstep(0.5, 0.35, abs(fract(x / 9.0) - 0.5) * 9.0);
    if (vloer <= ver) kleur = vec3(0.30, 0.28, 0.25);
    else if (dak <= ver) kleur = plafond * (1.0 - 0.35 * smoothstep(0.32, 0.22, abs(fract(diep / 2.2) - 0.5) * 2.2));
    return kleur * mix(1.0, 0.45, clamp(diep / 16.0, 0.0, 1.0));
  }
  vec3 houtendelen(vec3 kleur, vec2 p, float pix) {
    float deel = floor(p.x / 0.22);
    float tint = mix(0.84 + 0.32 * hash(vec2(deel, floor(p.y / 3.6 + hash(vec2(deel, 4.0))))), 1.0, smoothstep(0.06, 0.35, pix));
    return kleur * tint * (1.0 - 0.5 * lijn(p.x, 0.22, 0.015, pix)) * (1.0 - 0.45 * lijn(p.x, 2.2, 0.07, pix));
  }`;
export const PLAAT = `
  if (stof == ${STOF.staal}) {
    // 's Avonds kleurt de donkere lucht het staal koel.
    kleur = stalenplaat(kleur, vPlek, pix, metaal) * mix(vec3(1.0), vec3(0.5, 0.62, 0.8), lampen);
    metaal *= 1.0 - 0.5 * lampen;
  } else if (stof == ${STOF.pui}) {
    float raam = 0.0;
    // Donker glas hoort bij de hal met het houten plafond, licht glas bij de kap over de sporen.
    vec3 plafond = vVerf.r < 0.35 ? vec3(0.17, 0.115, 0.075) : vec3(0.24, 0.26, 0.27);
    vec3 binnen = abs(vStand.y) < 0.3 ? achterglas(vPlek, normalize(vWereld - cameraPosition), vStand, plafond) : pow(vVerf.rgb, vec3(2.2));
    kleur = pui(mix(kleur, binnen, 0.7), vPlek, pix, spiegelt, raam);
    gloed = binnen * vec3(1.0, 0.9, 0.78) * raam * (0.1 + 1.7 * lampen);
  } else if (stof == ${STOF.delen}) {
    kleur = houtendelen(kleur, vPlek, pix);
    // Het licht dat van het plein omhoog kaatst, en 's avonds de lampen onder de luifel.
    gloed = kleur * mix(vec3(0.05), vec3(0.075, 0.085, 0.1), lampen);
    kleur *= 1.0 - 0.45 * lampen;
  }`;
