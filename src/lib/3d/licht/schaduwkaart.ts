import * as THREE from 'three';

/**
 * Geeft de zon een zuinige schaduwkaart. Alleen de diepte telt mee, maar three.js bewaart er ook vier kleuren bij die niemand leest.
 * Hier is dat er één: 4 in plaats van 16 MB bij 2048 punten. De diepte is ingesteld zoals three.js dat zelf doet voor `PCFShadowMap`.
 * Stel eerst de maat en de camera in: die werkt three.js alleen bij als het de kaart zelf maakt.
 */
export function geefSchaduwkaart(schaduw: THREE.DirectionalLightShadow): void {
  const { x, y } = schaduw.mapSize;
  const diepte = new THREE.DepthTexture(x, y, THREE.UnsignedIntType);
  diepte.compareFunction = THREE.LessEqualCompare;
  diepte.minFilter = diepte.magFilter = THREE.LinearFilter;
  schaduw.map = new THREE.WebGLRenderTarget(x, y, { format: THREE.RedFormat, depthTexture: diepte });
  schaduw.camera.updateProjectionMatrix();
}
