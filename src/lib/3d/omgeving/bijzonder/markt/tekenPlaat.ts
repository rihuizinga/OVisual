import { STOF } from './vorm/typen';

/** Een modern gebouw: stalen platen, een pui met hoge ruiten, houten delen, zonnepanelen en een klok van streepjes. */
export const PLAAT_KOP = `
  // Een verzonnen huizenrij in de weerspiegeling. Erboven spiegelt de echte lucht, eronder het plein. In staal is het vaag.
  float huizenrij(vec3 r, float vaag) {
    float langs = atan(r.z, r.x) * 16.0, huis = floor(langs), hoog = r.y / max(length(r.xz), 0.05);
    float top = 0.1 + 0.3 * pow(hash(vec2(huis, 5.0)), 2.0), scherp = max(fwidth(hoog), 0.004 + 0.25 * vaag);
    float muur = smoothstep(top + scherp, top - scherp, hoog) * step(0.0, hoog);
    float ramen = step(0.45, fract(langs * 5.0)) * step(0.4, fract(hoog * 45.0)) * smoothstep(0.02, 0.008, scherp);
    return mix(1.0, 0.3 + 0.25 * vaag + 0.12 * hash(vec2(huis, 9.0)) + 0.14 * ramen, muur) * mix(0.55, 1.0, smoothstep(-0.02, 0.0, hoog));
  }
  // Lange smalle platen, elk een beetje anders gedeukt: zo weerspiegelt geen plaat hetzelfde.
  vec3 stalenplaat(vec3 kleur, vec2 p, float pix, inout float metaal, inout vec3 deuk) {
    vec2 maat = vec2(0.9, 7.0), cel = floor(p / maat);
    float naad = max(lijn(p.x, maat.x, 0.02, pix), lijn(p.y, maat.y, 0.02, pix)), veraf = smoothstep(0.1, 0.5, pix);
    metaal = 0.9 * (1.0 - naad);
    vec3 scheef = vec3(hash(cel), hash(cel + 17.0), hash(cel + 41.0)) - 0.5;
    float golf = ruis(vec2(p.x * 1.3, p.y * 0.45) + cel * 7.0) - 0.5;
    deuk = scheef * mix(0.2, 0.1, veraf) + golf * vec3(0.09, 0.05, 0.09) * (1.0 - veraf);
    return kleur * (0.94 + 0.12 * mix(hash(cel + 5.0), 0.5, veraf)) * (1.0 - 0.35 * naad);
  }
  // Grote liggende ruiten met dunne donkere stijlen.
  vec3 pui(vec3 kleur, vec2 p, float pix, inout float spiegelt, inout vec3 deuk, out float raam) {
    vec2 ruit = vec2(3.57, 2.7), cel = floor(p / ruit);
    float net = max(lijn(p.x, ruit.x, 0.05, pix), lijn(p.y, ruit.y, 0.05, pix));
    float tint = mix(0.88 + 0.24 * hash(cel), 1.0, smoothstep(0.2, 0.8, pix));
    raam = 1.0 - net;
    spiegelt = 0.75 * raam;
    // Geen ruit staat precies recht: de weerspiegeling verspringt een beetje.
    deuk = (vec3(hash(cel + 3.0), hash(cel + 23.0), hash(cel + 47.0)) - 0.5) * 0.035;
    return mix(kleur * tint, vec3(0.035, 0.04, 0.045), net);
  }
  // Ruimte achter een staande ruit: vloer, achterwand en plafond op de plek waar de kijklijn ze raakt.
  vec3 achterglas(vec2 p, vec3 blik, vec3 buiten, vec3 plafond) {
    vec3 langs = normalize(vec3(buiten.z, 0.0, -buiten.x) + vec3(1e-5, 0.0, 0.0));
    float erin = max(-dot(blik, buiten), 0.05), wand = 16.0 / erin;
    float vloer = blik.y < -1e-3 ? p.y / -blik.y : 1e4, dak = blik.y > 1e-3 ? max(11.0 - p.y, 0.6) / blik.y : 1e4;
    float ver = min(wand, min(vloer, dak)), diep = ver * erin;
    float x = p.x + dot(blik, langs) * ver, y = p.y + blik.y * ver;
    vec3 kleur = vec3(0.20, 0.21, 0.21) * (0.75 + 0.5 * smoothstep(0.0, 8.0, y));
    // Een rand langs de achterwand en brede donkere openingen eronder geven maat. In de echte hal staan geen kolommen.
    kleur *= 1.0 - 0.45 * smoothstep(0.35, 0.2, abs(y - 4.6))
      - 0.3 * step(y, 3.2) * smoothstep(3.0, 2.8, abs(fract(x / 11.0) - 0.5) * 11.0);
    if (vloer <= ver) kleur = vec3(0.30, 0.28, 0.25);
    else if (dak <= ver) kleur = plafond * (1.0 - 0.35 * smoothstep(0.32, 0.22, abs(fract(diep / 2.2) - 0.5) * 2.2));
    return kleur * mix(1.0, 0.45, clamp(diep / 16.0, 0.0, 1.0));
  }
  vec3 houtendelen(vec3 kleur, vec2 p, float pix) {
    float deel = floor(p.x / 0.22);
    float tint = mix(0.88 + 0.24 * hash(vec2(deel, floor(p.y / 3.6 + hash(vec2(deel, 4.0))))), 1.0, smoothstep(0.06, 0.35, pix));
    return kleur * tint * (1.0 - 0.5 * lijn(p.x, 0.22, 0.018, pix)) * (1.0 - 0.25 * lijn(p.x, 2.2, 0.05, pix));
  }
  // Smalle banen glas of zonnepanelen met een naad ertussen.
  vec3 zonnedak(vec3 kleur, vec2 p, float pix, inout float spiegelt) {
    spiegelt = 0.3;
    return kleur * (1.0 - 0.3 * lijn(p.x, 1.7, 0.06, pix));
  }
  // Ring van streepjes met twee wijzers; ertussen kijk je langs de klok heen.
  float streepklok(vec2 p, float pix) {
    float ver = length(p), uur = atan(p.x, p.y) / 6.28318 * 12.0;
    float opzij = abs(fract(uur + 0.5) - 0.5) / 12.0 * 6.28318 * ver;
    float streep = dek(max(opzij - 0.045, abs(ver - 0.84) - 0.13), pix);
    return max(streep, max(wijzer(p, klok.x, 0.46, 0.045, pix), wijzer(p, klok.y, 0.7, 0.032, pix)));
  }`;
export const PLAAT = `
  if (stof == ${STOF.staal}) {
    // 's Avonds kleurt de donkere lucht het staal koel.
    kleur = stalenplaat(kleur, vPlek, pix, metaal, bobbel) * mix(vec3(1.0), vec3(0.5, 0.62, 0.8), lampen);
    metaal *= 1.0 - 0.5 * lampen;
    // Van onderen vangt het staal het licht dat van het plein terugkaatst.
    gloed = kleur * 0.3 * max(-vStand.y, 0.0) * (1.0 - 0.8 * lampen);
  } else if (stof == ${STOF.pui}) {
    float raam = 0.0;
    // Donker glas hoort bij de hal met het houten plafond, licht glas bij de kap over de sporen.
    vec3 plafond = vVerf.r < 0.35 ? vec3(0.19, 0.135, 0.105) : vec3(0.24, 0.26, 0.27);
    vec3 binnen = abs(vStand.y) < 0.3 ? achterglas(vPlek, normalize(vWereld - cameraPosition), vStand, plafond) : pow(vVerf.rgb, vec3(2.2));
    kleur = pui(mix(kleur, binnen, 0.3), vPlek, pix, spiegelt, bobbel, raam);
    gloed = binnen * vec3(1.0, 0.92, 0.82) * raam * mix(vec3(0.04), vec3(0.95, 1.1, 1.25), lampen);
  } else if (stof == ${STOF.zonnedak}) kleur = zonnedak(kleur, vPlek, pix, spiegelt);
  else if (stof == ${STOF.streepklok}) {
    if (streepklok(vPlek, pix) < 0.5) discard;
    gloed = kleur * (0.15 + 0.8 * lampen);
  } else if (stof == ${STOF.delen}) {
    kleur = houtendelen(kleur, vPlek, pix);
    // Het licht dat van het plein omhoog kaatst, en 's avonds de lampen onder de luifel.
    gloed = kleur * mix(vec3(0.2), vec3(0.075, 0.085, 0.1), lampen);
    kleur *= mix(vec3(1.0), vec3(0.4, 0.56, 0.64), lampen);
  }`;
