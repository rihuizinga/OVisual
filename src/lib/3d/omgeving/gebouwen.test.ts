import { TilesRenderer } from '3d-tiles-renderer';
import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../spoor/spoorpad';
import { laadGebouwen } from './gebouwen';
import { naarStationsmeters } from './gebouwtegel';
import { isVak } from './vakken';

const MIDDEN = { lat: 52, lng: 4.36 };

function zetKlaar(spoorpunten: Punt[], vast = false) {
  const haalOp = vi.spyOn(TilesRenderer.prototype, 'update').mockImplementation(() => {});
  vi.spyOn(TilesRenderer.prototype, 'setResolutionFromRenderer').mockReturnValue(true);
  const toneel = {
    camera: new THREE.PerspectiveCamera(), renderer: { domElement: new EventTarget() }, vraagBeeld: vi.fn(),
  } as unknown as Parameters<typeof laadGebouwen>[0]['toneel'];
  const gebouwen = laadGebouwen({
    midden: MIDDEN, luchtfoto: new THREE.Texture(), spoorpunten: () => spoorpunten, vast, perrons: [], toneel,
  });
  return { haalOp, gebouwen };
}

/** Een driehoek van twintig meter om een plek, vastgezet op de aardbol zoals het Kadaster dat doet. */
function tegelRond({ lat, lng }: Coordinaat, tegels: TilesRenderer) {
  const [breedte, lengte] = [THREE.MathUtils.degToRad(lat), THREE.MathUtils.degToRad(lng)];
  const vorm = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute([-10, -10, 5, 10, -10, 5, 0, 10, 5], 3))
    .setAttribute('_feature_id_0', new THREE.Float32BufferAttribute([0, 0, 0], 1));
  const tegel = new THREE.Mesh(vorm);
  tegels.ellipsoid.getEastNorthUpFrame(breedte, lengte, 0, tegel.matrix);
  tegel.matrixAutoUpdate = false;
  return new THREE.Group().add(tegel);
}

const zichtbaar = (scene: THREE.Object3D) => {
  const uit: boolean[] = [];
  scene.traverse((deel) => isVak(deel) && uit.push(((deel as THREE.Mesh).material as THREE.Material).visible));
  return uit;
};

test('een laatste beeld na het opruimen haalt geen gebouwen meer op', () => {
  const { haalOp, gebouwen } = zetKlaar([]);
  gebouwen.ververs();
  expect(haalOp).toHaveBeenCalledTimes(1);
  gebouwen.opruimen();
  gebouwen.ververs();
  expect(haalOp).toHaveBeenCalledTimes(1);
});

function maakLader(gebouwen: ReturnType<typeof laadGebouwen>) {
  gebouwen.toonHal(false);
  return (plek: Coordinaat) => {
    const scene = tegelRond(plek, gebouwen.tegels);
    gebouwen.tegels.dispatchEvent({ type: 'load-model', scene } as unknown as Parameters<TilesRenderer['dispatchEvent']>[0]);
    return zichtbaar(scene);
  };
}

test('voor een rijdende trein schuift het vrije spoor mee met het middelpunt', () => {
  const { gebouwen } = zetKlaar([[0, 0]]);
  const laad = maakLader(gebouwen);
  expect(laad(MIDDEN)).toEqual([false]);
  // Van Delft naar Rotterdam verschuift het middelpunt een paar keer.
  for (const verderop of [{ lat: 51.99, lng: 4.376 }, { lat: 51.96, lng: 4.4 }, { lat: 51.93, lng: 4.45 }]) {
    gebouwen.verplaats(verderop, new THREE.Texture());
    expect(laad(verderop)).toEqual([false]);
    expect(laad(MIDDEN)).toEqual([true]);
  }
  gebouwen.opruimen();
});

test('het gebouw dat een station zelf tekent blijft weg, ook als het middelpunt is opgeschoven', () => {
  const { gebouwen } = zetKlaar([[0, 0]], true);
  const laad = maakLader(gebouwen);
  const buurman = { lat: 52.001, lng: 4.36 };
  expect(laad(MIDDEN)).toEqual([false]);
  expect(laad(buurman)).toEqual([true]);
  const verderop = { lat: 52, lng: 4.376 };
  gebouwen.verplaats(verderop, new THREE.Texture());
  expect(laad(MIDDEN)).toEqual([false]);
  expect(laad(verderop)).toEqual([true]);
  gebouwen.opruimen();
});

test('het gebouw van het station blijft ook weg als de tegel al in beeld hangt en andere kleuren krijgt', () => {
  const { gebouwen } = zetKlaar([[0, 0]], true);
  const wereldNaarStation = new THREE.Matrix4().makeRotationX(0.7).setPosition(5, -4_000_000, 900);
  const [wereld, groep] = [new THREE.Group(), gebouwen.tegels.group];
  const deel = new THREE.Object3D();
  deel.position.set(3, 4, 5);
  deel.updateMatrixWorld();
  const los = naarStationsmeters(deel, groep, wereldNaarStation);
  groep.matrixAutoUpdate = false;
  groep.matrix.copy(wereldNaarStation);
  wereld.add(groep.add(deel));
  wereld.updateMatrixWorld(true);
  const hangend = naarStationsmeters(deel, groep, wereldNaarStation);
  hangend.elements.forEach((getal, i) => expect(getal).toBeCloseTo(los.elements[i]!, 3));
  gebouwen.opruimen();
});
