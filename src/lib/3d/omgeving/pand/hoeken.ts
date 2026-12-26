import type * as THREE from 'three';

/** Een aangeklede tegel heeft geen lijst met hoeken: ze staan al op volgorde, drie per driehoek. */
export const aantalHoeken = ({ index, attributes }: THREE.BufferGeometry) => index?.count ?? attributes['position']!.count;
export const hoekVan = ({ index }: THREE.BufferGeometry, i: number) => index?.getX(i) ?? i;
