/**
 * Hulpjes voor vloeren op ware grootte. `pix` is hoeveel meter één beeldpunt beslaat, per richting: lijnen en korrels
 * lossen op zodra ze kleiner worden dan dat. Dat werkt als een mipmap met anisotropie, maar dan zonder afbeeldingen.
 */
export const VLOERHULP = `
  struct Vloer { vec3 kleur; vec2 helling; float ruw; float diep; };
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
  /** Hoe goed een detail van deze maat nog te zien is, van 1 (scherp) naar 0 (opgelost). */
  float zicht(float maat, vec2 pix) { return 1.0 - smoothstep(0.35, 1.0, max(pix.x, pix.y) / maat); }
  /** Ruis van een bepaalde korrel in meters, die ver weg overgaat in zijn gemiddelde. */
  float korrel(vec2 p, float maat, vec2 pix) { return mix(0.5, vruis(p / maat), zicht(maat, pix)); }
  /**
   * Voeg om een steen: q is de plek in de steen, maat de steen, dik de halve voeg. Geeft hoeveel voeg dit punt is;
   * helling krijgt de afgeronde kant van de steen.
   */
  float voegen(vec2 q, vec2 maat, float dik, vec2 pix, inout vec2 helling) {
    vec2 d = min(q, maat - q);
    vec2 v = clamp((dik - d) / pix + 0.5, 0.0, 1.0);
    vec2 scherp = vec2(1.0) - smoothstep(vec2(0.3), vec2(0.9), pix / maat);
    v = mix(2.0 * dik / maat, v, scherp);
    vec2 bol = smoothstep(vec2(dik + 0.008), vec2(dik), d) * sign(q - maat * 0.5) * scherp;
    helling += bol * 0.45 * zicht(0.02, pix);
    return max(v.x, v.y);
  }`;
