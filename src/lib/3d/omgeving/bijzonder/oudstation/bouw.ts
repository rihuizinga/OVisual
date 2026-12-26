import * as THREE from 'three';
import { STREPEN } from '../letters';
import { tekenDak, tekenDakkapel, tekenRaam } from './dak';
import { AANBOUW, DAKKAPELLEN, DELEN, LUIFEL, RAMEN, TOPGEVEL, TOREN, TREDEN, VOORSPRONG, type Deel } from './maten';
import { Tekenblad, type Lokaal, type Stof } from './teken';

function tekenMuren(blad: Tekenblad, { u, v, goot }: Deel) {
  blad.doos(u, v, [0, goot - 0.45], 'baksteen');
  // Plint van natuursteen onder de muren.
  blad.doos([u[0] - 0.08, u[1] + 0.08], [v[0] - 0.08, v[1] + 0.08], [0, 0.75], 'steen');
}

/** Het middenstuk van de voorgevel met de rijk gevormde top, een halve meter dik. */
function tekenTopgevel(blad: Tekenblad) {
  const { u, v } = VOORSPRONG;
  const midden = (u[0] + u[1]) / 2;
  blad.doos(u, [14, v], [0, 12], 'baksteen');
  blad.doos([u[0] - 0.08, u[1] + 0.08], [14, v + 0.08], [0, 0.75], 'steen');
  blad.doos([u[0] - 0.2, u[1] + 0.2], [14, v + 0.25], [11.55, 12], 'steen', true);
  TOPGEVEL.slice(1).forEach(([half, y], i) => {
    const [breder, lager] = TOPGEVEL[i]!;
    for (const [plek, uit] of [[v + 0.08, 1], [v - 0.45, -1]] as const) {
      const punt = (h: number, hoogte: number): Lokaal => [midden + h, plek, hoogte];
      blad.vlak([punt(-breder, lager), punt(breder, lager), punt(half, y), punt(-half, y)], 'baksteen', [0, uit, 0]);
    }
    for (const kant of [-1, 1]) {
      const rand = (h: number, extra: number) => midden + kant * (h + extra);
      const naar: Lokaal = [kant, 0, 0.8];
      blad.vlak([[rand(breder, 0.12), v + 0.2, lager], [rand(half, 0.12), v + 0.2, y + 0.12], [rand(half, 0.12), v - 0.5, y + 0.12],
        [rand(breder, 0.12), v - 0.5, lager]], 'steen', naar);
      blad.vlak([[rand(breder, 0.12), v + 0.2, lager], [rand(half, 0.12), v + 0.2, y + 0.12], [rand(half, -0.2), v + 0.2, y - 0.1],
        [rand(breder, -0.2), v + 0.2, lager]], 'steen', [0, 1, 0]);
    }
  });
}

/** Vierkante voet, daarboven achtkantige ringen tot de spits. */
function tekenToren(blad: Tekenblad) {
  const { u, v, half, romp, ringen } = TOREN;
  blad.doos([u - half, u + half], [v - half, v + half], [0, romp], 'baksteen');
  blad.doos([u - half - 0.2, u + half + 0.2], [v - half - 0.2, v + half + 0.2], [romp - 0.3, romp], 'steen', true);
  const punt = (straal: number, y: number, hoek: number): Lokaal => [u + Math.cos(hoek) * straal, v + Math.sin(hoek) * straal, y];
  ringen.slice(1).forEach(([straal, y], i) => {
    const [vorigeStraal, vorigeY, stof] = ringen[i]!;
    for (let zijde = 0; zijde < 8; zijde++) {
      const [a, b] = [(zijde - 0.5) * (Math.PI / 4), (zijde + 0.5) * (Math.PI / 4)];
      const midden = (a + b) / 2;
      // Van een open ring tekent de grafische kaart alleen de bogen: links is 0, rechts is 1.
      const op = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
      const naar: Lokaal = [Math.cos(midden), Math.sin(midden), y === vorigeY ? 5 : 0];
      const onder = (h: number) => punt(vorigeStraal, vorigeY, h);
      const boven = (h: number) => punt(straal, y, h);
      blad.vlak([onder(a), onder(b), boven(b), boven(a)], stof as Stof, naar, op);
    }
  });
}

/** De lage aanbouw aan de tuin: glas met een ver overstekend plat dak. */
function tekenAanbouw(blad: Tekenblad) {
  const { u, v, dakU, dakV, dak, paal } = AANBOUW;
  blad.vlak([[u[0], v, 0], [u[1], v, 0], [u[1], v, dak[0]], [u[0], v, dak[0]]], 'glas', [0, -1, 0]);
  for (const [plek, uit] of [[u[0], -1], [u[1], 1]] as const) {
    blad.vlak([[plek, v, 0], [plek, 0, 0], [plek, 0, dak[0]], [plek, v, dak[0]]], 'glas', [uit, 0, 0]);
  }
  blad.doos(dakU, [dakV, 0], dak, 'zink', true);
  for (let plek = dakU[0] + 1; plek < dakU[1]; plek += paal) {
    blad.doos([plek, plek + 0.14], [dakV + 0.4, dakV + 0.54], [0, dak[0]], 'metaal');
  }
  // Lange donkere roosters in het dak van de vleugels.
  for (const [van, tot, y] of [[11.5, 28, 7.6], [45.5, 53, 7.4]] as const) {
    blad.vlak([[van, 0.28, y], [tot, 0.28, y], [tot, 0.95, y + 1.25], [van, 0.95, y + 1.25]], 'rooster', [0, -1, 0.4]);
  }
}

function tekenNaam(blad: Tekenblad) {
  const { u, v, hoog, naam } = LUIFEL;
  const maat = 0.15;
  const begin = (u[0] + u[1]) / 2 + ((naam.length * 4 - 1) * maat) / 2;
  const plek = v[1] + 0.06;
  [...naam].forEach((letter, i) => {
    for (const [x1, y1, x2, y2] of STREPEN[letter] ?? []) {
      // Wie voor het gebouw staat, leest van zuid naar noord.
      const punt = (x: number, y: number) => [begin - (i * 4 + x) * maat, hoog[1] + 0.12 + y * maat] as const;
      const [[a, b], [c, d]] = [punt(x1, y1), punt(x2, y2)];
      const ver = Math.hypot(c - a, d - b);
      const [nu, ny] = [(-(d - b) / ver) * 0.045, ((c - a) / ver) * 0.045];
      const hoek = (langs: number, y: number, kant: number): Lokaal => [langs + nu * kant, plek, y + ny * kant];
      blad.vlak([hoek(a, b, -1), hoek(c, d, -1), hoek(c, d, 1), hoek(a, b, 1)], 'blauw', [0, 1, 0]);
    }
  });
}

/** Schuine luifel op dunne palen boven de brede treden, met de naam van het restaurant op de rand. */
function tekenIngang(blad: Tekenblad) {
  const { u, v, hoog } = LUIFEL;
  for (const [stof, dik, uit] of [['glas', 0.1, 1], ['metaal', 0, -1]] as const) {
    const [achter, voor] = [hoog[0] + dik, hoog[1] + dik];
    blad.vlak([[u[0], v[0], achter], [u[1], v[0], achter], [u[1], v[1], voor], [u[0], v[1], voor]], stof, [0, 0, uit]);
  }
  blad.doos(u, [v[1] - 0.1, v[1]], [hoog[1] - 0.08, hoog[1] + 0.12], 'metaal', true);
  for (const plek of [u[0] + 0.1, (u[0] + u[1]) / 2, u[1] - 0.1]) {
    blad.doos([plek - 0.06, plek + 0.06], [v[1] - 0.35, v[1] - 0.23], [0, hoog[1]], 'metaal');
  }
  tekenNaam(blad);
  const { aantal, hoog: trap, v: diep, u: breed } = TREDEN;
  for (let i = 0; i < aantal; i++) {
    const voorkant = diep[1] - ((diep[1] - diep[0]) * i) / (aantal + 1);
    blad.doos(breed, [diep[0], voorkant], [(trap * i) / aantal, (trap * (i + 1)) / aantal], 'steen');
  }
}

/** Het hele gebouw in één vorm. */
export function bouwOudStation(materiaal: THREE.Material): THREE.Mesh {
  const blad = new Tekenblad();
  for (const deel of Object.values(DELEN)) {
    tekenMuren(blad, deel);
    tekenDak(blad, deel);
  }
  tekenTopgevel(blad);
  tekenToren(blad);
  tekenAanbouw(blad);
  tekenIngang(blad);
  for (const kapel of DAKKAPELLEN) tekenDakkapel(blad, kapel);
  for (const { kant, gevel, ...raam } of RAMEN) {
    const uit = kant === 'voor' || kant === 'zuid' ? 1 : -1;
    tekenRaam(blad, { ...raam, uit, gevel: gevel + uit * 0.09, langsU: kant === 'voor' || kant === 'achter' });
  }
  // Schoorsteen op het noordpaviljoen.
  blad.doos([1.9, 2.9], [5.2, 6], [14, 17], 'baksteen');
  const vorm = new THREE.Mesh(blad.maakVorm(), materiaal);
  vorm.castShadow = vorm.receiveShadow = true;
  return vorm;
}
