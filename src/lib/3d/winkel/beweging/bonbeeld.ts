import * as THREE from 'three';
import { euro } from '@/lib/winkel/geld';
import type { Bon } from '@/lib/winkel/kassa';
import { bonregels } from '@/lib/winkel/scherm';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';
import { inWinkel } from '../indeling/stelsel';
import type { Indeling, Meubel } from '../indeling/typen';
import { vak } from '../product/pen';
import { GLEUF } from '../vorm/kassa';
import { schrijf } from '../vorm/vel';

const [B, H] = [160, 320];
/** Zo snel rolt het papier eruit, in meters per seconde. */
const PER_SEC = 0.16;
/** Hoe het papier hangt, van de gleuf naar het blad: hoogte en hoe ver naar voren. */
const BOCHT = [
  [0, 0], [0.004, 0.02], [0.003, 0.04], [-0.006, 0.059], [-0.022, 0.074], [-0.041, 0.083], [-0.06, 0.09], [-0.077, 0.1], [-0.084, 0.118],
] as const;
const STAPPEN = BOCHT.length - 1;
const LANG = 0.16;
const WIT = '#cfcfcb';

/** Zo ver langs de bocht, van 0 tot 1. */
function opBocht(deel: number): readonly [number, number] {
  const i = Math.min(STAPPEN - 1, Math.floor(deel * STAPPEN));
  const [[y0, z0], [y1, z1], rest] = [BOCHT[i]!, BOCHT[i + 1]!, deel * STAPPEN - i];
  return [y0 + (y1 - y0) * rest, z0 + (z1 - z0) * rest];
}

function tekenBon(stift: CanvasRenderingContext2D, naam: string, { producten, bedrag, nummer }: Bon) {
  const inkt = '#2a2d31';
  vak(stift, '#ffffff', 0, 0, B, H);
  schrijf(stift, naam, [10, 12, B - 20, 26], { kleur: inkt, dikte: 800 });
  schrijf(stift, `Bon ${String(nummer).padStart(4, '0')}`, [10, 42, B - 20, 14], { kleur: inkt, dikte: 600 });
  let y = 70;
  for (const { tekst, bedrag: prijs } of bonregels(producten, bedrag).slice(0, 6)) {
    schrijf(stift, tekst, [10, y, 94, 15], { kleur: inkt, dikte: 600, kant: 'left' });
    schrijf(stift, prijs, [108, y, B - 118, 15], { kleur: inkt, dikte: 600, kant: 'right' });
    y += 20;
  }
  vak(stift, inkt, 10, y + 2, B - 20, 2);
  schrijf(stift, 'Totaal', [10, y + 10, 70, 20], { kleur: inkt, dikte: 800, kant: 'left' });
  schrijf(stift, euro(bedrag.totaal), [80, y + 10, B - 90, 20], { kleur: inkt, dikte: 800, kant: 'right' });
  // Streepjes voor de scanner bij het poortje.
  for (let i = 0, x = 24; x < B - 26; i++, x += 3 + ((i * 7 + nummer) % 4) * 2) vak(stift, inkt, x, H - 62, 1 + ((i * 5 + nummer) % 3), 44);
}

/** Het papier uit elke zelfscankassa, in één tekening. Het rolt eruit na het betalen en blijft hangen tot iemand het pakt. */
export function maakBonbeeld({ meubels, zelfscan }: Indeling, staat: Winkelstaat, naam: string) {
  const kassas = zelfscan ? meubels.filter(({ soort }) => soort === 'zelfscan') : [];
  if (kassas.length === 0) return null;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [B, H];
  const kaart = new THREE.CanvasTexture(canvas);
  kaart.colorSpace = THREE.SRGBColorSpace;
  const vorm = new THREE.BufferGeometry();
  const plek = new THREE.Float32BufferAttribute(new Float32Array(kassas.length * (STAPPEN + 1) * 6), 3);
  vorm.setAttribute('position', plek);
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(kassas.flatMap(() =>
    BOCHT.flatMap((_, i) => [0, i / STAPPEN, 1, i / STAPPEN].map((deel, kant) => (kant % 2 ? 1 - deel : deel)))), 2));
  vorm.setIndex(kassas.flatMap((_, k) => Array.from({ length: STAPPEN }, (__, i) => {
    const a = (k * (STAPPEN + 1) + i) * 2;
    return [a, a + 2, a + 3, a, a + 3, a + 1];
  }).flat()));
  const mesh = new THREE.Mesh(vorm, new THREE.MeshBasicMaterial({ map: kaart, color: WIT, side: THREE.DoubleSide }));
  mesh.frustumCulled = mesh.visible = false;
  const uit = kassas.map(() => 0);

  /** `lang` meter papier is eruit; de rest zit nog opgevouwen in de gleuf. */
  function leg(meubel: Meubel, k: number, lang: number) {
    for (let i = 0; i <= STAPPEN; i++) {
      const [dy, dz] = opBocht(Math.max(0, (i / STAPPEN) * LANG - (LANG - lang)) / LANG);
      for (const kant of [0, 1]) {
        const [x, z] = inWinkel(meubel, (kant - 0.5) * GLEUF.breed, GLEUF.z + dz);
        plek.setXYZ((k * (STAPPEN + 1) + i) * 2 + kant, x, GLEUF.y + dy, z);
      }
    }
    plek.needsUpdate = true;
  }

  return {
    mesh,
    /** Geeft terug of er papier bewoog. */
    ververs(sec: number): boolean {
      let bewoog = false;
      kassas.forEach((meubel, k) => {
        const bon = staat.bonnen.hangt(staat.kassas[k]!.id);
        const nieuw = bon ? Math.min(LANG, uit[k]! + sec * PER_SEC) : 0;
        if (nieuw === uit[k]) return;
        if (bon && uit[k] === 0) {
          tekenBon(canvas.getContext('2d')!, naam, bon);
          kaart.needsUpdate = true;
        }
        uit[k] = nieuw;
        leg(meubel, k, nieuw);
        bewoog = true;
      });
      mesh.visible = uit.some((lang) => lang > 0);
      return bewoog;
    },
  };
}
