import * as THREE from 'three';
import { VLOER, type Vloersteen } from '../../materiaal';
import { VLOERFUNCTIES } from '../../materiaal/glsl/kies';
import { metBinnenlicht, type Lichtstand } from './binnenlicht';

interface Vloerstijl {
  /** Kleurt de steen; wit laat hem zoals hij in de gedeelde set is. */
  tint?: THREE.ColorRepresentation;
  /** 0 is net gelegd, 1 is een drukke stoep. */
  slijtage?: number;
  /** Onder 1 is de steen gladder dan buiten, omdat er elke dag wordt geschrobd. */
  ruw?: number;
  /** Zoveel keer groter liggen de stenen dan gewoon. */
  maat?: number;
  /** Alleen natuursteen: hoe sterk de ene plaat van de andere verschilt in licht en donker; 1 is gewoon. */
  verschil?: number;
  /** Laat de lichtlijnen boven het perron in de vloer zien. */
  spiegel?: boolean;
  /** Laat de glasgevels in de vloer van de hal spiegelen. */
  gevels?: boolean;
  /** Ligt net op een andere vloer, zoals een geleidelijn. */
  bovenop?: boolean;
  /** 0 is de steen zoals hij is; naar 1 toe verdwijnt het kleurverschil tussen de tegels. */
  egaal?: number;
  /** Losse stenen: daar blijft geen kauwgom op plakken. */
  zacht?: boolean;
}

/** In de gedeelde set zit de toon van een plaat natuursteen ook in `diep`: van 0,74 tot 1,26 keer het gemiddelde. Zo trekken we hem bij. */
const EFFENER = `
        if (vVerschil < 1.0) {
          float toon = mix(0.74, 1.26, clamp((vloer.diep - 0.5 * vloer.voeg) / 0.3, 0.0, 1.0));
          vloer.kleur *= mix(1.0, toon, vVerschil) / toon;
        }`;

/**
 * Vloer uit de gedeelde set (`src/lib/3d/materiaal`), maar dan onder het kunstlicht van het station. Het patroon volgt de
 * uv van het vlak, in meters: zo ligt het recht op de gevel en buigt het op een perron met het spoor mee.
 */
export function maakVloerstof(soort: Vloersteen, licht: Lichtstand, stijl: Vloerstijl = {}): THREE.MeshStandardMaterial {
  const { tint = '#ffffff', slijtage = 0.5, ruw = 1, maat = 1, verschil = 1, egaal = 0 } = stijl;
  const { spiegel = false, gevels = false, bovenop = false, zacht = false } = stijl;
  const materiaal = metBinnenlicht(
    new THREE.MeshStandardMaterial({
      color: tint,
      vertexColors: true,
      side: THREE.DoubleSide,
      polygonOffset: bovenop,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    licht,
    { spiegelvloer: spiegel, halspiegel: gevels },
  );
  const [verlicht, sleutel] = [materiaal.onBeforeCompile, materiaal.customProgramCacheKey()];
  materiaal.onBeforeCompile = (programma, tekenaar) => {
    verlicht.call(materiaal, programma, tekenaar);
    programma.uniforms.vSlijtage = { value: slijtage };
    programma.uniforms.vRuw = { value: ruw };
    programma.uniforms.vMaat = { value: maat };
    programma.uniforms.vVerschil = { value: verschil };
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float vMaat;\nvarying vec2 vVloer;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvVloer = uv / vMaat;');
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vVloer;\nuniform float vSlijtage, vRuw, vVerschil;\n${VLOERFUNCTIES}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 vloerPix = max(fwidth(vVloer), vec2(1e-5));
        Vloer vloer = kiesVloer(${VLOER[soort]}, vVloer, vloerPix);${EFFENER}
        slijt(vloer, vVloer, vloerPix, vSlijtage, ${!zacht}, false);
        diffuseColor.rgb *= mix(vloer.kleur, vec3(0.06) * (1.0 - 0.6 * vloer.voeg), ${egaal.toFixed(2)});`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vloer.ruw * vRuw, 0.08, 1.0);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * modelMatrix * vec4(vloer.helling.x, 0.0, vloer.helling.y, 0.0)).xyz);`,
      );
  };
  materiaal.customProgramCacheKey = () => `${sleutel}-vloer-${soort}-${egaal}`;
  return materiaal;
}
