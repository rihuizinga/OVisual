import type { Bouwplaats } from '../basis/bouwplaats';
import { reeks } from '../basis/stelsel';
import { doos, zacht, type Verf } from '../basis/vormen';
import { AANTAL_POSTERS, tekenReclame } from '../../borden/tekenReclame';
import { WEGWIJZERBLAUW } from '../../borden/tekenWegwijzer';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { DONKERSTAAL, licht } from '../onderdelen/verven';
import { NOORD_U, PERRONVLOER_Y, SPOORVLOER_Y, TUNNELDAK_Y, ZUID_U, type Sporenplan } from './plan';

const ZUIL: Verf = { kleur: '#8f8d88', ruw: 0.75 };

/** Kolommen tussen de twee tunnelbuizen, met een muurtje aan de voet. */
function middenrij(plaats: Bouwplaats, { tussenwand, bereik: [van, tot] }: Sporenplan) {
  const buitenPerron = (u: number) => u < -88 || u > 250;
  for (const u of reeks(van, tot, 6)) {
    if (u > NOORD_U - 2 && u < -3) continue;
    const top = u > -3 && u < ZUID_U ? -4.7 : TUNNELDAK_Y;
    // Voorbij het perron wordt de rij kolommen een dichte wand.
    const lang = buitenPerron(u) ? 6.1 : 1.3;
    plaats.lak(
      buitenPerron(u)
        ? doos([0.45, top - SPOORVLOER_Y, lang], [tussenwand(u), SPOORVLOER_Y, u], ZUIL)
        : zacht([0.5, top - SPOORVLOER_Y, lang], [tussenwand(u), SPOORVLOER_Y, u], ZUIL, 0.12),
    );
    if (!buitenPerron(u)) {
      plaats.lak(doos([0.4, 0.5, 4.8], [tussenwand(u + 3), SPOORVLOER_Y, u + 3], { kleur: '#77756f', ruw: 0.9 }));
      for (const kant of [-1, 1])
        plaats.lak(doos([0.02, 1.4, 0.05], [tussenwand(u) + kant * 0.255, PERRONVLOER_Y + 1.1, u], licht('#fff1da', 0.55)));
    }
  }
}

/** Naam van het station en posters op de wand aan de overkant van het spoor. */
function wandborden(plaats: Bouwplaats, { wanden }: Sporenplan) {
  const naam = plaats.borden.beeld('stationsnaam', 512, 128, (stift) => {
    stift.fillStyle = WEGWIJZERBLAUW;
    stift.fillRect(0, 0, 512, 128);
    stift.fillStyle = '#eef1f6';
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.font = `700 92px ${BORDLETTER}`;
    stift.fillText('Delft', 256, 68);
  });
  let poster = 0;
  for (const [i, wand] of wanden.entries()) {
    const binnen = i === 0 ? 1 : -1;
    const graden = binnen > 0 ? 90 : 270;
    for (const [k, u] of reeks(-78, 240, 15).entries()) {
      if (k % 2 === 0) {
        plaats.borden.hang('onder', naam, [2.6, 0.65], { x: wand(u) + binnen * 0.07, y: PERRONVLOER_Y + 2.35, z: u, graden });
        plaats.lak(doos([0.05, 0.75, 2.7], [wand(u) + binnen * 0.03, PERRONVLOER_Y + 1.975, u], DONKERSTAAL));
        continue;
      }
      const nummer = poster++ % AANTAL_POSTERS;
      const beeld = plaats.borden.beeld(`poster ${nummer}`, 256, 384, (stift) => tekenReclame(stift, nummer));
      plaats.borden.hang('onder', beeld, [1.7, 2.45], { x: wand(u) + binnen * 0.13, y: PERRONVLOER_Y + 1.75, z: u, graden });
      plaats.lak(zacht([0.12, 2.65, 1.9], [wand(u) + binnen * 0.06, PERRONVLOER_Y + 0.43, u], DONKERSTAAL, 0.03));
    }
    for (const u of reeks(-180, 320, 14)) {
      plaats.lak(doos([0.05, 0.08, 0.9], [wand(u) + binnen * 0.05, TUNNELDAK_Y - 1.1, u], licht('#ffe9c4', 0.8)));
    }
  }
}

export function bouwTunnelwerk(plaats: Bouwplaats, plan: Sporenplan) {
  plaats.laag = 'onder';
  middenrij(plaats, plan);
  wandborden(plaats, plan);
}
