import * as THREE from 'three';
import { klok, minutenTussen } from '@/lib/nederlandseTijd';
import { PERRON_Y } from '../spoor/wereld';
import { BORDLETTER, tekenSpoorbord } from './tekenSpoorbord';

export interface Vertrekinfo {
  spoor: string;
  gepland: string;
  verwacht: string;
  bestemming: string;
  /** Tussenstops waar deze reiziger langs komt. */
  via: string[];
  treinsoort: string;
  /** Komt in plaats van de tussenstops, bijvoorbeeld "Rijdt niet". */
  melding?: string;
}

const [BREED, HOOG] = [1536, 512];
const BREEDTE_M = 3.6;
const HOOGTE_M = (BREEDTE_M * HOOG) / BREED;
const ONDERKANT_M = PERRON_Y + 2.5;

function tekenKlok(stift: CanvasRenderingContext2D, nu: number) {
  const [uur, minuut] = klok(new Date(nu).toISOString()).split(':').map(Number) as [number, number];
  const wijzer = (deel: number, lengte: number, dikte: number) => {
    const hoek = deel * Math.PI * 2;
    stift.lineWidth = dikte;
    stift.beginPath();
    stift.moveTo(0, 0);
    stift.lineTo(Math.sin(hoek) * lengte, -Math.cos(hoek) * lengte);
    stift.stroke();
  };
  stift.save();
  stift.translate(1356, 256);
  stift.fillStyle = '#e8eaee';
  stift.beginPath();
  stift.arc(0, 0, 138, 0, Math.PI * 2);
  stift.fill();
  stift.strokeStyle = '#1d4fae';
  stift.lineWidth = 10;
  for (let i = 0; i < 12; i++) {
    stift.beginPath();
    stift.moveTo(0, -122);
    stift.lineTo(0, -100);
    stift.stroke();
    stift.rotate(Math.PI / 6);
  }
  stift.strokeStyle = '#0c1230';
  wijzer((uur % 12) / 12 + minuut / 720, 66, 16);
  wijzer(minuut / 60, 104, 11);
  stift.restore();
}

/** Laat symbolen weg die op het bord niet leesbaar zijn, zoals een vliegtuigje. */
const alleenTekst = (naam: string) => naam.replace(/[^\p{L}\d\s.'()/-]/gu, '').trim();

/** Zet tekst op regels die binnen de breedte passen; wat niet past valt weg. */
function regels(stift: CanvasRenderingContext2D, tekst: string, breedte: number, hoogstens: number): string[] {
  const uit = [''];
  for (const woord of tekst.split(' ')) {
    const langer = `${uit.at(-1)} ${woord}`.trim();
    if (stift.measureText(langer).width <= breedte) uit[uit.length - 1] = langer;
    else uit.push(woord);
  }
  return uit.slice(0, hoogstens);
}

function tekenBord(stift: CanvasRenderingContext2D, info: Vertrekinfo, nu: number) {
  const { spoor, gepland, verwacht, bestemming, via, treinsoort, melding } = info;
  stift.fillStyle = '#1450b4';
  stift.fillRect(0, 0, BREED, HOOG);
  stift.fillStyle = '#d5d8dc';
  stift.fillRect(1176, 0, BREED - 1176, HOOG);
  tekenSpoorbord(stift, spoor, [36, 60, 190]);
  stift.fillStyle = '#080d2e';
  stift.fillRect(280, 40, 856, 432);

  stift.textBaseline = 'alphabetic';
  stift.textAlign = 'left';
  stift.fillStyle = '#ffffff';
  stift.font = `600 74px ${BORDLETTER}`;
  stift.fillText(klok(gepland), 312, 122);
  const vertraging = minutenTussen(gepland, verwacht);
  if (vertraging > 0) {
    stift.fillStyle = '#ff8a80';
    stift.fillText(`+${vertraging}`, 530, 122);
    stift.fillStyle = '#ffffff';
  }
  stift.font = `600 48px ${BORDLETTER}`;
  stift.textAlign = 'right';
  stift.fillText(treinsoort, 1104, 116, 400);
  stift.textAlign = 'left';
  stift.font = `700 88px ${BORDLETTER}`;
  stift.fillText(alleenTekst(bestemming), 312, 232, 792);
  stift.font = `500 46px ${BORDLETTER}`;
  if (melding) stift.fillStyle = '#ff8a80';
  const tekst = melding ?? (via.length > 0 ? `via ${via.map(alleenTekst).join(', ')}` : '');
  regels(stift, tekst, 792, 3).forEach((regel, i) => stift.fillText(regel, 312, 306 + i * 58));
  tekenKlok(stift, nu);
}

/** Blauw vertrekbord boven het perron, aan twee kanten leesbaar, met `fijnheid` als deel van de volle scherpte. */
export function maakVertrekbord(info: Vertrekinfo, fijnheid = 1) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [BREED * fijnheid, HOOG * fijnheid];
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const scherm = new THREE.MeshStandardMaterial({
    map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.75, roughness: 0.5, userData: { gloed: 0.75 },
  });
  const kast = new THREE.MeshStandardMaterial({ color: '#1450b4', roughness: 0.5 });
  const staal = new THREE.MeshStandardMaterial({ color: '#8b9197', roughness: 0.4, metalness: 0.6 });
  const groep = new THREE.Group();
  const midden = ONDERKANT_M + HOOGTE_M / 2;
  // De smalle zijkanten zijn blauw, voor- en achterkant tonen het scherm.
  const bak = new THREE.Mesh(new THREE.BoxGeometry(BREEDTE_M, HOOGTE_M, 0.3), [kast, kast, kast, kast, scherm, scherm]);
  bak.position.y = midden;
  const paalhoogte = ONDERKANT_M + HOOGTE_M + 0.35 - PERRON_Y;
  const paal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, paalhoogte), staal);
  paal.position.set(BREEDTE_M / 2 + 0.1, PERRON_Y + paalhoogte / 2, 0);
  const balk = new THREE.Mesh(new THREE.BoxGeometry(BREEDTE_M + 0.2, 0.1, 0.1), staal);
  balk.position.set(0.05, ONDERKANT_M + HOOGTE_M + 0.2, 0);
  for (const deel of [bak, paal, balk]) deel.castShadow = true;
  groep.add(bak, paal, balk);

  return {
    groep,
    /** Tekent het bord met de klok op dit moment. */
    zetTijd(nu: number) {
      const stift = canvas.getContext('2d')!;
      stift.setTransform(fijnheid, 0, 0, fijnheid, 0, 0);
      tekenBord(stift, info, nu);
      map.needsUpdate = true;
    },
  };
}
