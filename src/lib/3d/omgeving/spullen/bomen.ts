import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import { BOOM_M, bouwBoom, bouwPlatteBoom, bouwVerreBoom } from './boom';
import { maakKroonbeeld, SCHORS_DEEL } from './kroonbeeld';
import type { Ding } from './plaats';
import { bladIn } from './seizoen';
import { SNEEUW } from '../sneeuw';
import { metDoorkijk } from '../../materiaal/doorkijk';
import { stuurBij } from '../../materiaal/stuurBij';
import { isZuinig } from '../../licht/zuinig';
import { maakBoomrijen } from './boomrijen';

/** Vaste schijnbaar willekeurige waarde per plek, zodat een boom er na elk bezoek hetzelfde uitziet. */
const loot = ({ x, z }: Plaats, keer: number) => Math.abs((Math.sin(x * 12.9898 + z * 78.233 + keer * 37.719) * 43758.5453) % 1);

function maakMateriaal(maand: number): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({
    map: maakKroonbeeld(bladIn(maand)), alphaTest: 0.4, roughness: 0.95, side: THREE.DoubleSide,
  });
  // Een vel dat je bijna van opzij ziet, wordt een streep in de lucht; dan liever niets.
  // De normalen staan al goed voor een ronde kroon; omdraaien aan de achterkant maakt de helft van de vellen zwart.
  materiaal.onBeforeCompile = (vorm) => {
    vorm.uniforms.sneeuw = SNEEUW;
    vorm.fragmentShader = vorm.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float sneeuw;')
      .replace('#include <alphatest_fragment>', `
        vec3 vel = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        if (vMapUv.x > ${SCHORS_DEEL} && abs(dot(vel, normalize(vViewPosition))) < 0.2) discard;
        #include <alphatest_fragment>
        // Sneeuw blijft liggen op wat naar boven wijst; op de stam alleen een beetje.
        float omhoog = dot(normalize(vNormal), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float wit = vMapUv.x > ${SCHORS_DEEL} ? smoothstep(-0.1, 0.9, omhoog) * 0.75 : smoothstep(0.1, 0.7, omhoog);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.83, 0.88), sneeuw * wit);`)
      // Tussen twijgen valt overal licht door; zonder dit is de onderkant van de kroon zwart.
      .replace('#include <normal_fragment_begin>', `
        vec3 normal = normalize(normalize(vNormal) + 0.5 * (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        vec3 nonPerturbedNormal = normal;`);
  };
  return metDoorkijk(materiaal);
}

/** Een straatboom krijgt weinig grond en blijft kleiner dan een boom in het gras. */
const hoogteVan = (boom: Ding) => (boom.jong ? 4.6 + loot(boom, 1) * 1.6 : boom.hard ? 7 + loot(boom, 1) * 3 : 8.5 + loot(boom, 1) * 5.5);

/** Hoe groot een boom is en hoe hij gedraaid staat; steeds hetzelfde op dezelfde plek. */
export const boomstand = (boom: Ding) => ({ maat: hoogteVan(boom) / BOOM_M, draai: loot(boom, 2) * Math.PI * 2 });
/** Het zaad van de boom die overal staat. */
export const BOOMZAAD = 3;

/** Alle bomen in drie tekenopdrachten: vol, eenvoudig en plat. */
export function maakBomen(bomen: readonly Ding[], maand: number) {
  const materiaal = maakMateriaal(maand);
  const zuinig = isZuinig();
  const reeksen = [bouwBoom(BOOMZAAD), bouwVerreBoom(), bouwPlatteBoom()].map((vorm) => {
    const reeks = new THREE.InstancedMesh(vorm, materiaal, bomen.length);
    reeks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    reeks.count = 0;
    // De bomen staan rondom je; een blok om alles heen valt altijd in beeld.
    reeks.frustumCulled = false;
    return reeks;
  });
  reeksen[0]!.castShadow = true;
  reeksen[1]!.castShadow = !zuinig;
  const vul = maakBoomrijen(
    bomen.map(boom => ({ x: boom.x, y: boom.y, z: boom.z, ...boomstand(boom) })),
    reeksen.map(reeks => reeks.instanceMatrix.array as Float32Array), zuinig,
  );
  return {
    groep: new THREE.Group().add(...reeksen),
    ververs(ik: Plaats) {
      const rijen = vul(ik);
      if (!rijen) return;
      for (let i = 0; i < rijen.length; i++) {
        const reeks = reeksen[i]!;
        const rij = rijen[i]!;
        reeks.count = rij.aantal;
        if (rij.gewijzigd) stuurBij(reeks);
      }
    },
    opruimen() {
      for (const reeks of reeksen) {
        reeks.geometry.dispose();
        reeks.dispose();
      }
      materiaal.map!.dispose();
      materiaal.dispose();
    },
  };
}
