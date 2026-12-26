import { HOOFD } from '../vorm/hoofd';
import { BLAD, BOTBLAD } from './bladen';

/** Tekent ogen, wenkbrauwen, lippen, blos en rimpels scherp op het hoofd, van dichtbij en van ver. */
export const GEZICHT = /* glsl */ `
float rand(float d) { float w = fwidth(d) * 0.75 + 1e-6; return 1.0 - smoothstep(-w, w, d); }

struct Oog { float wit; float iris; float pupil; float glans; float lijn; float plooi; float schaduw; };

Oog tekenOog(vec2 q, float open, vec2 blik) {
  float kant = sign(q.x);
  vec2 e = vec2(abs(q.x) - 0.0325, q.y + 0.0005);
  e.y -= e.x * 0.1;
  float breed = 0.0178;
  float t = clamp(e.x / breed, -1.0, 1.0);
  float boog = pow(1.0 - t * t, 0.72);
  float boven = mix(-0.0048, 0.0104, open) * boog * (1.0 - 0.1 * t);
  float onder = -0.0062 * pow(1.0 - t * t, 0.9);
  Oog o;
  float binnen = max(max(e.y - boven, onder - e.y), abs(e.x) - breed);
  o.wit = rand(binnen);
  vec2 i = e - vec2(blik.x * kant * 0.0058, 0.0012 + blik.y * 0.003);
  float r = length(i);
  o.iris = rand(r - 0.0083);
  o.pupil = rand(r - 0.0038);
  vec2 g = i - vec2(-0.0024 * kant, 0.0027);
  o.glans = rand(length(g) - 0.0015) + 0.5 * rand(length(i - vec2(0.0024 * kant, -0.0026)) - 0.0008);
  // Van ver is een glimlicht kleiner dan een beeldpunt; zonder dit zou het hele oog oplichten.
  o.glans *= 1.0 - smoothstep(0.0006, 0.0022, fwidth(q.y) + fwidth(q.x) * 0.5);
  float dik = 0.00105 + 0.0007 * smoothstep(-0.4, 1.0, t);
  float vleugel = abs(e.x) - breed - 0.0012;
  o.lijn = rand(max(abs(e.y - boven - dik * 0.6) - dik, vleugel));
  o.lijn = max(o.lijn, 0.3 * rand(max(abs(e.y - onder) - 0.0005, vleugel)));
  float hoog = max(boven, 0.002) + 0.0042 * boog;
  o.plooi = (1.0 - smoothstep(0.0, 0.0016, abs(e.y - hoog))) * (1.0 - smoothstep(0.75, 1.05, abs(t)));
  o.schaduw = smoothstep(boven - 0.0055, boven, e.y);
  return o;
}

float wenkbrauw(vec2 q, vec4 mimiek, float schuin, float dik) {
  float x = abs(q.x);
  float t = clamp((x - 0.0145) / 0.036, 0.0, 1.0);
  float y = 0.0215 + 0.0065 * sin(t * 2.35) - 0.0035 * t + mimiek.w * 0.007 + schuin * (t - 0.45) * 0.011;
  float d = mix(0.0034, 0.0011, smoothstep(0.35, 1.0, t)) * dik;
  float haartje = 0.72 + 0.4 * ruis(vec3(x * 900.0 + (q.y - y) * 700.0, (q.y - y) * 260.0, 2.0));
  float uit = smoothstep(d + 0.0012, d - 0.0004, abs(q.y - y));
  return uit * smoothstep(0.0125, 0.0165, x) * smoothstep(0.052, 0.049, x) * haartje;
}

/** x: lip, y: donker in de mond, z: tanden, w: lijn tussen de lippen. */
vec4 tekenMond(vec2 q, float open, float krul, float tuit) {
  float breed = 0.0235 + krul * 0.0045 - open * 0.003 - tuit * 0.0105;
  float t = clamp(abs(q.x) / breed, 0.0, 1.0);
  float lijn = -0.0655 + krul * 0.0075 * (t * t - 0.25) - 0.0006 * cos(t * 9.0);
  float zij = abs(q.x) - breed;
  float gat = open * 0.0125 * sqrt(max(0.0, 1.0 - t * t));
  float vol = pow(max(0.0, 1.0 - t * t), 0.6);
  float boven = lijn + (0.0048 - 0.0011 * exp(-pow(q.x / 0.0035, 2.0))) * vol;
  float onder = lijn - gat - 0.0062 * vol;
  float lip = rand(max(max(q.y - boven, onder - q.y), zij));
  float donker = rand(max(max(q.y - lijn + 0.0002, lijn - gat - q.y), zij + 0.001));
  float tand = donker * rand(max(lijn - 0.0046 - q.y, abs(q.x) - breed * 0.8));
  float streep = 1.0 - smoothstep(0.0003, 0.0012, abs(q.y - lijn + gat * 0.5));
  return vec4(lip, donker * step(0.03, open), tand * step(0.22, open), streep * rand(zij) * (1.0 - step(0.03, open)));
}

float baardvlak(vec2 q, float z) {
  float x = abs(q.x);
  float rand1 = -0.034 - 0.03 * smoothstep(0.075, 0.02, x) + 0.05 * smoothstep(0.0, 0.03, z);
  float wang = smoothstep(rand1 + 0.012, rand1 - 0.01, q.y);
  float snor = smoothstep(0.034, 0.026, x) * smoothstep(-0.045, -0.05, q.y);
  return max(wang, snor) * smoothstep(0.035, 0.0, z);
}

float rimpels(vec2 q) {
  float x = abs(q.x);
  float voorhoofd = 0.55 * smoothstep(0.75, 1.0, sin(q.y * 640.0 + cos(q.x * 40.0) * 1.2));
  voorhoofd *= smoothstep(0.036, 0.042, q.y) * smoothstep(0.066, 0.058, q.y) * smoothstep(0.045, 0.025, x);
  float t = clamp((-0.036 - q.y) / 0.03, 0.0, 1.0);
  float plooi = (1.0 - smoothstep(0.0, 0.0022, abs(x - 0.019 - 0.0125 * t))) * step(-0.068, q.y) * step(q.y, -0.034);
  float wal = 1.0 - smoothstep(0.0, 0.0018, abs(length(vec2((x - 0.0325) * 0.75, q.y - 0.003)) - 0.0145));
  wal *= smoothstep(-0.004, -0.009, q.y);
  float kraai = smoothstep(0.7, 1.0, sin(q.y * 1100.0 + x * 300.0)) * smoothstep(0.05, 0.054, x) * smoothstep(0.066, 0.058, x);
  kraai *= smoothstep(0.012, 0.006, abs(q.y));
  return clamp(voorhoofd + plooi + wal * 0.8 + kraai * 0.6, 0.0, 1.0);
}

void tekenGezicht(inout vec3 kleur, inout float ruw, vec3 huid) {
  vec3 q = vRust - vec3(0.0, ${HOOFD[1].toFixed(4)}, 0.0);
  float vlek = exp(-pow((abs(q.x) - 0.045) / 0.02, 2.0) - pow((q.y + 0.032) / 0.016, 2.0)) * 0.6;
  vlek += exp(-dot(q.xy - vec2(0.0, -0.032), q.xy - vec2(0.0, -0.032)) / 0.0002) * 0.45;
  vec3 blos = huid * vec3(1.08, 0.74, 0.7);
  kleur = mix(kleur, blos, clamp(vlek, 0.0, 1.0) * 0.6);
  if (q.z > 0.035) return;
  vec4 mimiek = texelFetch(uBotten, ivec2(${BOTBLAD.mimiek}, vWie), 0);
  vec4 doen = texelFetch(uBotten, ivec2(${BOTBLAD.doen}, vWie), 0);
  vec4 oogkleur = texelFetch(uBlad, ivec2(${BLAD.ogen}, vWie), 0);
  vec4 brauw = texelFetch(uBlad, ivec2(${BLAD.wenkbrauw}, vWie), 0);
  vec4 overig = texelFetch(uBlad, ivec2(${BLAD.overig}, vWie), 0);
  vec4 baard = texelFetch(uBlad, ivec2(23, vWie), 0);
  kleur *= 1.0 - 0.42 * oogkleur.a * rimpels(q.xy) * step(q.z, -0.03);
  float korrel = 0.75 + 0.25 * sin(q.x * 3100.0) * sin(q.y * 2900.0 + q.z * 2000.0);
  kleur = mix(kleur, baard.rgb, overig.z * baardvlak(q.xy, q.z) * korrel * 0.62);
  if (q.z > -0.03) return;
  float blaas = texelFetch(uBotten, ivec2(${BOTBLAD.blaas}, vWie), 0).x;
  vec4 mond = tekenMond(q.xy, mimiek.y * (1.0 - blaas), mimiek.z * (1.0 - blaas), blaas);
  kleur = mix(kleur, huid * vec3(0.84, 0.47, 0.5) * mix(1.0, 0.82, overig.w), mond.x * 0.72);
  ruw = mix(ruw, 0.38, mond.x);
  kleur = mix(kleur, vec3(0.07, 0.012, 0.012), mond.y);
  kleur = mix(kleur, vec3(0.78, 0.74, 0.68), mond.z);
  kleur *= 1.0 - 0.62 * mond.w;
  float neusgat = exp(-pow((abs(q.x) - 0.0068) / 0.0034, 2.0) - pow((q.y + 0.0425) / 0.0021, 2.0));
  kleur *= 1.0 - 0.6 * neusgat;
  Oog oog = tekenOog(q.xy, mimiek.x, doen.yz);
  kleur *= 1.0 - 0.3 * oog.plooi;
  // Oogwit is nooit witter dan het gezicht eromheen toelaat.
  float licht = dot(huid, vec3(0.3, 0.6, 0.1));
  vec3 iris = oogkleur.rgb * mix(1.5, 0.7, oog.schaduw);
  vec3 bal = mix(vec3(0.55, 0.525, 0.5) * mix(1.0, 0.5, oog.schaduw) * mix(0.52, 1.0, smoothstep(0.02, 0.3, licht)), iris, oog.iris);
  bal = mix(bal, vec3(0.008), oog.pupil);
  bal = mix(bal, vec3(1.0), clamp(oog.glans, 0.0, 1.0) * 0.9);
  kleur = mix(kleur, bal, oog.wit);
  // Het glimlicht is getekend; een echt spiegelend oog flitst wit op in de zon.
  ruw = mix(ruw, 0.55, oog.wit);
  kleur = mix(kleur, brauw.rgb * 0.35, clamp(oog.lijn, 0.0, 1.0) * 0.92);
  kleur = mix(kleur, brauw.rgb, wenkbrauw(q.xy, mimiek, doen.x, brauw.a) * 0.88);
}
`;
