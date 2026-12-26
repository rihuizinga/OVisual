import * as THREE from 'three';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { WEGWIJZERBLAUW } from '../../../borden/tekenWegwijzer';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, type Drie, type Verf } from '../../basis/vormen';
import type { Deurwerk } from '../../bewegend/deuren';
import { DONKERSTAAL, licht, STAAL } from '../../onderdelen/verven';
import { DEUR_HALF, DEUR_HOOG, type Deur } from './deuren';

/** Net boven de tegels van plein en hal, zodat niets flikkert. */
const MAT_Y = 0.036;

type Deurmaat = ReturnType<typeof maakDeurmaat>;

/** Rekent van "zo ver opzij, zo ver naar buiten" naar een plek in het station; een deur staat soms schuin. */
function maakDeurmaat({ v, u, uit }: Deur) {
  const hoek = THREE.MathUtils.degToRad(uit);
  const [nv, nu] = [Math.sin(hoek), -Math.cos(hoek)];
  const op = (opzij: number, naarBuiten: number): Punt => [v - nu * opzij + nv * naarBuiten, u + nv * opzij + nu * naarBuiten];
  return {
    op,
    /** Blok van breed, hoog en diep; de plek is opzij, onderkant en naar buiten. */
    blok([b, h, d]: Drie, [opzij, onder, naarBuiten]: Drie, stijl: Verf) {
      const [pv, pu] = op(opzij, naarBuiten);
      return doos([b, h, d], [pv, onder + h / 2, pu], stijl, { draai: [0, 180 - uit, 0] });
    },
  };
}

/** Schoonloopmat in een metalen lijst, vlak in de vloer: een klein stuk buiten, de rest binnen. */
function deurmat(plaats: Bouwplaats, { op, blok }: Deurmaat) {
  const [half, buiten, binnen] = [1.2, 0.45, -1.35];
  const hoek = (opzij: number, weg: number): Drie => {
    const [v, u] = op(opzij, weg);
    return [v, MAT_Y, u];
  };
  plaats.vlak('mat').vierhoek(
    [hoek(-half, buiten), hoek(half, buiten), hoek(half, binnen), hoek(-half, binnen)],
    [
      [-half, buiten],
      [half, buiten],
      [half, binnen],
      [-half, binnen],
    ],
    // Aan de straatkant is de mat het vuilst.
    [0.72, 0.72, 1, 1],
  );
  const [onder, dik] = [MAT_Y - 0.005, 0.035];
  for (const weg of [buiten, binnen]) plaats.lak(blok([half * 2 + dik, 0.008, dik], [0, onder, weg], STAAL));
  for (const kant of [-half, half]) plaats.lak(blok([dik, 0.008, buiten - binnen + dik], [kant, onder, (buiten + binnen) / 2], STAAL));
}

/** Schuifdeuren met een donker portaal en de naam van het station erboven. */
export function zetIngang(plaats: Bouwplaats, deur: Deur, deurwerk: Deurwerk) {
  const { id, naam: kant, v, u, uit } = deur;
  const maat = maakDeurmaat(deur);
  const { op, blok } = maat;
  const breed = DEUR_HALF * 2 + 0.3;
  plaats.lak(
    blok([breed, 0.34, 1.1], [0, DEUR_HOOG, 0], DONKERSTAAL),
    blok([breed * 0.85, 0.02, 1], [0, DEUR_HOOG - 0.02, 0], licht('#fff0d2', 0.8)),
  );
  for (const zij of [-1, 1] as const) {
    plaats.lak(blok([0.12, DEUR_HOOG, 1.1], [zij * (DEUR_HALF + 0.08), 0, 0], DONKERSTAAL));
    deurwerk.voeg('boven', { v, y: 0.02, u, maat: [DEUR_HALF, DEUR_HOOG - 0.05], graden: uit, soort: 'schuif', kant: zij, bereik: 3.4 });
  }
  deurmat(plaats, maat);
  const naam = plaats.borden.beeld('naam gevel', 512, 80, (stift) => {
    stift.fillStyle = WEGWIJZERBLAUW;
    stift.fillRect(0, 0, 512, 80);
    stift.fillStyle = '#eef1f6';
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.font = `700 52px ${BORDLETTER}`;
    stift.fillText('Station Delft', 256, 43);
  });
  const [bv, bu] = op(0, 0.62);
  plaats.borden.hang('boven', naam, [2.9, 0.45], { x: bv, y: DEUR_HOOG + 0.24, z: bu, graden: uit });
  const [half, binnen, buiten] = [DEUR_HALF - 0.15, -0.8, 1.6];
  plaats.vloer({
    id: `deur-${id}`,
    soort: 'deur',
    // Hier ligt de schoonloopmat.
    laag: 'tapijt',
    vlak: [op(-half, binnen), op(half, binnen), op(half, buiten), op(-half, buiten)],
    hoogte: () => 0,
  });
  const [ev, eu] = op(0, 1.2);
  plaats.plek({ id: `ingang-${id}`, soort: 'ingang', naam: kant, v: ev, u: eu, y: 0, graden: uit + 180, vloer: `deur-${id}` });
}
