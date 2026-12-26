import * as THREE from 'three';
import type { Kassa } from '@/lib/winkel/kassa';
import { schermbeeld, VRAAG_BON, type Schermbeeld } from '@/lib/winkel/scherm';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';
import { kassaRechts } from '../indeling/plekken';
import { inWinkel } from '../indeling/stelsel';
import type { Indeling, Meubel } from '../indeling/typen';
import { leesbaar, meng, vak } from '../product/pen';
import { BALIESCHERM, SCHERM } from '../vorm/kassa';
import { schrijf } from '../vorm/vel';

const [B, H] = [320, 400];
const INKT = '#23262b';
/** Helder, maar niet zo dat de letters wegvallen. */
const SCHERMLICHT = '#c4c4c4';

function tekenKnoppen(stift: CanvasRenderingContext2D, { knoppen }: Schermbeeld, tint: string): number {
  let y = H - 12;
  for (const { naam, hoofd } of [...knoppen].reverse()) {
    const hoog = hoofd ? 58 : 40;
    y -= hoog;
    vak(stift, hoofd ? tint : '#e3e6e9', 16, y, B - 32, hoog - 6, 10);
    schrijf(stift, naam, [28, y + 6, B - 56, hoog - 18], { kleur: hoofd ? leesbaar(tint) : INKT, dikte: 700 });
  }
  return y;
}

/** Een papiertje met een pijl omlaag: de gleuf zit onder het scherm. */
function tekenBonpijl(stift: CanvasRenderingContext2D, tint: string) {
  vak(stift, '#d5dade', B / 2 - 41, 131, 82, 112, 6);
  vak(stift, '#ffffff', B / 2 - 38, 134, 76, 106, 4);
  for (const [i, breed] of [52, 40, 52, 30].entries()) vak(stift, '#9aa1a8', B / 2 - 26, 148 + i * 17, breed, 6, 3);
  stift.fillStyle = tint;
  stift.beginPath();
  for (const [x, y] of [[-13, 218], [13, 218], [13, 236], [32, 236], [0, 266], [-32, 236], [-13, 236]] as const) stift.lineTo(B / 2 + x, y);
  stift.fill();
}

/** Tekent wat er op de kassa staat; de knoppen zijn dezelfde als in de lijst met handelingen. */
function teken(stift: CanvasRenderingContext2D, beeld: Schermbeeld, tint: string, naam: string) {
  vak(stift, '#fafbfb', 0, 0, B, H);
  vak(stift, tint, 0, 0, B, 40);
  schrijf(stift, naam, [16, 8, B - 32, 24], { kleur: leesbaar(tint), dikte: 800 });
  schrijf(stift, beeld.titel, [16, 52, B - 32, 38], { kleur: INKT, dikte: 800 });
  schrijf(stift, beeld.uitleg, [16, 92, B - 32, 22], { kleur: '#5b626a', dikte: 600 });
  const onder = tekenKnoppen(stift, beeld, tint);
  if (beeld.titel === 'Gelukt!') {
    vak(stift, '#2f9e62', B / 2 - 52, 150, 104, 104, 52);
    stift.strokeStyle = '#ffffff';
    stift.lineWidth = 14;
    stift.lineCap = 'round';
    stift.beginPath();
    for (const [x, y] of [[-24, 2], [-7, 20], [26, -18]] as const) stift.lineTo(B / 2 + x, 202 + y);
    stift.stroke();
  }
  if (beeld.titel === VRAAG_BON) tekenBonpijl(stift, tint);
  let y = 126;
  const past = Math.max(0, Math.floor((onder - y - 46) / 24));
  for (const { tekst, bedrag } of beeld.regels.slice(-past || beeld.regels.length)) {
    if (past === 0) break;
    schrijf(stift, tekst, [18, y, B - 120, 20], { kleur: INKT, dikte: 600, kant: 'left' });
    schrijf(stift, bedrag, [B - 100, y, 82, 20], { kleur: INKT, dikte: 700, kant: 'right' });
    y += 24;
  }
  if (!beeld.totaal) return;
  const ty = Math.min(beeld.regels.length > 0 ? y + 4 : 268, onder - 42);
  vak(stift, meng(tint, 0.6), 16, ty - 2, B - 32, 2);
  schrijf(stift, 'Totaal', [18, ty + 4, 100, 26], { kleur: INKT, dikte: 700, kant: 'left' });
  schrijf(stift, beeld.totaal, [B - 160, ty + 2, 142, 30], { kleur: INKT, dikte: 800, kant: 'right' });
}

/** Hoeken van het scherm op zijn meubel: linksonder, rechtsonder, rechtsboven, linksboven. */
function hoeken(meubel: Meubel, { y, z, breed, hoog, helling }: typeof SCHERM, midden: number) {
  const terug = Math.sin(helling) * hoog;
  return ([[-1, 0], [1, 0], [1, 1], [-1, 1]] as const).map(([kant, op]) => {
    const [px, pz] = inWinkel(meubel, midden + (kant * breed) / 2, z + 0.003 - op * terug);
    return [px, y + op * hoog, pz] as const;
  });
}

/** Achter een toonbank scant het personeel; daar vraagt het scherm je niets. */
const BALIEBEELD: Schermbeeld = { titel: 'Welkom', uitleg: 'Zeg het maar', regels: [], totaal: null, knoppen: [] };

function maakVlakken({ meubels, zelfscan }: Indeling) {
  const van = (welke: Meubel['soort']) => meubels.filter(({ soort }) => soort === welke);
  const kassas = zelfscan ? van('zelfscan') : van('toonbank').slice(0, 1);
  const [plekken, uv, index]: [number[], number[], number[]] = [[], [], []];
  kassas.forEach((meubel, i) => {
    const vier = zelfscan ? hoeken(meubel, SCHERM, 0) : hoeken(meubel, BALIESCHERM, kassaRechts(meubel));
    vier.forEach((punt) => plekken.push(...punt));
    const [u0, u1] = [i / kassas.length, (i + 1) / kassas.length];
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    index.push(...[0, 1, 2, 0, 2, 3].map((k) => k + i * 4));
  });
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vorm.setIndex(index);
  return { vorm, aantal: kassas.length };
}

interface Opzet {
  indeling: Indeling;
  staat: Winkelstaat;
  tint: string;
  naam: string;
  wie: string;
}

/** Alle kassaschermen van een winkel samen op één beeld; tekent alleen opnieuw wat veranderd is. */
export function maakSchermen({ indeling, staat, tint, naam, wie }: Opzet) {
  const { vorm, aantal } = maakVlakken(indeling);
  if (aantal === 0) return null;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [B * aantal, H];
  const stift = canvas.getContext('2d')!;
  const kaart = new THREE.CanvasTexture(canvas);
  kaart.colorSpace = THREE.SRGBColorSpace;
  kaart.anisotropy = 8;
  const mesh = new THREE.Mesh(vorm, new THREE.MeshBasicMaterial({ map: kaart, color: SCHERMLICHT }));
  const getoond: string[] = [];
  const kijker = (kassa: Kassa) => kassa.stand().wie ?? wie;
  return {
    mesh,
    ververs() {
      staat.kassas.slice(0, aantal).forEach((kassa, i) => {
        const rust = !indeling.zelfscan && kassa.stand().fase === 'welkom';
        const beeld = rust ? BALIEBEELD : schermbeeld(staat, kassa, kijker(kassa));
        const nu = JSON.stringify(beeld);
        if (getoond[i] === nu) return;
        getoond[i] = nu;
        stift.save();
        stift.beginPath();
        stift.rect(i * B, 0, B, H);
        stift.clip();
        stift.translate(i * B, 0);
        teken(stift, beeld, tint, naam);
        stift.restore();
        kaart.needsUpdate = true;
      });
    },
  };
}
