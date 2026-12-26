/** Luchtfoto's hebben harde, blauwe schaduwen; dit maakt ze warmer en lichter in het donker. */
export const FOTOKLEUR = `
  vec3 fotokleur(vec3 kleur) {
    vec3 licht = pow(kleur, vec3(0.86)) * vec3(0.80, 0.76, 0.69);
    float grijs = dot(licht, vec3(0.3, 0.59, 0.11));
    return mix(vec3(grijs), licht, 1.06);
  }`;
