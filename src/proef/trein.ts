import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { zetGloed } from '@/lib/3d/licht/lampen';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { bouwSporen } from '@/lib/3d/spoor/bouwSporen';
import { maakMaterialen } from '@/lib/3d/spoor/materialen';
import { maakPadzoeker, padLengte, type Punt, type Spoorpad } from '@/lib/3d/spoor/spoorpad';
import { PERRON_Y } from '@/lib/3d/spoor/wereld';
import type { Ritscherm } from '@/lib/3d/trein/scherm/ritscherm';
import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import { laadTreinwereld } from '@/lib/3d/trein/voorwerk';

/**
 * /proef.html?stuk=trein&type=virm_4 (of `slt_4,slt_6`). Verder: `kant=-1`, `open=1`, `zon=-10` (graden), `rijdt=1`
 * en `van=langs,opzij,hoogte&naar=…` in meters vanaf de neus, gemeten boven het spoor.
 */
const vraag = new URLSearchParams(location.search);
/** Verzonnen rit, alleen om te zien of het scherm leesbaar is. */
const VOORBEELD: Ritscherm = {
  naar: 'Dordrecht', klok: '13:20', melding: null, via: [],
  volgende: { naam: 'Schiedam Centrum', tijd: '13:24', later: 3, spoor: '3', ander: false },
  daarna: [
    { naam: 'Rotterdam Centraal', tijd: '13:30', later: 2, spoor: '8', ander: true },
    { naam: 'Rotterdam Blaak', tijd: '13:36', later: 0, spoor: '2', ander: false },
    { naam: 'Dordrecht', tijd: '13:52', later: 0, spoor: '5', ander: false },
  ],
};
const getallen = (naam: string, anders: number[]) => vraag.get(naam)?.split(',').map(Number) ?? anders;

/** Bocht met een straal van 400 meter, krap voor een station. */
function bocht(): Spoorpad {
  const straal = 400;
  const punten = Array.from({ length: 101 }, (_, i): Punt => {
    const hoek = ((i - 50) * 5) / straal;
    return [straal * Math.sin(hoek), straal * (1 - Math.cos(hoek))];
  });
  const lengte = padLengte(punten);
  return { punten, lengte, stop: lengte / 2 };
}

function perron(trein: Treinwereld, kant: number): THREE.Mesh {
  const [plekken, index]: [number[], number[]] = [[], []];
  for (let i = 0; i <= 80; i++) {
    const langs = -20 + ((trein.lengte + 40) * i) / 80;
    for (const [opzij, hoogte] of [[1.62, -0.9], [1.62, 0.77], [9, 0.77]] as const) {
      const { x, y, z } = trein.naarWereld({ langs, opzij: kant * opzij, hoogte });
      plekken.push(x, y, z);
    }
    if (i < 80) for (const k of [i * 3, i * 3 + 1]) index.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  const vloer = new THREE.Mesh(vorm, new THREE.MeshStandardMaterial({ color: '#8d8a84', roughness: 0.95, side: THREE.DoubleSide }));
  vloer.receiveShadow = true;
  return vloer;
}

/** Trein met perron in een bocht; `window.proef` geeft de trein en de camera voor schermfoto's. */
export async function toon(canvas: HTMLCanvasElement) {
  const kant = Number(vraag.get('kant') ?? 1) as 1 | -1;
  const delen = (vraag.get('type') ?? 'virm_4').split(',').map((beeld) => ({ beeld, rijtuigen: Number(beeld.at(-1)) || 4 }));
  const trein = await laadTreinwereld({ delen, voorkant: 'links' } as unknown as Parameters<typeof laadTreinwereld>[0], { kant });
  if (!trein) throw new Error('Deze trein heeft geen tekening');
  const pad = bocht();
  let [langs, vorige] = [pad.stop + trein.lengte / 2, performance.now()];
  const rijdt = vraag.get('rijdt') === '1';
  const toneel = maakToneel(canvas, {
    beweegt: trein.beweegt,
    bijBeeld() {
      const nu = performance.now();
      const sec = Math.min(0.1, (nu - vorige) / 1000);
      vorige = nu;
      if (rijdt) trein.zetOp(maakPadzoeker(pad.punten), (langs += sec * 8));
      const { x, y, z } = toneel.camera.position;
      trein.ververs(sec, { x, y, z });
    },
  });
  toneel.zetOndergronds(true);
  if (rijdt) trein.zetOp(maakPadzoeker(pad.punten), langs);
  else trein.parkeer(pad, null);
  toneel.scene.add(trein.groep, perron(trein, kant), ...bouwSporen([pad.punten], maakMaterialen()));
  const gras = new THREE.MeshStandardMaterial({ color: '#77805f' });
  const grond = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), gras);
  grond.receiveShadow = true;
  toneel.scene.add(grond);

  const zetZon = (hoogte: number) => {
    const sfeer = bepaalSfeer({ hoogte, azimut: 160 }, null);
    toneel.zetHemel(sfeer);
    toneel.zetLicht(sfeer, false);
    zetGloed(trein.groep, sfeer.lampen);
  };
  const kijk = (van: number[], naar: number[]) => {
    const plek = ([l, opzij, hoogte]: number[]) => {
      const { x, y, z } = trein.naarWereld({ langs: l!, opzij: opzij! * kant, hoogte: hoogte! });
      return new THREE.Vector3(x, y, z);
    };
    toneel.belicht(plek(van));
    toneel.bediening.minDistance = 0.1;
    toneel.kijk(plek(van), plek(naar));
  };
  zetZon(Number(vraag.get('zon') ?? 30));
  trein.deuren.zet(Number(vraag.get('open') ?? 0));
  trein.zetScherm(VOORBEELD);
  kijk(getallen('van', [trein.lengte / 2 - 14, 8, PERRON_Y + 1.4]), getallen('naar', [trein.lengte / 2, 1, 2]));
  Object.assign(window, { proef: { trein, toneel, kijk, zetZon } });
}
