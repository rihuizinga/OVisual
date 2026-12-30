import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import { BOOM_M, bouwBoom, bouwPlatteBoom, bouwVerreBoom } from './boom';
import { maakKroonbeeld, SCHORS_DEEL } from './kroonbeeld';
import type { Ding } from './plaats';
import { bladIn } from './seizoen';
import { SNEEUW } from '../sneeuw';
import { metDoorkijk } from '../../materiaal/doorkijk';
import { stuurBij } from '../../materiaal/stuurBij';

/** Tot hier de volle boom, daarna een eenvoudige, en nog verder een plat beeld dat naar je toe draait. */
const VOL_M = 45;
const EENVOUDIG_M = 130;
/** Vanuit de lucht zou je zien dat een boom plat is. */
const IN_DE_LUCHT_M = 25;
const MERKBAAR_M = 3;
/** Platte bomen staan zo ver weg dat je ze pas na zo'n eind anders ziet; ze zijn met de meeste, dus dat scheelt veel. */
const PLAT_MERKBAAR_M = 15;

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
  const reeksen = [bouwBoom(BOOMZAAD), bouwVerreBoom(), bouwPlatteBoom()].map((vorm) => {
    const reeks = new THREE.InstancedMesh(vorm, materiaal, bomen.length);
    reeks.count = 0;
    // De bomen staan rondom je; een blok om alles heen valt altijd in beeld.
    reeks.frustumCulled = false;
    return reeks;
  });
  reeksen[0]!.castShadow = reeksen[1]!.castShadow = true;
  const maten = bomen.map((boom) => ({ boom, ...boomstand(boom) }));
  const [stand, op, as, plek, grootte] =
    [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3()];
  let [vorige, platVorige]: [Plaats | null, Plaats | null] = [null, null];
  const isPlat = new Uint8Array(bomen.length);
  const dichterbij = (a: Plaats, b: Plaats, m: number) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < m;
  return {
    groep: new THREE.Group().add(...reeksen),
    ververs(ik: Plaats) {
      if (vorige && dichterbij(ik, vorige, MERKBAAR_M)) return;
      vorige = { ...ik };
      const ookPlat = !platVorige || !dichterbij(ik, platVorige, PLAT_MERKBAAR_M);
      if (ookPlat) platVorige = { ...ik };
      const aantal = [0, 0, 0];
      for (const [i, { boom, maat, draai }] of maten.entries()) {
        // Een boom wisselt alleen van plat naar rond als ook de platte rij meedoet; anders staat hij er even dubbel of niet.
        if (!ookPlat && isPlat[i]) continue;
        const ver = Math.hypot(boom.x - ik.x, ik.y, boom.z - ik.z);
        const soort = ver < VOL_M ? 0 : ver < EENVOUDIG_M || ik.y > IN_DE_LUCHT_M || !ookPlat ? 1 : 2;
        isPlat[i] = Number(soort === 2);
        op.setFromAxisAngle(as, soort === 2 ? Math.atan2(ik.x - boom.x, ik.z - boom.z) : draai);
        stand.compose(plek.set(boom.x, boom.y, boom.z), op, grootte.set(maat, maat, maat));
        reeksen[soort]!.setMatrixAt(aantal[soort]!++, stand);
      }
      reeksen.forEach((reeks, i) => {
        if (i === 2 && !ookPlat) return;
        reeks.count = aantal[i]!;
        stuurBij(reeks);
      });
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
