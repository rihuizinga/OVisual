import { HOOFD } from '../vorm/hoofd';
import { BOT } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { BLAD, BOTBLAD } from './bladen';

const y0 = HOOFD[1].toFixed(4);

/** Zet elke hoek van een gedeelde vorm op zijn plek in het lijf van persoon `wie`. */
export const VERVORM = /* glsl */ `
attribute vec4 soort;
attribute vec4 rek;
attribute vec4 bot;
attribute vec4 gewicht;
attribute float wie;
uniform highp sampler2D uBotten;
uniform highp sampler2D uBlad;
uniform float uTijd;
flat varying int vWie;
flat varying int vStof;
varying vec3 vRust;
varying vec2 vDraad;
varying float vOpen;
vec3 mensPlek;
vec3 mensRichting;

vec4 blad(int kolom, int nr) { return texelFetch(uBlad, ivec2(kolom, nr), 0); }

void draaiMee(float welk, float deel, int nr, inout vec4 a, inout vec4 b, inout vec4 c) {
  if (deel <= 0.0) return;
  int k = int(welk) * 3;
  a += texelFetch(uBotten, ivec2(k, nr), 0) * deel;
  b += texelFetch(uBotten, ivec2(k + 1, nr), 0) * deel;
  c += texelFetch(uBotten, ivec2(k + 2, nr), 0) * deel;
}

/** Kaak, wangen, lengte en neus maken elk gezicht anders; haar en brillen vervormen mee. */
vec3 gezichtsvorm(vec3 p, int nr, vec4 mimiek) {
  vec4 g = blad(${BLAD.gezicht}, nr);
  float y = p.y - ${y0};
  // Onder een hoed ligt het haar plat.
  if ((vStof == ${STOF.haar} || vStof == ${STOF.kroes}) && blad(${BLAD.patroon}, nr).w > 1.5) {
    p.xz *= 1.0 - 0.13 * smoothstep(0.02, 0.06, y);
    p.y -= max(0.0, y - 0.06) * 0.16;
  }
  float kaak = smoothstep(0.0, -0.075, y) * smoothstep(-0.19, -0.11, y);
  float wang = exp(-pow((y + 0.03) / 0.035, 2.0));
  p.x *= 1.0 + g.x * 0.16 * kaak + g.y * 0.09 * wang;
  p.y += min(0.0, y) * g.z * 0.12 * step(-0.2, y);
  float neus = exp(-pow(p.x / 0.018, 2.0) - pow((y + 0.032) / 0.02, 2.0)) * smoothstep(-0.085, -0.1, p.z);
  p.z -= neus * g.w * 0.008;
  p.x *= 1.0 + neus * g.w * 0.25;
  float kin = smoothstep(-0.082, -0.095, y) * smoothstep(-0.16, -0.11, y) * smoothstep(0.02, -0.04, p.z);
  p.y -= kin * mimiek.y * 0.009;
  float bol = exp(-pow((abs(p.x) - 0.042) / 0.02, 2.0) - pow((y + 0.032) / 0.018, 2.0)) * smoothstep(-0.04, -0.07, p.z);
  p.z -= bol * max(0.0, mimiek.z) * 0.005;
  p.y += bol * max(0.0, mimiek.z) * 0.004;
  return p;
}

void vervormMens(bool schaduw) {
  int nr = int(wie < 0.0 ? -wie - 1.0 : wie);
  vWie = nr;
  vStof = int(soort.x + 0.5);
  vRust = position;
  vDraad = uv;
  vOpen = soort.z;
  int masker = int(blad(${BLAD.overig}, nr).x + 0.5);
  int deel = int(soort.y + 0.5);
  bool weg = deel > 0 && ((masker >> deel) & 1) == 0;
  if (weg || (wie < 0.0 && !schaduw)) {
    mensPlek = vec3(0.0, -1.0e4, 0.0);
    mensRichting = vec3(0.0, 1.0, 0.0);
    return;
  }
  vec4 vorm = blad(${BLAD.lijf}, nr);
  vec4 mimiek = texelFetch(uBotten, ivec2(${BOTBLAD.mimiek}, nr), 0);
  vec4 doen = texelFetch(uBotten, ivec2(${BOTBLAD.doen}, nr), 0);
  vec3 p = position + normal * (rek.x * vorm.x + rek.y * vorm.y + rek.z * vorm.z + rek.w * vorm.w);
  // Onder een jas zit de trui strakker, en een broek past in de laarzen.
  int onder = int(blad(${BLAD.overig}, nr).y + 0.5);
  if (vStof == ${STOF.broek} && onder >= 2) p -= normal * 0.02 * smoothstep(0.37, 0.33, p.y);
  if (vStof == ${STOF.boven} && (onder & 1) == 1) p -= normal * 0.0065 * (smoothstep(1.43, 1.38, p.y) + 1.3 * smoothstep(1.0, 0.9, p.y));
  if (vStof == ${STOF.hoed} && p.y < 1.5 && (onder & 1) == 1) p -= normal * 0.035 * smoothstep(1.5, 1.45, p.y);
  if (bot.x == ${BOT.hoofd}.0 && gewicht.x > 0.5) p = gezichtsvorm(p, nr, mimiek);
  float golf = uTijd * 14.0 + float(nr) * 2.1;
  p += (normal * sin(golf + p.y * 17.0 + p.x * 9.0) * 0.022 + vec3(0.0, 0.0, sin(golf * 0.7 + p.y * 9.0) * 0.02)) * soort.w * doen.w;
  vec4 a = vec4(0.0), b = vec4(0.0), c = vec4(0.0);
  draaiMee(bot.x, gewicht.x, nr, a, b, c);
  draaiMee(bot.y, gewicht.y, nr, a, b, c);
  draaiMee(bot.z, gewicht.z, nr, a, b, c);
  draaiMee(bot.w, gewicht.w, nr, a, b, c);
  mensPlek = vec3(dot(a, vec4(p, 1.0)), dot(b, vec4(p, 1.0)), dot(c, vec4(p, 1.0)));
  mensRichting = normalize(vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)));
}
`;
