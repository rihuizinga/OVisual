import * as THREE from 'three';

const H = 0.5;

/** Halve maan met ribbels, liggend op tafel: dik in het midden en smal aan de punten. */
export function croissant(): THREE.BufferGeometry {
  const [lang, rond] = [15, 7];
  const [plek, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i <= lang; i++) {
    const t = i / lang;
    const hoek = (t - 0.5) * 2.5;
    const dik = 0.05 + 0.4 * Math.pow(Math.sin(t * Math.PI), 0.7) * (0.86 + 0.14 * Math.abs(Math.sin(t * Math.PI * 5)));
    const [mx, mz] = [(Math.sin(hoek) / Math.sin(1.25)) * 0.42, 0.55 * Math.cos(hoek) - 0.32];
    for (let j = 0; j <= rond; j++) {
      const om = (j / rond) * Math.PI * 2;
      const naarBuiten = Math.cos(om) * dik * 0.62;
      plek.push(mx + Math.sin(hoek) * naarBuiten * 0.55, Math.max(0, 0.42 + Math.sin(om) * dik * 1.25), mz + Math.cos(hoek) * naarBuiten);
      uv.push(t, 0.3 + 0.35 * Math.sin(om));
      if (i === lang || j === rond) continue;
      const a = i * (rond + 1) + j;
      index.push(a, a + rond + 1, a + 1, a + 1, a + rond + 1, a + rond + 2);
    }
  }
  return af(plek, uv, index);
}

/** Ring met glazuur bovenop en deeg eronder. */
export function donut(): THREE.BufferGeometry {
  const vorm = new THREE.TorusGeometry(0.31, 0.19, 7, 14).rotateX(-Math.PI / 2).scale(1, 2.6, 1).translate(0, H, 0);
  const [plek, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < plek.count; i++) {
    const y = plek.getY(i);
    // Bovenop is het plaatje glazuur met hagel, van opzij gezien loopt het over in deeg.
    uv.setXY(i, 0.04 + 0.92 * (plek.getX(i) + H), y > 0.5 ? 0.7 + 0.26 * plek.getZ(i) * 2 * 0.9 : 0.16 + y * 0.3);
  }
  return vorm;
}

/** Gevouwen driehoek van bladerdeeg, bol in het midden. */
export function flap(bodem: boolean): THREE.BufferGeometry {
  const hoeken = [[-H, H], [H, H], [0, -H]] as const;
  const [plek, uv, index]: [number[], number[], number[]] = [[], [], []];
  const punt = (x: number, y: number, z: number) => {
    plek.push(x, y, z);
    uv.push(0.04 + 0.92 * (x + H), 0.1 + 0.8 * Math.min(1, y * 0.5 + (H - z) * 0.5));
    return plek.length / 3 - 1;
  };
  const top = punt(0, 1, 0.12);
  const ring = [0.62, 0.94, 1].map((deel, laag) => hoeken.flatMap(([x, z], i) => {
    const [nx, nz] = hoeken[(i + 1) % 3]!;
    return [0, 1 / 3, 2 / 3].map((t) =>
      punt((x + (nx - x) * t) * deel, [0.86, 0.34, 0][laag]!, (z + (nz - z) * t - 0.12) * deel + 0.12));
  }));
  for (let i = 0; i < 9; i++) {
    const j = (i + 1) % 9;
    index.push(top, ring[0]![i]!, ring[0]![j]!);
    for (const laag of [0, 1]) {
      const [a, b, c, d] = [ring[laag]![i]!, ring[laag]![j]!, ring[laag + 1]![i]!, ring[laag + 1]![j]!];
      index.push(a, c, d, a, d, b);
    }
  }
  if (bodem) {
    // Eigen hoekpunten, anders lijkt de scherpe rand rond.
    const [onder, midden] = [ring[2]!.map((i) => punt(plek[i * 3]!, 0, plek[i * 3 + 2]!)), punt(0, 0, 0.12)];
    onder.forEach((hoek, i) => index.push(midden, onder[(i + 1) % 9]!, hoek));
  }
  return af(plek, uv, index);
}

function af(plek: number[], uv: number[], index: number[]) {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return vorm;
}
