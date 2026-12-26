import * as THREE from 'three';
import { laatTekeningLos } from '../../licht/zuinig';
import type { Treinplan } from '../plan/typen';
import type { Romp } from '../treinGeometrie';
import { maakCanvas } from '../treinTextuur';
import { PIXELS_PER_METER } from '../treinvorm';
import type { Bouwer, Kleur } from '../vorm/bouwer';
import type { Punt } from './randlijnen';
import type { Teken, Tekensoort } from './tekens';

/** Een vak van 256 punten voor hooguit een halve meter; het logo krijgt er twee naast elkaar. */
const VAK = 256;
const BLAD = [4 * VAK, 2 * VAK] as const;
/** Zoveel van het vak vult een teken in de hoogte. */
const GEVULD = 0.78;
const VAKKEN: Record<Tekensoort, readonly [x: number, y: number, breed: number]> = {
  logo: [0, 0, 2], een: [2, 0, 1], twee: [3, 0, 1], nietroken: [0, 1, 1], fiets: [1, 1, 1], rolstoel: [2, 1, 1],
};
/** Zo ver ligt een sticker voor de lak. */
const DIKTE = 0.006;
/** Even donker als de lak eromheen; zie `LAK` in het materiaal. */
const LAKTINT = 0.62;

type Stift = CanvasRenderingContext2D;

function pad(stift: Stift, punten: readonly Punt[]) {
  punten.forEach(([x, y], i) => (i ? stift.lineTo(x, y) : stift.moveTo(x, y)));
}

function cijfer(stift: Stift, tekst: string) {
  stift.font = `700 ${VAK * 1.12}px "Atkinson Hyperlegible Next Variable", Arial, sans-serif`;
  stift.textAlign = 'center';
  stift.textBaseline = 'alphabetic';
  stift.fillText(tekst, 0, (VAK * GEVULD) / 2);
}

function cirkel(stift: Stift, x: number, y: number, straal: number) {
  stift.moveTo(x + straal, y);
  stift.arc(x, y, straal, 0, 7);
}

/** Eigen, eenvoudige plaatjes; de herkenbare vorm volstaat. Midden op nul. */
const TEKENAARS: Record<Tekensoort, (stift: Stift) => void> = {
  logo(stift) {
    // Twee gelijke pijlen, de ene een halve slag gedraaid ten opzichte van de andere.
    [stift.lineWidth, stift.lineCap, stift.lineJoin, stift.miterLimit] = [30, 'butt', 'miter', 6];
    for (const kant of [1, -1]) {
      stift.beginPath();
      stift.moveTo(kant * -112, kant * 85);
      stift.quadraticCurveTo(kant * -140, kant * 85, kant * -160, kant * 56);
      stift.lineTo(kant * -202, 0);
      stift.lineTo(kant * -160, kant * -56);
      stift.quadraticCurveTo(kant * -140, kant * -85, kant * -112, kant * -85);
      stift.lineTo(kant * -46, kant * -85);
      stift.bezierCurveTo(kant * 14, kant * -85, kant * 10, kant * -2, kant * 72, kant * -2);
      stift.lineTo(kant * 178, kant * -2);
      stift.stroke();
    }
  },
  een: (stift) => cijfer(stift, '1'),
  twee: (stift) => cijfer(stift, '2'),
  nietroken(stift) {
    stift.fillStyle = '#eef0f2';
    stift.beginPath();
    stift.roundRect(-98, -98, 196, 196, 18);
    stift.fill();
    stift.fillStyle = '#20262e';
    stift.fillRect(-58, -9, 84, 20);
    stift.fillRect(34, -9, 16, 20);
    stift.strokeStyle = '#c01822';
    stift.lineWidth = 17;
    stift.beginPath();
    cirkel(stift, 0, 0, 74);
    stift.moveTo(-52, -52);
    stift.lineTo(52, 52);
    stift.stroke();
  },
  fiets(stift) {
    stift.beginPath();
    cirkel(stift, -64, 34, 42);
    cirkel(stift, 64, 34, 42);
    pad(stift, [[-64, 34], [-34, -34], [40, -34], [2, 34], [-64, 34]]);
    pad(stift, [[-42, -56], [-34, -34], [2, 34]]);
    pad(stift, [[64, 34], [34, -62], [58, -62]]);
    pad(stift, [[-62, -58], [-24, -58]]);
    stift.stroke();
  },
  rolstoel(stift) {
    stift.beginPath();
    cirkel(stift, -14, -80, 15);
    stift.fill();
    stift.beginPath();
    pad(stift, [[-14, -52], [-14, 8], [40, 8], [62, 66]]);
    pad(stift, [[-14, -24], [30, -24]]);
    stift.moveTo(-30, -14);
    stift.arc(-8, 38, 52, 4.2, 0.45, true);
    stift.stroke();
  },
};

/** Alle tekens naast elkaar op één blad, wit, zodat elke sticker zijn eigen tint krijgt. */
export function maakStickerblad(): THREE.Texture {
  const { canvas, stift } = maakCanvas(...BLAD);
  for (const [soort, [x, y, breed]] of Object.entries(VAKKEN)) {
    stift.save();
    stift.translate((x + breed / 2) * VAK, (y + 0.5) * VAK);
    [stift.fillStyle, stift.strokeStyle, stift.lineWidth, stift.lineCap, stift.lineJoin] = ['#fff', '#fff', 15, 'round', 'round'];
    TEKENAARS[soort as Tekensoort](stift);
    stift.restore();
  }
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 8;
  laatTekeningLos(textuur);
  return textuur;
}

const WIT: Kleur = [LAKTINT, LAKTINT, LAKTINT];

function tintVan({ soort, tint: [r, g, b] }: Teken): Kleur {
  if (soort === 'nietroken' || soort === 'een' || soort === 'twee') return WIT;
  const kleur = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace).multiplyScalar(LAKTINT);
  return [kleur.r, kleur.g, kleur.b];
}

/** Plakt de tekens aan beide kanten op de trein, leesbaar voor wie ervoor staat. Op een deur schuiven ze mee. */
export function bouwStickers(uit: Bouwer, romp: Romp, plan: Treinplan, tekens: readonly Teken[], tekenhoogte: number) {
  for (const teken of tekens) {
    const [langs, hoogte] = [teken.x / PIXELS_PER_METER, (tekenhoogte - teken.y) / PIXELS_PER_METER];
    const [vx, vy, breed] = VAKKEN[teken.soort];
    const half = teken.hoog / PIXELS_PER_METER / GEVULD / 2;
    uit.uitsnede = [(vx * VAK) / BLAD[0], 1 - ((vy + 1) * VAK) / BLAD[1], ((vx + breed) * VAK) / BLAD[0], 1 - (vy * VAK) / BLAD[1]];
    const nummer = plan.deuren.findIndex(({ van, tot, onder, boven }) => langs > van && langs < tot && hoogte > onder && hoogte < boven);
    const deur = plan.deuren[nummer];
    const [u0, v0, u1, v1] = uit.uitsnede;
    for (const kant of [-1, 1]) {
      const voorste = deur && langs < (deur.van + deur.tot) / 2 && deur.bladen === 2;
      const blad = deur && ((deur.tot - deur.van) / deur.bladen) * 0.97 * (voorste || deur.bladen === 1 ? -1 : 1);
      uit.beweeg = deur ? [blad!, kant * 0.085, uit.bijDeur(nummer, kant)] : [0, 0, 0];
      const diep = deur ? DIKTE - 0.012 : DIKTE;
      const bij = (x: number, y: number) => [x, y, kant * (romp.breedteOp(x, y) + diep)] as const;
      const [a, b] = [langs - kant * half * breed, langs + kant * half * breed];
      // In drie banen boven elkaar, zodat de sticker de ronding van de wand volgt.
      for (let i = 0; i < 3; i++) {
        const [laag, hoog] = [i, i + 1].map((rij) => hoogte - half + (2 * half * rij) / 3) as [number, number];
        uit.uitsnede = [u0, v0 + ((v1 - v0) * i) / 3, u1, v0 + ((v1 - v0) * (i + 1)) / 3];
        uit.vlak(bij(a, laag), bij(b, laag), bij(b, hoog), bij(a, hoog), tintVan(teken));
      }
    }
  }
  uit.beweeg = [0, 0, 0];
}
