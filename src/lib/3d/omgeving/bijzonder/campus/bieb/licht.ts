/** Coördinaten in meters, ten opzichte van het hart van de kegel. */
export const ZAAL = `
  varying vec3 vZaal;
  uniform sampler2D lichtkaart;

  float bundel(float afstand, float breedte) {
    float x = afstand / breedte;
    return 1.0 / (1.0 + x * x);
  }

  void zaallicht(float s, inout vec3 kleur, inout float spiegel, inout vec3 gloei) {
    vec2 p = vZaal.xz;
    float h = vZaal.y, r = length(p);
    float dag = 1.0 - clamp(lampen, 0.0, 1.0);
    vec3 kaart = texture2D(lichtkaart, p / 80.0 + 0.5).rgb;
    float hal = 1.0 - smoothstep(5.8, 7.6, h);
    float noord = abs(p.y + 24.54 + 0.598 * p.x) * 0.86;
    float gevel = bundel(noord, 5.2) + 0.62 * bundel(p.y - 26.0, 4.0);
    float ring = bundel(r - 13.1, 2.45);
    float schacht = bundel(r, 2.6 + 0.075 * h) * (0.19 + h * 0.013);
    float inKegel = smoothstep(6.6, 7.65, h) * (1.0 - smoothstep(10.0, 12.5, r));
    float hemel = mix(0.65 * gevel + 0.36 * ring, 0.0, inKegel) + schacht;
    float tafel = mix(kaart.b * hal, bundel(r - (4.65 - h * 0.1), 1.15), inKegel);
    float kast = bundel(p.x - 17.45, 1.55);
    float warm = 0.24 + 0.28 * tafel + 0.24 * kast + kaart.g * 0.12 * hal;
    vec3 ivoor = vec3(1.0, 0.84, 0.66);
    vec3 koel = vec3(0.81, 0.92, 1.0);
    vec3 licht = ivoor * warm * (1.0 - 0.24 * dag) + koel * dag * (0.09 + 0.65 * hemel);
    float schaduw = 1.0 - 0.82 * kaart.r * (1.0 - smoothstep(2.72, 3.32, h));
    if (s > 21.5 && s < 22.5) {
      // De onderkant van de kegel schermt de hal af. Glans volgt het daklicht.
      schaduw *= 0.73 + 0.27 * smoothstep(6.0, 13.0, r);
      gloei += koel * dag * (0.043 * bundel(r - 13.1, 0.56) + 0.022 * gevel);
    } else if (s > 23.5 && s < 24.5) {
      licht += ivoor * kaart.g * (0.66 - 0.22 * dag);
    } else if (s > 31.5 && s < 32.5) {
      // Mat dakglas: demp ook het invallende licht, anders verbleekt de rand van de kegel.
      kleur *= 0.09 + 0.34 * dag;
      licht *= 0.48;
      spiegel = 0.06;
      gloei += koel * (0.04 + 0.29 * dag);
    } else if (s > 24.5 && s < 25.5) {
      // De hemel achter het glas wordt donkerblauw als de buitenverlichting aangaat.
      kleur *= mix(vec3(0.09, 0.16, 0.26), vec3(1.0), dag);
      licht += koel * (0.12 + 0.59 * dag);
      spiegel = 0.23;
    } else if (s > 34.5) {
      // Geweven stof: fijne draden om en om, met wat meer licht op de bovenkant van een kussen.
      vec2 draad = vVak.xy * 420.0;
      float dichtbij = 1.0 - smoothstep(0.001, 0.006, max(fwidth(vVak.x), fwidth(vVak.y)));
      kleur *= 1.0 + 0.16 * sin(draad.x) * sin(draad.y) * dichtbij + 0.12 * (ruisig(vVak.xy * 9.0) - 0.5);
      licht *= 0.8 + 0.24 * vOp;
    } else if (s > 33.5) {
      // De witte mantel vangt bovenaan strijklicht uit de ring in het dak.
      float onderDak = 9.9 + 0.152 * (p.x * 0.9973 + p.y * 0.0729) - h;
      licht += koel * (0.08 + dag * (0.09 + 0.28 * bundel(onderDak, 1.3)));
      kleur *= 0.81 + 0.035 * ruisig(vec2(p.x + p.y, h) * 1.4);
    } else if (s > 32.5) {
      gloei += vec3(0.82, 0.44, 0.14);
    } else if (s > 27.5 && s < 28.5) {
      vec2 q = vec2(p.x + p.y * 0.63, h);
      kleur *= 0.9 + 0.14 * ruisig(q * 2.4) + 0.065 * ruisig(q * 31.0);
      kleur *= 1.0 - 0.13 * roede(mod(h + 0.01, 1.2), 0.02, 0.02);
      spiegel = 0.04;
    } else if (s > 28.5 && s < 29.5) {
      float nerf = ruisig(p * vec2(1.5, 23.0) + 0.8 * ruisig(p * 2.0));
      kleur *= 0.86 + 0.28 * nerf;
      spiegel = 0.19;
    } else if (s > 29.5 && s < 30.5) {
      spiegel = 0.36;
      licht += ivoor * 0.16 * kaart.g;
    } else if (s > 30.5 && s < 31.5) {
      gloei += ivoor * (0.85 + 0.45 * lampen);
    }
    // Ronde vormen krijgen diepte doordat de onderkant minder licht vangt.
    if (s < 0.5) licht *= 0.86 + 0.14 * vOp;
    kleur *= schaduw;
    gloei += kleur * licht;
  }`;
