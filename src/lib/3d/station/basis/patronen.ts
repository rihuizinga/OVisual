import type * as THREE from 'three';
import { maakToeval, patroon, type Stift } from './tekenvel';

function korrels(stift: Stift, maat: number, tinten: readonly string[], aantal: number, grootte: [number, number], zaad: number) {
  const toeval = maakToeval(zaad);
  for (let i = 0; i < aantal; i++) {
    const [x, y, r] = [toeval() * maat, toeval() * maat, grootte[0] + toeval() ** 3 * (grootte[1] - grootte[0])];
    stift.fillStyle = tinten[Math.floor(toeval() * tinten.length)]!;
    stift.beginPath();
    const hoek = toeval() * 3;
    for (let k = 0; k < 5; k++) {
      const [a, s] = [hoek + (k * Math.PI * 2) / 5, r * (0.7 + toeval() * 0.6)];
      stift.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
    }
    stift.fill();
  }
}

/** Grote vloertegels met een zachte verkleuring per tegel. */
export function vloertegels(grond: string, voeg: string, tegel: number): THREE.CanvasTexture {
  const aantal = 4;
  return patroon([1024, 1024], [tegel * aantal, tegel * aantal], (stift) => {
    const [maat, toeval] = [1024 / aantal, maakToeval(3)];
    stift.fillStyle = grond;
    stift.fillRect(0, 0, 1024, 1024);
    korrels(stift, 1024, ['rgba(255,255,255,0.12)', 'rgba(40,40,45,0.10)', 'rgba(120,115,105,0.12)'], 7000, [1, 4], 11);
    for (let i = 0; i < aantal * aantal; i++) {
      const [x, y] = [(i % aantal) * maat, Math.floor(i / aantal) * maat];
      stift.fillStyle = toeval() > 0.5 ? `rgba(255,255,255,${toeval() * 0.07})` : `rgba(30,30,35,${toeval() * 0.07})`;
      stift.fillRect(x, y, maat, maat);
      stift.strokeStyle = voeg;
      stift.lineWidth = 2.5;
      stift.strokeRect(x, y, maat, maat);
    }
  });
}

/** Wand van panelen met naden, bevestigingen en vuil onderaan. */
export function wandpanelen(kleur: string, naad: string, [b, h]: [number, number]): THREE.CanvasTexture {
  return patroon([1024, 512], [b * 2, h], (stift) => {
    const toeval = maakToeval(17);
    stift.fillStyle = kleur;
    stift.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 2; i++) {
      stift.fillStyle = `rgba(255,255,255,${0.02 + i * 0.035})`;
      stift.fillRect(i * 512, 0, 512, 512);
    }
    for (let i = 0; i < 500; i++) {
      stift.fillStyle = `rgba(0,0,0,${toeval() * 0.035})`;
      stift.fillRect(toeval() * 1024, 0, 1 + toeval() * 3, 512);
    }
    stift.fillStyle = naad;
    for (const x of [0, 512]) stift.fillRect(x, 0, 5, 512);
    for (const y of [0, 170, 341]) stift.fillRect(0, y, 1024, 4);
    stift.fillStyle = 'rgba(255,255,255,0.10)';
    for (const y of [4, 174, 345]) stift.fillRect(0, y, 1024, 2);
  });
}

/** Ruw beton met de afdruk van de bekisting. */
export function beton(kleur: string): THREE.CanvasTexture {
  return patroon([512, 512], [3, 3], (stift) => {
    const toeval = maakToeval(5);
    stift.fillStyle = kleur;
    stift.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      stift.fillStyle = `rgba(${toeval() > 0.5 ? '255,255,255' : '0,0,0'},${toeval() * 0.05})`;
      const r = 4 + toeval() * 40;
      stift.fillRect(toeval() * 512, toeval() * 512, r, r * 0.6);
    }
    stift.fillStyle = 'rgba(0,0,0,0.16)';
    for (let i = 0; i < 4; i++) stift.fillRect(0, i * 128, 512, 1.5);
    for (const [x, y] of [
      [64, 64],
      [320, 64],
      [64, 320],
      [320, 320],
    ] as const)
      stift.fillRect(x, y, 5, 5);
  });
}

/** Rode baksteen waarvan elke tweede steen uitsteekt, met de schaduw die dat geeft. */
export function metselwerk(): THREE.CanvasTexture {
  const [b, h] = [128, 64];
  return patroon([512, 512], [0.88, 0.52], (stift) => {
    const toeval = maakToeval(23);
    stift.fillStyle = '#3f231d';
    stift.fillRect(0, 0, 512, 512);
    for (let rij = 0; rij < 8; rij++) for (let i = -1; i < 4; i++) {
      const [x, y, licht] = [i * b + (rij % 2 ? b / 2 : 0), rij * h, toeval() * 16];
      const steekt = i % 2 === 0;
      stift.fillStyle = `rgb(${(steekt ? 146 : 108) + licht},${(steekt ? 74 : 52) + licht * 0.6},${(steekt ? 60 : 43) + licht * 0.5})`;
      stift.fillRect(x + 3, y + 3, b - 6, h - (steekt ? 16 : 6));
      if (steekt) {
        stift.fillStyle = 'rgba(255,215,195,0.2)';
        stift.fillRect(x + 3, y + 3, b - 6, 5);
      }
    }
  });
}

/** Houten latten, voor wanden en banken. */
export function latten(kleuren: readonly string[], meters = 1.2): THREE.CanvasTexture {
  return patroon([512, 512], [meters, meters], (stift) => {
    const toeval = maakToeval(9);
    for (let i = 0; i < 8; i++) {
      stift.fillStyle = kleuren[i % kleuren.length]!;
      stift.fillRect(i * 64, 0, 64, 512);
      for (let k = 0; k < 26; k++) {
        stift.fillStyle = `rgba(50,25,10,${toeval() * 0.12})`;
        stift.fillRect(i * 64 + toeval() * 60, 0, 1 + toeval() * 2, 512);
      }
      stift.fillStyle = 'rgba(20,12,6,0.75)';
      stift.fillRect(i * 64, 0, 7, 512);
    }
  });
}

/** Grijze vloerbaan met een raster van kleine glazen tegeltjes, zoals beneden in Delft; één tegel per vijftien centimeter. */
export function glastegels(): THREE.CanvasTexture {
  return patroon([512, 512], [0.6, 0.6], (stift) => {
    const toeval = maakToeval(29);
    stift.fillStyle = '#85898b';
    stift.fillRect(0, 0, 512, 512);
    korrels(stift, 512, ['rgba(255,255,255,0.10)', 'rgba(30,32,36,0.12)'], 1500, [1, 2.5], 31);
    for (let i = 0; i < 16; i++) {
      const [x, y] = [(i % 4) * 128 + 22, Math.floor(i / 4) * 128 + 22];
      stift.fillStyle = '#5d6466';
      stift.fillRect(x - 3, y - 3, 90, 90);
      stift.fillStyle = `rgba(${190 + toeval() * 20},${212 + toeval() * 12},${208 + toeval() * 14},1)`;
      stift.fillRect(x, y, 84, 84);
      stift.fillStyle = 'rgba(255,255,255,0.35)';
      stift.fillRect(x + 6, y + 6, 72, 14);
    }
  });
}

/** Schoonloopmat: stroken borstelige stof tussen smalle metalen profielen, dwars op de looprichting. */
export function schoonloopmat(meters = 0.48): THREE.CanvasTexture {
  return patroon([512, 512], [meters, meters], (stift) => {
    const [toeval, strook] = [maakToeval(23), 32];
    stift.fillStyle = '#3b3d40';
    stift.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26000; i++) {
      stift.fillStyle = ['rgba(120,122,126,0.35)', 'rgba(14,15,17,0.45)', 'rgba(150,138,116,0.22)'][Math.floor(toeval() * 3)]!;
      stift.fillRect(toeval() * 512, toeval() * 512, 1.5, 3 + toeval() * 5);
    }
    for (let y = 0; y < 512; y += strook) {
      stift.fillStyle = 'rgba(0,0,0,0.6)';
      stift.fillRect(0, y, 512, 9);
      stift.fillStyle = '#8d9094';
      stift.fillRect(0, y + 2, 512, 5);
      stift.fillStyle = 'rgba(255,255,255,0.35)';
      stift.fillRect(0, y + 2, 512, 1.5);
    }
  });
}

/** Zachte schaduw onder een meubel: donker in het midden, aan de rand helemaal weg. */
export function contactschaduw(): THREE.CanvasTexture {
  return patroon([128, 128], [1, 1], (stift) => {
    stift.fillStyle = 'rgba(8,9,12,0.02)';
    for (let i = 1; i < 26; i++) {
      stift.beginPath();
      stift.roundRect(i, i, 128 - 2 * i, 128 - 2 * i, 26 - i * 0.7);
      stift.fill();
    }
  });
}
