import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { metDeurkijk, metDoorkijk, zetDoorkijk } from './doorkijk';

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
  expect(fragmentShader).toContain('uniform vec4 doorkijk;');
  expect(fragmentShader).toContain('discard');
  // Gehele getallen zonder punt snapt de grafische kaart niet.
  expect(fragmentShader).not.toMatch(/smoothstep\(\d+,/);
});

test('alle materialen kijken naar dezelfde plek, en zonder jou in beeld gebeurt er niets', () => {
  const [a, b] = [1, 2].map(() => vertaal(metDoorkijk(new THREE.MeshStandardMaterial())).uniforms.doorkijk!);
  expect(a).toBe(b);
  zetDoorkijk({ x: 3, y: 0, z: -4 });
  expect(a!.value).toMatchObject({ x: 3, z: -4, w: 1 });
  zetDoorkijk(null);
  expect(a!.value.w).toBe(0);
});

test('twee soorten materiaal delen niet per ongeluk hetzelfde programma', () => {
  const [gewoon, sneeuw] = [new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial()];
  sneeuw.customProgramCacheKey = () => 'sneeuw';
  expect(metDoorkijk(gewoon).customProgramCacheKey()).not.toBe(metDoorkijk(sneeuw).customProgramCacheKey());
});

test('een gevel valt alleen weg als je bij een deur bent', () => {
  const { uniforms, fragmentShader } = vertaal(metDeurkijk(new THREE.MeshStandardMaterial()));
  expect(fragmentShader).toContain('doorkijk.w > 1.01');
  zetDoorkijk({ x: 0, y: 0, z: 0 });
  expect(uniforms.doorkijk!.value.w).toBe(1);
  zetDoorkijk({ x: 0, y: 0, z: 0 }, 1);
  expect(uniforms.doorkijk!.value.w).toBe(2);
  zetDoorkijk(null);
});
