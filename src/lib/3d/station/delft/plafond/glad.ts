import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { metBinnenlicht, type Lichtstand } from '../../basis/binnenlicht';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { glad, Oppervlak } from '../../basis/oppervlak';
import { doorsnede } from '../../basis/stelsel';
import { draaivorm, verf } from '../../basis/vormen';
import { HAL, HALDAK_Y } from '../plan';
import { binnenDakraam, binnenLatten, cirkel, DAKRAAM, gewelfhoogte, VAN_BUITEN_M } from './vorm';

const VAK_M = 0.8;
const WIT = { kleur: '#f2f4f5', ruw: 0.6 };

/** Boven nul is hier geen glad gewelf. */
const open = (v: number, u: number) => Math.max(binnenLatten(v, u), binnenDakraam(v, u));

function gladvorm(): THREE.BufferGeometry {
  const vlak = new Oppervlak();
  const [begin, eind] = [Math.min(...HAL.map(([, u]) => u)) + 0.05, Math.max(...HAL.map(([, u]) => u)) - 0.05];
  const rijen = Math.ceil((eind - begin) / VAK_M);
  const rij = (j: number) => {
    const u = begin + ((eind - begin) * j) / rijen;
    const [van, tot] = doorsnede(HAL, u) ?? [0, 0];
    const vakken = Math.ceil(50 / VAK_M);
    return Array.from({ length: vakken + 1 }, (_, i): Punt => [van + ((tot - van) * i) / vakken, u]);
  };
  for (let j = 0; j < rijen; j++) {
    const [a, b] = [rij(j), rij(j + 1)];
    for (let i = 1; i < a.length; i++) {
      const hoeken = [a[i - 1]!, a[i]!, b[i]!, b[i - 1]!] as const;
      if (hoeken.every(([v, u]) => open(v, u) > 0)) continue;
      const punt = ([v, u]: Punt) => [v, gewelfhoogte(v, u), u] as const;
      const rand = ([v, u]: Punt): Punt => [open(v, u), 0];
      vlak.vierhoek(
        [punt(hoeken[0]), punt(hoeken[1]), punt(hoeken[2]), punt(hoeken[3])],
        [rand(hoeken[0]), rand(hoeken[1]), rand(hoeken[2]), rand(hoeken[3])],
      );
    }
  }
  return vlak.bouw();
}

/** De rand loopt in een vloeiende lijn: elk beeldpunt kijkt zelf of het aan de gladde kant ligt. */
function gladstof(licht: Lichtstand) {
  const stof = metBinnenlicht(new THREE.MeshStandardMaterial({ color: WIT.kleur, roughness: WIT.ruw, side: THREE.DoubleSide }), licht);
  const [verlicht, sleutel] = [stof.onBeforeCompile, stof.customProgramCacheKey()];
  stof.onBeforeCompile = (programma, tekenaar) => {
    verlicht.call(stof, programma, tekenaar);
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vOpen;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvOpen = uv.x;');
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vOpen;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vOpen > 0.0) discard;');
  };
  stof.customProgramCacheKey = () => `${sleutel}-glad`;
  return stof;
}

export function bouwGladGewelf(plaats: Bouwplaats) {
  const gewelf = new THREE.Mesh(gladvorm(), gladstof(plaats.materialen.licht));
  plaats.bewegers.push({ laag: 'boven', groep: gewelf, vanBuiten: VAN_BUITEN_M, ververs: () => {} });
}

/** Gladde lichtgrijze ring in het vlak van de latten. */
function dakraamrand({ v, u, r, rand }: typeof DAKRAAM): THREE.BufferGeometry {
  const vlak = new Oppervlak();
  const [binnen, midden, buiten] = [r, (r + rand) / 2, rand + 0.08].map((straal) => cirkel(v, u, straal, 48));
  const op = (punt: Punt, zak: number) => [punt[0], gewelfhoogte(...punt) - zak, punt[1]] as const;
  for (let i = 0; i < 48; i++) {
    const k = (i + 1) % 48;
    for (const [a, za, b, zb] of [[binnen!, -0.25, midden!, 0.07], [midden!, 0.07, buiten!, -0.03]] as const) {
      vlak.vierhoek([op(a[i]!, za), op(a[k]!, za), op(b[k]!, zb), op(b[i]!, zb)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
  return glad(vlak.bouw());
}

/** Rond dakraam: een vlakke ring in het plafond en daarboven een lichte koker, met echte lucht erachter. */
export function bouwDakraam(plaats: Bouwplaats) {
  const { v, u, r, top } = DAKRAAM;
  const laag = Math.min(...cirkel(v, u, r).map((punt) => gewelfhoogte(...punt)));
  plaats.lak(
    verf(dakraamrand(DAKRAAM), { kleur: '#dcdcd8', ruw: 0.45 }),
    draaivorm([[r + 0.02, laag], [r + 0.02, top]], [v, 0, u], { kleur: '#f4f7fa', ruw: 0.6, gloed: 0.1 }, 40),
  );
  // Buiten steekt de rand boven het dak uit.
  const opstand = [[r + 0.3, HALDAK_Y], [r + 0.3, top + 0.06], [r - 0.05, top + 0.06]] as const;
  plaats.lak(draaivorm(opstand, [v, 0, u], { kleur: '#8f9594', ruw: 0.5, metaal: 0.4 }, 40));
  plaats.vlak('glas').vlak(cirkel(v, u, r), top);
}
