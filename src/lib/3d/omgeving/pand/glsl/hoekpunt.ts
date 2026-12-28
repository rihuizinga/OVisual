import { PER_M, PER_RAND } from '../pakIn';

/**
 * Wat de grafische kaart per hoekpunt weet, zoals `verwerkTegel.ts` het maakt.
 * - vlak: muur (meters langs de gevel, meters boven de grond, gevelbreedte, goothoogte) of
 *   dak (langs de pannenrij, omhoog langs de helling)
 * - rand: per zijde 64 × soort + afstand in meters
 * - verf: kleur en materiaalnummer; bij een voorgevel + 32 × het aantal vakken naast elkaar
 * - detail: raam + 16 × kozijn, plint (+ 8 waar geen raam past, + 16 × raamvorm, + 64 × deurplek), zaad,
 *   onderkant van de muur in kwart meters
 */
const DOORGEVEN = `
  varying vec3 vWereld;
  varying vec3 vNormaal;
  varying vec4 vVlak;
  varying vec3 vRand;
  flat varying vec4 vVerf;
  flat varying vec4 vDetail;
  flat varying float vGebouw;`;

export const HOEKPUNT_KOP = `
  attribute float _feature_id_0;
  attribute vec4 vlak, verf, detail;
  attribute vec3 zijden;
  ${DOORGEVEN}`;

export const HOEKPUNT = `
  vWereld = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vNormaal = normalize(mat3(modelMatrix) * objectNormal);
  vVlak = vlak / ${PER_M}.0;
  vRand = zijden / ${PER_RAND}.0;
  vVerf = verf;
  vDetail = detail * 255.0;
  vGebouw = _feature_id_0;`;

/** Rekenhulp zonder gegevens per hoekpunt. Alles wordt zacht naarmate een beeldpunt meer meters beslaat (`pix`), zodat niets flikkert. */
export const REKENHULP = `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float ruis(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  /** Afstand tot een rechthoek; binnen is negatief. */
  float blok(vec2 p, vec2 midden, vec2 half_) {
    vec2 d = abs(p - midden) - half_;
    return max(d.x, d.y);
  }
  /** Van afstand naar dekking, met een zachte rand van één beeldpunt. */
  float dek(float afstand, float pix) { return clamp(0.5 - afstand / pix, 0.0, 1.0); }
  /** Lijnen om de stap meter, die oplossen als ze smaller worden dan een beeldpunt. */
  float lijn(float p, float stap, float dik, float pix) {
    float d = abs(fract(p / stap - 0.5) - 0.5) * stap - dik * 0.5;
    return mix(dek(d, pix), dik / stap, smoothstep(0.25, 0.7, pix / stap));
  }`;

/** Rekenhulp met alles wat een gebouw per hoekpunt weet. */
export const HULP = `
  ${DOORGEVEN}
  uniform float sneeuw, lampen, vrij;
  ${REKENHULP}
  /** Vast getal van dit huis. Anders dan \`vGebouw\` hangt het niet af van welke tegel er geladen is, dus de deur blijft waar hij is. */
  float HUIS = 0.0;
  /** Raamvorm, plek van de deur en aantal vakken, zoals in \`typen.ts\`. Alleen van een voorgevel weten we het aantal. */
  int VORM = 0, DEURPLEK = 0, VAKKEN = 0;
  bool VOOR = false;
  /** Afstand tot de dichtstbijzijnde rand van deze soort. */
  float totRand(float soort) {
    vec3 s = floor(vRand / 64.0);
    vec3 d = mix(vec3(99.0), vRand - s * 64.0, vec3(equal(s, vec3(soort))));
    return min(d.x, min(d.y, d.z));
  }`;
