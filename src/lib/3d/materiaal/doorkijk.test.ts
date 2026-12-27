import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { metDeurkijk, metDoorkijk, voegTreingatToe, zetDoorkijk, zetTreinkijk } from './doorkijk';

type Programma = Parameters<THREE.Material['onBeforeCompile']>[0];
const TEKENAAR = null as unknown as THREE.WebGLRenderer;

function vertaal(materiaal: THREE.MeshStandardMaterial) {
  const { fragmentShader, vertexShader } = THREE.ShaderLib.standard;
  const programma = { uniforms: {}, fragmentShader, vertexShader } as unknown as Programma;
  materiaal.onBeforeCompile(programma, TEKENAAR);
  return programma;
}

test('het materiaal houdt wat het al kon, en krijgt de doorkijk erbij', () => {
  const kaal = new THREE.MeshStandardMaterial();
  const eerder = vi.fn();
  kaal.onBeforeCompile = eerder;
  const { fragmentShader } = vertaal(metDoorkijk(kaal));
  expect(eerder).toHaveBeenCalledOnce();
  expect(fragmentShader).toContain('uniform vec3 kijkJij;');
  expect(fragmentShader).toContain('discard');
  // Gehele getallen zonder punt snapt de grafische kaart niet.
  expect(fragmentShader).not.toMatch(/smoothstep\(\d+,/);
});

test('alles kijkt naar dezelfde plek, en zonder jou in beeld gebeurt er niets', () => {
  const trein = { ...THREE.ShaderLib.basic, uniforms: {} } as unknown as Programma;
  voegTreingatToe(trein);
  const { kijkJij, kijkAan } = vertaal(metDoorkijk(new THREE.MeshStandardMaterial())).uniforms;
  expect(trein.uniforms.kijkJij).toBe(kijkJij);
  zetDoorkijk({ x: 3, y: 0, z: -4 });
  expect(kijkJij!.value).toMatchObject({ x: 3, z: -4 });
  expect(kijkAan!.value).toMatchObject({ x: 1, y: 0, z: 0 });
  zetDoorkijk(null);
  expect(kijkAan!.value).toMatchObject({ x: 0, y: 0, z: 0 });
});

test('straat en trein gaan los van elkaar aan en uit', () => {
  const { kijkJij, kijkAan } = vertaal(metDoorkijk(new THREE.MeshStandardMaterial())).uniforms;
  zetTreinkijk({ x: 7, y: 1, z: 2 });
  zetDoorkijk(null);
  expect(kijkAan!.value).toMatchObject({ x: 0, z: 1 });
  expect(kijkJij!.value).toMatchObject({ x: 7, y: 1, z: 2 });
  zetTreinkijk(null);
  expect(kijkAan!.value.z).toBe(0);
});

test('twee soorten materiaal delen niet per ongeluk hetzelfde programma', () => {
  const [gewoon, sneeuw] = [new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial()];
  sneeuw.customProgramCacheKey = () => 'sneeuw';
  expect(metDoorkijk(gewoon).customProgramCacheKey()).not.toBe(metDoorkijk(sneeuw).customProgramCacheKey());
});

test('een gevel valt alleen weg als je bij een deur bent', () => {
  const { uniforms, fragmentShader } = vertaal(metDeurkijk(new THREE.MeshStandardMaterial()));
  expect(fragmentShader).toContain('kijkAan.y > 0.01');
  zetDoorkijk({ x: 0, y: 0, z: 0 });
  expect(uniforms.kijkAan!.value.y).toBe(0);
  zetDoorkijk({ x: 0, y: 0, z: 0 }, 1);
  expect(uniforms.kijkAan!.value.y).toBe(1);
  zetDoorkijk(null);
  expect(uniforms.kijkAan!.value.y).toBe(0);
});
