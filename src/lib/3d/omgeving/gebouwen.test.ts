import { TilesRenderer } from '3d-tiles-renderer';
import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { laadGebouwen } from './gebouwen';

test('een laatste beeld na het opruimen haalt geen gebouwen meer op', () => {
  const haalOp = vi.spyOn(TilesRenderer.prototype, 'update').mockImplementation(() => {});
  vi.spyOn(TilesRenderer.prototype, 'setResolutionFromRenderer').mockReturnValue(true);
  const toneel = {
    camera: new THREE.PerspectiveCamera(), renderer: { domElement: new EventTarget() }, vraagBeeld: vi.fn(),
  } as unknown as Parameters<typeof laadGebouwen>[0]['toneel'];
  const gebouwen = laadGebouwen({
    midden: { lat: 52, lng: 4.36 }, luchtfoto: new THREE.Texture(), spoorpunten: () => [], perrons: [], toneel,
  });
  gebouwen.ververs();
  expect(haalOp).toHaveBeenCalledTimes(1);
  gebouwen.opruimen();
  gebouwen.ververs();
  expect(haalOp).toHaveBeenCalledTimes(1);
});
