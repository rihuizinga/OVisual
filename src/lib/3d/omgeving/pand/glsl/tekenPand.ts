import { PLAT_VANAF } from '../typen';

/** Tot deze hoogte halen we gebouwen boven het spoor weg: daar rijden de treinen onderdoor. */
const DOORRIJHOOGTE = 7;

/** Van binnen zie je een lichte kap met stalen liggers, geen gevel. */
export const HALBINNEN = `
  vec3 halbinnenkant(bool plafond, float pix) {
    vec2 p = plafond ? vWereld.xz : vec2(vWereld.x + vWereld.z, vWereld.y);
    vec3 paneel = plafond ? vec3(0.52, 0.49, 0.44) : vec3(0.40, 0.38, 0.35);
    paneel *= 1.0 - 0.07 * max(lijn(p.x, 1.5, 0.06, pix), lijn(p.y, 1.5, 0.06, pix));
    return mix(paneel, vec3(0.16, 0.165, 0.17), max(lijn(p.x, 9.0, 0.45, pix), lijn(p.y, 9.0, 0.45, pix)));
  }`;

const TEKEN_DAK = `
    vec3 langs = normalize(vec3(vNormaal.z, 0.0, -vNormaal.x) + vec3(1e-5, 0.0, 0.0));
    vec3 kleur = vNormaal.y > ${PLAT_VANAF} ? platdak(materiaal, diffuseColor.rgb, p, pix, spiegelend)
      : schuindak(materiaal, diffuseColor.rgb, p, pix, bobbel, spiegelend, langs);
    float ligt = sneeuw * smoothstep(0.25, 0.75, vNormaal.y) * (0.86 + 0.14 * ruis(p * 0.8));
    diffuseColor.rgb = mix(kleur, vec3(0.80, 0.83, 0.89), ligt);
    spiegelend *= 1.0 - ligt;`;

const TEKEN_MUUR = `
    int r = int(mod(vDetail.x + 0.5, 16.0)), plint = int(mod(vDetail.y + 0.5, 8.0));
    float zaad = vDetail.z / 255.0, onder = vDetail.w * 0.25, breed = vVlak.z, goot = max(vVlak.w, 0.5);
    vec4 maat = raammaat(r), deling = raamdeling(r);
    float hoogte = goot - (onder > 1.2 ? onder : 0.0);
    float lagen = max(1.0, floor(hoogte / maat.y + 0.35));
    if (r == 10) { maat.w = hoogte * 0.5; deling.x = hoogte * 0.24; }
    float aantal = max(1.0, floor((breed - 0.2) / maat.x + 0.3));
    vec2 vak = vec2(breed / aantal, hoogte / lagen);
    vec2 plek = vec2(p.x, p.y - (onder > 1.2 ? onder : 0.0)) / vak;
    vec2 id = floor(plek);
    vec2 q = fract(plek) * vak;
    vec3 muur = muurmateriaal(materiaal, diffuseColor.rgb, p, vak, pix);
    if (materiaal == 7) { muur = lensglas(diffuseColor.rgb, p, pix); spiegelend = 0.35; }
    if (materiaal == 3) spiegelend = 0.4;
    vec3 kleur = muur;
    // Hier past geen heel raam op de muur; zie muur/dichteVakken.ts.
    bool dicht = r == 0 || vDetail.y > 7.5 || breed < 1.1 || hoogte < 0.9 || plek.y >= lagen;
    if (!dicht) {
      vec3 oog = normalize(vWereld - cameraPosition);
      vec3 rechts = normalize(vec3(vNormaal.z, 0.0, -vNormaal.x));
      // De bron legt muren soms binnenstebuiten; je kijkt altijd naar de voorkant.
      vec3 kijk = vec3(dot(oog, rechts), oog.y, max(abs(dot(oog, vNormaal)), 0.02));
      float ver = smoothstep(35.0, 75.0, length(vViewPosition));
      Opening o = kiesOpening(q, vak, id, aantal, maat, deling.x, plint, hash(vec2(vGebouw, 5.0)));
      vec3 kozijn = kozijnkleur(int(vDetail.x / 16.0));
      if (o.soort == WINKEL) kozijn = winkelkleur(hash(vec2(vGebouw, 17.0)));
      kleur = omlijst(kleur, muur, o, r, zaad, pix);
      if (o.soort == WINKEL) {
        float pui = dek(blok(q, vec2(vak.x * 0.5, vak.y * 0.5 - 0.1), vec2(vak.x, vak.y * 0.5 - 0.1)), pix);
        kleur = mix(kleur, kozijn * (0.8 + 0.4 * smoothstep(-0.3, 0.0, q.y - vak.y + 0.2)), pui);
      }
      float glansRaam = 0.0;
      vec3 gloedRaam = vec3(0.0);
      vec3 vulling = vulOpening(o, deling, kozijn, id, vak, kijk, pix, ver, glansRaam, gloedRaam);
      float opening = dek(o.afstand, pix);
      // Smaller dan een paar beeldpunten: reken met het deel van de gevel dat raam is.
      float vaag = smoothstep(0.3, 1.1, pix / min(o.maat.x, o.maat.y));
      opening = mix(opening, o.maat.x * o.maat.y / (vak.x * vak.y), vaag);
      vulling = mix(vulling, mix(kozijn, vec3(0.05, 0.06, 0.07), 0.72), vaag);
      kleur = mix(kleur, vulling, opening);
      spiegelend = mix(spiegelend, mix(glansRaam, 0.6, vaag), opening);
      gloed = gloedRaam * mix(dek(o.afstand, pix), opening, vaag);
      if (r == 11) kleur = balkons(kleur, q, vak, id, zaad, ver, pix);
    }
    kleur = randen(kleur, p, r, plint, zaad, pix);
    if (sneeuw > 0.0) kleur = mix(kleur, vec3(0.78, 0.81, 0.87), sneeuw * 0.5 * smoothstep(0.35, 0.0, p.y));
    diffuseColor.rgb = kleur;`;

/** Tekent één beeldpunt van een gebouw: eerst wat weg moet, dan dak of muur. */
export const tekenPand = (overSpoor: boolean) => `
  ${overSpoor ? `if (vWereld.y < ${DOORRIJHOOGTE.toFixed(1)}) discard;` : ''}
  if (length(vViewPosition) < vrij) discard;
  vec3 gloed = vec3(0.0), bobbel = vec3(0.0);
  float spiegelend = 0.0;
  vec2 p = vVlak.xy;
  vec2 groei = fwidth(p);
  float pix = max(max(groei.x, groei.y), 1e-4);
  int materiaal = int(vVerf.a * 255.0 + 0.5);
  diffuseColor.rgb = pow(vVerf.rgb, vec3(2.2));
  // Het licht en de filmkleuring maken alles feller; echte steen is doffer dan je denkt.
  diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 0.72);
  if (${overSpoor} && !gl_FrontFacing) {
    diffuseColor.rgb = halbinnenkant(abs(vNormaal.y) > 0.35, pix);
  } else if (materiaal >= 10) {
    ${TEKEN_DAK}
  } else {
    ${TEKEN_MUUR}
  }`;
