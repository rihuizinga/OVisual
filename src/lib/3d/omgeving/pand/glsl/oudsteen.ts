/**
 * Metselwerk van voor 1920. Tot ongeveer 1850 waren stenen dun en ongelijk, om en om een laag strekken en een laag koppen.
 * Daarna werden ze dikker en strakker.
 */
export const OUDSTEEN = `
  vec3 oudMetselwerk(vec3 kleur, vec2 p, bool handwerk, float pix) {
    float dik = handwerk ? 0.052 : 0.063;
    float laag = floor(p.y / dik);
    // Een laag koppen heeft twee keer zo smalle stenen, en ligt een kwart steen verschoven.
    float kop = handwerk ? mod(laag, 2.0) : 0.0;
    vec2 maat = vec2(kop > 0.5 ? 0.105 : 0.21, dik);
    float schuif = handwerk ? (kop > 0.5 ? 0.0525 : 0.105 * step(1.5, mod(laag, 4.0))) : 0.105 * mod(laag, 2.0);
    vec2 s = vec2(p.x + schuif, p.y);
    vec2 cel = floor(s / maat);
    float voeg = 1.0 - dek(blok(fract(s / maat) * maat, maat * 0.5, maat * 0.5 - 0.0055), pix);
    float nabij = 1.0 - smoothstep(0.016, 0.045, pix);
    float n = hash(cel + HUIS), n2 = hash(cel * 1.3 + 7.0);
    vec3 steen = kleur * ((handwerk ? 0.68 : 0.82) + (handwerk ? 0.60 : 0.34) * n);
    // Hier en daar een hard gebakken, bijna paarse steen, of juist een gele.
    steen = mix(steen, kleur * vec3(0.55, 0.52, 0.60), step(0.90, n2) * (handwerk ? 0.8 : 0.35));
    steen = mix(steen, kleur * vec3(1.25, 1.22, 1.05), step(n2, 0.08) * 0.6);
    vec3 voegkleur = mix(kleur, vec3(0.42, 0.40, 0.36), 0.6);
    float vlek = mix(ruis(p * vec2(1.3, 2.6) + HUIS), 0.5, smoothstep(0.1, 0.5, pix));
    vec3 veraf = mix(kleur * 0.97, voegkleur, 0.24) * (0.88 + 0.24 * vlek);
    return mix(veraf, mix(steen, voegkleur, voeg * 0.75), nabij);
  }`;
