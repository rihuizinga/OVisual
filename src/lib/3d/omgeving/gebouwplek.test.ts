import { WGS84_ELLIPSOID } from '3d-tiles-renderer/three';
import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakProjectie } from '../spoor/wereld';
import { naarStation } from './gebouwen';

test('een gebouw staat ook kilometers van het station precies op zijn plek langs de straat', () => {
  const station = { lat: 52.0067, lng: 4.3564 };
  const matrix = naarStation({ ellipsoid: WGS84_ELLIPSOID }, station);
  for (const [lat, lng] of [[52.0067, 4.3564], [52.03, 4.33], [51.968, 4.36], [52.01, 4.405]] as const) {
    const plek = new THREE.Vector3();
    WGS84_ELLIPSOID.getCartographicToPosition(THREE.MathUtils.degToRad(lat), THREE.MathUtils.degToRad(lng), 0, plek).applyMatrix4(matrix);
    const [x, z] = maakProjectie(station)([lat, lng]);
    // Wat er overblijft komt doordat de kaart plat is: hooguit een meter in de verste hoek van de stad, en bij het centrum niets.
    expect(Math.hypot(plek.x - x, plek.z - z), `${lat}, ${lng}`).toBeLessThan(1.2);
  }
});
