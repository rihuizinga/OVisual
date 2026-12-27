/**
 * Wat er wegvalt tussen de camera en jou, voor de grafische kaart. Alles gebruikt dezelfde zichtlijn en dezelfde korrel; alleen de vorm
 * van het gat verschilt per soort. Een korrel van puntjes hoeft niet op volgorde getekend te worden en kost geen extra tekenopdracht.
 */
export const HOEKPUNT = '#include <project_vertex>\nvDoorkijk = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;';

/** `plek` is waar dit puntje is en `naast` hoe ver het naast de zichtlijn ligt, in meters van de wereld. */
export const ZICHTLIJN = `
  uniform vec3 kijkJij;
  uniform vec3 kijkAan;
  varying vec3 vDoorkijk;
  struct Zicht { vec3 plek; vec3 lijn; vec3 heen; vec3 naast; float lengte; float ver; };
  Zicht zichtNaar(float hoog) {
    vec3 lijn = kijkJij + vec3(0.0, hoog, 0.0) - cameraPosition;
    float lengte = max(length(lijn), 0.01);
    vec3 heen = lijn / lengte;
    float ver = dot(vDoorkijk, heen);
    return Zicht(vDoorkijk, lijn, heen, vDoorkijk - heen * ver, lengte, ver);
  }
  float kijkkorrel() { return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); }
  vec3 kijkkant() { return normalize(cross(dFdx(vDoorkijk), dFdy(vDoorkijk))); }`;

/** Zo hoog op je lijf kijkt de camera op straat, en waar het midden van je lijf is. */
const [BORST, MIDDEN] = ['1.2', '1.0'];
/** Zo ver om je heen is alles weg wat ervoor staat, en vanaf hier staat het er weer helemaal. In meters, gemeten bij jou. */
const RAND = '0.45, 0.8';
/** Vlak voor en achter je blijft alles staan: daar loop je naast. */
const VLAK_VOOR = '0.45';

/**
 * Een boom, paal of lantaarn. Boven je hoofd telt minder zwaar, zodat de kroon blijft staan; onder je borst gaat de hele stam weg. Je
 * blijft er net iets van zien. Alleen een stam pal voor de camera gaat helemaal weg, want die vult je halve beeld.
 */
export const STRAAT = `
  if (kijkAan.x > 0.5) {
    Zicht z = zichtNaar(${BORST});
    float blijft = smoothstep(2.0, 2.5, length(z.plek.xz));
    if (z.ver > 0.0 && z.ver < z.lengte - ${VLAK_VOOR}) {
      vec3 los = z.naast * z.lengte / z.ver;
      float naast = length(vec3(los.x, max(los.y, 0.0) * 0.45, los.z));
      blijft = min(blijft, mix(0.14, 1.0, smoothstep(${RAND}, naast)));
    }
    if (kijkkorrel() > blijft) discard;
  }`;

/**
 * Alleen bij een deur: de gevel, de kap en de stijlen tussen jou en de camera. Ruimer dan op straat, want een klein rond gat in een muur
 * leest als een patrijspoort. Een vloer onder je borst blijft altijd liggen.
 */
export const GEVEL = `
  if (kijkAan.y > 0.01) {
    Zicht z = zichtNaar(${BORST});
    bool vloer = z.plek.y - z.lijn.y < -0.8 && abs(kijkkant().y) > 0.7;
    if (!vloer && z.ver < z.lengte - ${VLAK_VOOR}) {
      float naast = length(z.naast) * z.lengte / max(z.ver, 0.05) / (2.6 * kijkAan.y);
      if (kijkkorrel() > smoothstep(${RAND}, naast)) discard;
    }
  }`;

/**
 * In de trein: een kegel van de camera naar je lijf blijft vrij, en ook een staand vlak dat bijna tegen de camera zit. De vloer waar je
 * op staat ligt altijd buiten die kegel.
 */
export const TREIN = `
  if (kijkAan.z > 0.5) {
    Zicht z = zichtNaar(${MIDDEN});
    float deel = clamp(z.ver / z.lengte, 0.0, 1.0);
    float opLijf = z.plek.y - z.lijn.y;
    // Alles valt weg langs dezelfde zichtlijnen, zodat er geen rand van iets verderop blijft staan; vlak voor de camera iets ruimer.
    float dichtbij = 0.14 * max(0.0, 1.0 - 4.0 * deel);
    vec2 rand = vec2(length(z.naast.xz) / (dichtbij + 0.5 * deel), abs(z.naast.y) / (dichtbij + 0.96 * deel));
    float buiten = max(length(rand), step(z.lengte - 0.3, z.ver) * 2.0);
    vec3 kant = kijkkant();
    float staand = 1.0 - smoothstep(0.6, 0.8, abs(kant.y));
    #ifdef USE_COLOR
      // Een gele stang gaat over zijn hele hoogte weg: een halve stang lijkt afgezaagd. Gele randen op de treden blijven.
      if ((staand > 0.5 || opLijf > -0.6) && vColor.r > 0.5 && vColor.g > 0.25 && vColor.b < 0.12) {
        vec2 vlakHeen = normalize(z.lijn.xz);
        float vlakVer = dot(z.plek.xz, vlakHeen) / max(length(z.lijn.xz), 0.01);
        float vlakNaast = length(z.plek.xz - vlakHeen * dot(z.plek.xz, vlakHeen));
        if (vlakVer > 0.0 && vlakVer < 0.9 && vlakNaast < 0.14 * max(0.0, 1.0 - 4.0 * vlakVer) + 0.5 * vlakVer) discard;
      }
    #endif
    buiten = min(buiten, mix(2.0, length(z.plek) / 0.75, staand));
    #ifdef KIJKWAND
      // Een dwarse wand gaat in zijn geheel weg: een rond gat erin leest als een patrijspoort. Traptreden onder je blijven staan.
      bool dwars = abs(dot(kant.xz, normalize(z.heen.xz))) > 0.75;
      if (dwars && z.ver < z.lengte - 0.3 && opLijf > -0.75) discard;
    #endif
    #ifdef KIJKLAMP
      // Een lamp is fel: laat daar geen stralende rand van staan.
      buiten *= 0.35;
    #endif
    if (buiten < 0.95 + 0.05 * kijkkorrel()) discard;
  }`;
