import * as THREE from 'three';
import type { Plaats } from '../wereld/typen';
import { GEVEL, HOEKPUNT, STRAAT, TREIN, ZICHTLIJN } from './doorkijkvormen';

type Programma = Pick<THREE.WebGLProgramParametersWithUniforms, 'uniforms' | 'vertexShader' | 'fragmentShader'>;
type Plek = Readonly<Pick<Plaats, 'x' | 'y' | 'z'>>;

/** Waar je staat, en wat er nu weg mag vallen: dingen op straat, gevels (van 0 tot 1) en de trein. Alle materialen delen dit. */
const waarden = { kijkJij: { value: new THREE.Vector3() }, kijkAan: { value: new THREE.Vector3() } };

/**
 * Buiten: bomen en palen tussen de camera en jou worden doorzichtig. Elk beeld aanroepen, met null als je door je eigen ogen kijkt, zit
 * of vliegt. `bijDeur` loopt van 0 naar 1 als je door een deur gaat; dan vallen ook de gevel en de kap weg.
 */
export function zetDoorkijk(ik: Plek | null, bijDeur = 0) {
  if (ik) waarden.kijkJij.value.copy(ik);
  [waarden.kijkAan.value.x, waarden.kijkAan.value.y] = ik ? [1, bijDeur] : [0, 0];
}

/** In de trein: stoelen, palen en wanden tussen de camera en jou vallen weg. Null als je er niet loopt. */
export function zetTreinkijk(ik: Plek | null) {
  if (ik) waarden.kijkJij.value.copy(ik);
  waarden.kijkAan.value.z = ik ? 1 : 0;
}

function voegGatToe(programma: Programma, vorm: string) {
  Object.assign(programma.uniforms, waarden);
  programma.vertexShader = programma.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vDoorkijk;')
    .replace('#include <project_vertex>', HOEKPUNT);
  programma.fragmentShader = programma.fragmentShader
    .replace('#include <common>', `#include <common>\n${ZICHTLIJN}`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${vorm}`);
}

function metGat<T extends THREE.Material>(materiaal: T, naam: string, vorm: string): T {
  const [eerder, sleutel] = [materiaal.onBeforeCompile, materiaal.customProgramCacheKey()];
  materiaal.onBeforeCompile = (programma, tekenaar) => {
    eerder.call(materiaal, programma, tekenaar);
    voegGatToe(programma, vorm);
  };
  materiaal.customProgramCacheKey = () => `${naam} ${sleutel}`;
  return materiaal;
}

/** Voor smalle dingen op straat waar de camera niet omheen kan, zoals een boom of een lantaarn. De schaduw blijft gewoon liggen. */
export const metDoorkijk = <T extends THREE.Material>(materiaal: T): T => metGat(materiaal, 'doorkijk', STRAAT);

/** Een muur, kap of kozijn van een gebouw: die valt alleen weg als je door een deur loopt. */
export const metDeurkijk = <T extends THREE.Material>(materiaal: T): T => metGat(materiaal, 'deurkijk', GEVEL);

/** Een materiaal van de trein, dat zelf al buigt. Een dwarse wand verdwijnt helemaal, en een lamp ruimer dan de rest. */
export const voegTreingatToe = (programma: Programma, soort: 'WAND' | 'LAMP' | null = null) =>
  voegGatToe(programma, soort ? `#define KIJK${soort}\n${TREIN}` : TREIN);
