/**
 * Hulpjes voor vloeren op ware grootte. `pix` is hoeveel meter één beeldpunt beslaat, per richting: lijnen en korrels
 * lossen op zodra ze kleiner worden dan dat. Dat werkt als een mipmap met anisotropie, maar dan zonder afbeeldingen.
 */
export const VLOERHULP = `
  struct Vloer { vec3 kleur; vec2 helling; float ruw; float diep; float voeg; };
  float vhash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float vruis(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(vhash(i), vhash(i + vec2(1, 0)), f.x), mix(vhash(i + vec2(0, 1)), vhash(i + vec2(1, 1)), f.x), f.y);
  }
  mat2 vdraai(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  /** Hoe goed een detail van deze maat nog te zien is, van 1 (scherp) naar 0 (opgelost). */
  float zicht(float maat, vec2 pix) {
    float grof = min(max(pix.x, pix.y), 1.6 * sqrt(pix.x * pix.y));
    return 1.0 - smoothstep(0.35, 1.0, grof / maat);
  }
  /** Ruis van een bepaalde korrel in meters, die ver weg overgaat in zijn gemiddelde. */
  float korrel(vec2 p, float maat, vec2 pix) {
    float z = zicht(maat, pix);
    return z > 0.0 ? mix(0.5, vruis(p / maat), z) : 0.5;
  }
  /** Welk deel van het beeldpunt door een lijn wordt bedekt; d is de afstand tot het midden, dik de halve breedte. */
  vec2 lijn(vec2 d, float dik, vec2 pix) {
    vec2 w = pix * 1.2;
    return clamp((min(d + 0.5 * w, dik) - max(d - 0.5 * w, -dik)) / w, 0.0, 1.0);
  }
  /**
   * Voeg om een steen: q is de plek in de steen, maat de steen, dik de halve voeg. Geeft hoeveel voeg dit punt is;
   * helling krijgt de afgeronde kant van de steen.
   */
  float voegen(vec2 q, vec2 maat, float dik, vec2 pix, inout vec2 helling) {
    vec2 d = min(q, maat - q), scherp = 1.0 - smoothstep(vec2(0.25), vec2(0.7), pix / maat);
    vec2 v = mix(2.0 * dik / maat, lijn(d, dik, pix), scherp);
    vec2 bol = (1.0 - smoothstep(vec2(dik), vec2(dik + 0.008), d)) * sign(q - maat * 0.5) * scherp;
    helling += bol * 0.45 * zicht(0.02, pix);
    return max(v.x, v.y);
  }
  /**
   * Losse blaadjes: elk vak heeft één blad in een eigen richting. vorm is de halve lengte en breedte ten opzichte van het vak,
   * hooguit 0.5. Geeft: hoeveel blad, een eigen getal per blad, en de plek dwars op de nerf.
   */
  vec3 blaadje(vec2 p, float maat, vec2 vorm, float laag, vec2 pix) {
    vec2 r = vdraai(0.7 + laag * 1.9) * p / maat + laag * 17.3, c = floor(r);
    vec2 f = vdraai(6.28318 * vhash(c + laag)) * (fract(r) - 0.5) / vorm;
    float zacht = clamp(max(pix.x, pix.y) / (maat * vorm.y), 0.08, 1.0);
    return vec3(1.0 - smoothstep(1.0 - zacht, 1.0, length(f)), vhash(c + laag + 40.0), f.y);
  }`;
