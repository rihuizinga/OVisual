import { AANLIGGEN } from '../vorm/bouwsel';
import { HOOFD } from '../vorm/hoofd';
import { BOT, KNOKKELS } from '../vorm/skelet';
import { DEEL, STOF } from '../vorm/stof';
import { BLAD, BOTBLAD, IN_EEN, VLAGGEN } from './bladen';

/** Wat over iets anders heen gaat, tekent iets dichterbij: zo prikt er nooit een trui door een jas. */
const STAPEL: readonly (readonly [stoffen: readonly number[], hoog: number])[] = [
  [[STOF.huid, STOF.hand, STOF.hoofd, STOF.kous], 0],
  [[STOF.schoen, STOF.zool, STOF.haar, STOF.kroes, STOF.baard, STOF.bril], 0.4],
  [[STOF.broek, STOF.rok, STOF.onderbeen], 1],
  [[STOF.boven], 2],
  [[STOF.hoed], 2.3],
  [[STOF.kraag], 2.6],
  [[STOF.jas, STOF.mouw, STOF.onderarm], 3.4],
  [[STOF.tas, STOF.sjaal], 4.6],
];
const LAAG = STAPEL.reduce(
  (rest, [stoffen, hoog]) => `(${stoffen.map((s) => `vStof == ${s}`).join(' || ')}) ? ${hoog.toFixed(1)} : ${rest}`,
  '4.0',
);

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
float mensLaag;

vec4 blad(int kolom, int nr) { return texelFetch(uBlad, ivec2(kolom, nr), 0); }

void draaiMee(float welk, float deel, int nr, inout vec4 a, inout vec4 b, inout vec4 c) {
  if (deel <= 0.0) return;
  int k = int(welk) * 3;
  a += texelFetch(uBotten, ivec2(k, nr), 0) * deel;
  b += texelFetch(uBotten, ivec2(k + 1, nr), 0) * deel;
  c += texelFetch(uBotten, ivec2(k + 2, nr), 0) * deel;
}

/** Duwt stof naar buiten die in een bovenbeen of scheen zou zakken; 'a' en 'b' zijn de einden van het been in rust. */
vec3 omHetBeen(vec3 w, int bot, vec3 a, vec3 b, float dikA, float dikB, int nr) {
  vec4 x = texelFetch(uBotten, ivec2(bot * 3, nr), 0);
  vec4 y = texelFetch(uBotten, ivec2(bot * 3 + 1, nr), 0);
  vec4 z = texelFetch(uBotten, ivec2(bot * 3 + 2, nr), 0);
  vec3 van = vec3(dot(x, vec4(a, 1.0)), dot(y, vec4(a, 1.0)), dot(z, vec4(a, 1.0)));
  vec3 langs = vec3(dot(x, vec4(b, 1.0)), dot(y, vec4(b, 1.0)), dot(z, vec4(b, 1.0))) - van;
  float t = clamp(dot(w - van, langs) / dot(langs, langs), 0.0, 1.0);
  vec3 uit = w - van - langs * t;
  float ver = max(1.0e-4, length(uit));
  return w + uit / ver * max(0.0, mix(dikA, dikB, t) * length(x.xyz) - ver);
}

/** Kaak, wangen, lengte en neus maken elk gezicht anders; haar en brillen vervormen mee. */
vec3 gezichtsvorm(vec3 p, int nr, vec4 mimiek) {
  vec4 g = blad(${BLAD.gezicht}, nr);
  float y = p.y - ${y0};
  // Onder een hoed ligt het haar plat.
  if ((vStof == ${STOF.haar} || vStof == ${STOF.kroes}) && blad(${BLAD.patroon}, nr).w > 1.5) {
    bool kroes = vStof == ${STOF.kroes};
    p.xz *= 1.0 - (kroes ? 0.3 : 0.13) * smoothstep(kroes ? 0.0 : 0.02, 0.06, y);
    p.y -= max(0.0, y - 0.06) * (kroes ? 0.5 : 0.16);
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
  float wangen = texelFetch(uBotten, ivec2(${BOTBLAD.blaas}, nr), 0).x;
  float zak = exp(-pow((abs(p.x) - 0.048) / 0.022, 2.0) - pow((y + 0.056) / 0.023, 2.0)) * smoothstep(0.01, -0.03, p.z);
  p += vec3(sign(p.x) * 0.016, 0.0, -0.009) * zak * wangen;
  return p;
}

/** Tilt één vinger op vanaf de knokkel; de duim en de andere vingers blijven liggen. */
vec3 losseVinger(vec3 p, int nr) {
  float langs = ${KNOKKELS[2].toFixed(4)} - position.z;
  if (abs(langs) > 0.037) return p;
  float kant = sign(position.x);
  vec4 op = texelFetch(uBotten, ivec2(kant < 0.0 ? ${BOTBLAD.vingersL} : ${BOTBLAD.vingersR}, nr), 0);
  // Boven de 1 is het geen optillen maar wijzen; dat doet de functie hieronder.
  float hoek = kant * (langs > 0.018 ? (op.x < 1.0 ? op.x : 0.0) : langs > 0.0 ? op.y : langs > -0.018 ? op.z : op.w);
  vec2 los = p.xy - vec2(kant * ${KNOKKELS[0].toFixed(4)}, ${KNOKKELS[1].toFixed(4)});
  p.xy += vec2(cos(hoek) * los.x - sin(hoek) * los.y, sin(hoek) * los.x + cos(hoek) * los.y) - los;
  return p;
}

/** Wie wijst, houdt de wijsvinger recht: die volgt dan de hand en niet de vingers. */
void wijsvinger(int nr, inout vec4 a, inout vec4 b, inout vec4 c) {
  float langs = ${KNOKKELS[2].toFixed(4)} - position.z;
  if (vStof != ${STOF.hand} || langs < 0.018 || langs > 0.037) return;
  bool links = position.x < 0.0;
  float recht = texelFetch(uBotten, ivec2(links ? ${BOTBLAD.vingersL} : ${BOTBLAD.vingersR}, nr), 0).x - 1.0;
  if (recht <= 0.0) return;
  recht *= smoothstep(${(KNOKKELS[1] + 0.03).toFixed(4)}, ${(KNOKKELS[1] + 0.005).toFixed(4)}, position.y);
  a *= 1.0 - recht;
  b *= 1.0 - recht;
  c *= 1.0 - recht;
  draaiMee(links ? ${BOT.handL}.0 : ${BOT.handR}.0, recht, nr, a, b, c);
}

void vervormMens() {
  int nr = int(wie + 0.5);
  vWie = nr;
  vStof = int(soort.x + 0.5);
  vRust = position;
  vDraad = uv;
  vOpen = soort.z;
  mensLaag = ${LAAG};
  // Een sjaal ligt over de kraag; een das juist eronder.
  bool slip = soort.w < -3.5;
  if (vStof == ${STOF.sjaal} && (soort.w >= 0.0 || slip)) mensLaag = 8.0;
  // Haar dat tot op de schouders hangt, ligt over de kraag heen.
  if (vStof == ${STOF.haar} && position.y < 1.56) mensLaag = 6.0;
  // Een hoofddoek valt over de kraag, en verdwijnt daaronder in de jas.
  if (vStof == ${STOF.hoed}) mensLaag += 6.7 * smoothstep(1.44, 1.475, position.y) * smoothstep(1.55, 1.505, position.y);
  // Een draagband ligt ook over de dikke banen van een winterjas.
  if (vStof == ${STOF.tas} && soort.w < -0.5) mensLaag = 7.0;
  if (soort.w < ${AANLIGGEN.openVoor + 0.05} && soort.w > ${AANLIGGEN.rug - 0.05}) mensLaag = 7.5;
  int masker = int(blad(${BLAD.overig}, nr).x + 0.5);
  int deel = int(soort.y + 0.5);
  int onder = int(blad(${BLAD.overig}, nr).y + 0.5);
  bool weg = deel > 0 && ((deel < ${IN_EEN} ? masker >> deel : onder >> (deel - ${IN_EEN - VLAGGEN})) & 1) == 0;
  // Ligt de rugzak op schoot, dan zitten er geen banden om de schouders.
  bool metZak = ((masker >> ${DEEL.rugzak}) & 1) == 1;
  weg = weg || (metZak && vStof == ${STOF.tas} && soort.w < -0.5 && texelFetch(uBotten, ivec2(${BOTBLAD.blaas}, nr), 0).w > 0.5);
  if (weg || (soort.w < -2.5 && !slip && (onder & 1) == 1)) {
    mensPlek = vec3(0.0, -1.0e4, 0.0);
    mensRichting = vec3(0.0, 1.0, 0.0);
    return;
  }
  vec4 vorm = blad(${BLAD.lijf}, nr);
  vec4 mimiek = texelFetch(uBotten, ivec2(${BOTBLAD.mimiek}, nr), 0);
  vec4 doen = texelFetch(uBotten, ivec2(${BOTBLAD.doen}, nr), 0);
  vec3 buiten = slip || (soort.w < -1.5 && soort.w > -2.5) ? vec3(0.0, 0.0, -1.0) : normal;
  vec3 p = position + buiten * (rek.x * vorm.x + rek.y * vorm.y + rek.z * vorm.z + rek.w * vorm.w);
  // Onder een jas zit de trui strakker, en een broek past in de laarzen.
  if (vStof == ${STOF.broek} && (onder & 2) == 2) {
    p -= normal * 0.02 * smoothstep(0.37, 0.33, p.y);
    p.xz = mix(p.xz, vec2(sign(p.x) * 0.09, 0.0), 0.6 * smoothstep(0.3, 0.2, p.y));
  }
  // Valt de broek over de laars, dan is de schacht eronder smal.
  if (vStof == ${STOF.schoen} && (onder & 16) == 16) {
    vec2 been = vec2(sign(p.x) * 0.09, 0.016);
    p.xz = mix(p.xz, been, 0.3 * smoothstep(0.085, 0.105, p.y));
  }
  bool ingestopt = (onder & 4) == 4;
  bool rok = ((masker >> ${DEEL.rok}) & 1) == 1;
  if (vStof == ${STOF.broek} && !ingestopt && !rok) p.xz *= 1.0 - 0.1 * smoothstep(0.87, 0.94, p.y);
  if (vStof == ${STOF.boven} && (onder & 1) == 1) {
    // Een hoodie is zo dik als een jas en moet ook op de schouders inschikken.
    p -= normal * ((onder & 32) == 32 ? 0.0135 * smoothstep(1.49, 1.45, p.y) : 0.0065 * smoothstep(1.43, 1.38, p.y));
    // Op de schouders ligt een jas het strakst; de hals blijft waar die is.
    if ((onder & 32) == 0) p -= normal * 0.016 * smoothstep(0.085, 0.12, abs(p.x)) * smoothstep(1.36, 1.41, p.y);
  }
  // De onderkant schuift naar binnen, ook de omgeslagen zoom.
  float smal = 0.12 * smoothstep(1.02, 0.94, p.y) + (ingestopt ? 0.25 * smoothstep(0.96, 0.92, p.y) : 0.0);
  // Een jurk loopt door tot onder de heupen en mag daar niet smaller worden dan het lijf.
  if ((onder & 8) == 8) smal = 0.0;
  if (vStof == ${STOF.boven} && (onder & 1) == 1) p.xz *= 1.0 - smal;
  // Onder een lange jas valt een rok smal, anders steekt hij erdoorheen.
  bool lang = ((masker >> ${DEEL.pand}) & 1) == 1 && soort.w >= 0.0;
  bool rokstof = vStof == ${STOF.boven} || vStof == ${STOF.rok} || (vStof == ${STOF.broek} && rok);
  if (lang && vStof == ${STOF.broek} && !rok) p -= normal * 0.014 * smoothstep(0.6, 0.75, p.y);
  if (lang && rokstof) p.xz *= 1.0 - 0.3 * smoothstep(1.0, 0.72, p.y);
  if (vStof == ${STOF.hoed} && p.y < 1.5 && (onder & 1) == 1) p -= normal * 0.05 * smoothstep(1.52, 1.45, p.y);
  if (bot.x == ${BOT.hoofd}.0 && gewicht.x > 0.5) p = gezichtsvorm(p, nr, mimiek);
  if (vStof == ${STOF.hand} && position.y < ${KNOKKELS[1].toFixed(4)}) p = losseVinger(p, nr);
  // Wie zit, heeft de tas naast zich in plaats van in de rugleuning.
  if (bot.x == ${BOT.bekken}.0 && position.x > 0.2 && (vStof == ${STOF.tas} || vStof == ${STOF.metaal} || vStof == ${STOF.donker})) {
    p.z -= 0.13 * smoothstep(0.6, 1.0, texelFetch(uBotten, ivec2(${BOTBLAD.blaas}, nr), 0).w);
  }
  float golf = uTijd * 14.0 + float(nr) * 2.1;
  vec3 bolling = normal * sin(golf + p.y * 17.0 + p.x * 9.0) * 0.022;
  float wappert = slip ? smoothstep(1.42, 1.15, position.y) : max(0.0, soort.w);
  p += (bolling + vec3(0.0, 0.0, sin(golf * 0.7 + p.y * 9.0) * 0.02)) * wappert * doen.w;
  // Een band over de schouder ligt zonder jas dichter op het lijf.
  if (soort.w < 0.0 && soort.w > -1.5 && (onder & 1) == 0) p -= normal * 0.021;
  if (slip && (onder & 1) == 0) p.z += 0.02 * smoothstep(1.46, 1.38, position.y);
  vec4 a = vec4(0.0), b = vec4(0.0), c = vec4(0.0);
  draaiMee(bot.x, gewicht.x, nr, a, b, c);
  draaiMee(bot.y, gewicht.y, nr, a, b, c);
  draaiMee(bot.z, gewicht.z, nr, a, b, c);
  draaiMee(bot.w, gewicht.w, nr, a, b, c);
  wijsvinger(nr, a, b, c);
  mensPlek = vec3(dot(a, vec4(p, 1.0)), dot(b, vec4(p, 1.0)), dot(c, vec4(p, 1.0)));
  bool jaspand = vStof == ${STOF.jas} && lang;
  if ((jaspand || (rokstof && (rok || (onder & 8) == 8))) && position.y < 0.96 && soort.w >= 0.0) {
    float los = (jaspand ? 0.026 : 0.012) * smoothstep(0.96, 0.86, position.y);
    for (int kant = 0; kant < 2; kant++) {
      float s = kant == 0 ? -0.09 : 0.09;
      int been = kant == 0 ? ${BOT.bovenbeenL} : ${BOT.bovenbeenR};
      mensPlek = omHetBeen(mensPlek, been, vec3(s, 0.86, 0.0), vec3(s, 0.51, 0.0), 0.076 + los, 0.062 + los, nr);
      mensPlek = omHetBeen(mensPlek, been + 2, vec3(s, 0.51, 0.0), vec3(s, 0.2, 0.0), 0.062 + los, 0.05 + los, nr);
    }
  }
  mensRichting = normalize(vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)));
}
`;
