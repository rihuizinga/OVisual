import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import type { Stift } from '../../basis/tekenvel';
import { buis, doos } from '../../basis/vormen';
import { licht, STAAL } from '../../onderdelen/verven';
import { lichtkleur, type Roltrap } from '../../verticaal/roltrap';
import { HAL_Y, maakRoltrappen, NOORD_U, TUSSEN_Y } from '../plan';

/** Zo ver staat een paal naast het midden van een roltrap: ertussen of ernaast, dus nooit in de looplijn. */
const NAAST = 0.775;
const TUSSEN_U = -1.75;

/** Rood verbod op kinderwagens en een blauw gebod om de leuning vast te houden. Eigen tekening. */
function tekenRegels(stift: Stift) {
  stift.fillStyle = '#f4f4f2';
  stift.fillRect(0, 0, 64, 112);
  [stift.lineWidth, stift.lineCap] = [6, 'round'];
  const cirkel = (y: number, r: number) => {
    stift.beginPath();
    stift.arc(32, y, r, 0, Math.PI * 2);
  };
  stift.strokeStyle = '#1b1b1b';
  stift.beginPath();
  stift.arc(33, 28, 11, 0, Math.PI);
  stift.fillStyle = '#1b1b1b';
  stift.fill();
  for (const x of [26, 40]) stift.fillRect(x - 2, 40, 5, 5);
  stift.strokeStyle = '#d0142c';
  cirkel(30, 22);
  stift.stroke();
  stift.beginPath();
  stift.moveTo(17, 15);
  stift.lineTo(47, 45);
  stift.stroke();
  stift.fillStyle = '#1450a8';
  cirkel(83, 25);
  stift.fill();
  // Iemand die de leuning vasthoudt.
  stift.fillStyle = '#ffffff';
  cirkel(70, 5);
  stift.fill();
  stift.fillRect(27, 77, 10, 20);
  [stift.strokeStyle, stift.lineWidth] = ['#ffffff', 4];
  stift.beginPath();
  stift.moveTo(35, 80);
  stift.lineTo(46, 86);
  stift.moveTo(46, 82);
  stift.lineTo(46, 98);
  stift.stroke();
}

/**
 * Stalen palen met een bordje voor de roltrappen. Rechts van elke roltrap, voor wie ernaartoe loopt, zit er een licht op:
 * groen waar je opstapt, rood waar je eraf komt. De buitenste paal links heeft geen licht. Zoals op foto's; de maten zijn geschat.
 */
export function zetRoltrappalen(plaats: Bouwplaats) {
  const regels = plaats.borden.beeld('roltrapregels', 64, 112, tekenRegels);
  const trappen = maakRoltrappen().boven;
  const zet = (laag: 'boven' | 'onder', v: number, richting?: Roltrap['richting']) => {
    const [y, u, uit] = laag === 'boven' ? [HAL_Y, NOORD_U - 1.05, -0.045] : [TUSSEN_Y, TUSSEN_U, 0.045];
    plaats.laag = laag;
    plaats.lak(buis(0.035, 1.32, [v, y, u], STAAL, 10), doos([0.2, 0.36, 0.03], [v, y + 0.92, u + uit * 0.6], STAAL));
    if (richting) plaats.lak(doos([0.12, 0.12, 0.08], [v, y + 1.32, u], licht(lichtkleur(richting, laag), 0.35)));
    plaats.borden.hang(laag, regels, [0.18, 0.32], { x: v, y: y + 1.1, z: u + uit, graden: laag === 'boven' ? 0 : 180 });
    plaats.hindernis(rechthoek(v - 0.06, u - 0.06, v + 0.06, u + 0.06), y, y + 1.5);
  };
  for (const { boven, richting } of trappen) {
    zet('boven', boven[0] - NAAST, richting);
    zet('onder', boven[0] + NAAST, richting);
  }
  zet('boven', trappen.at(-1)!.boven[0] + NAAST);
  zet('onder', trappen[0]!.boven[0] - NAAST);
}
