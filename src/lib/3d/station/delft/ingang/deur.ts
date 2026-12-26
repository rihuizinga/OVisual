import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { WEGWIJZERBLAUW } from '../../../borden/tekenWegwijzer';
import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Drie } from '../../basis/vormen';
import type { Deurwerk } from '../../bewegend/deuren';
import { DONKERSTAAL, licht, STAAL } from '../../onderdelen/verven';
import { hangNooduitgang } from '../../onderdelen/bewegwijzering';
import { bouwDraaideur } from './draaideur/bouw';
import { DEUR_HALF, DEUR_HOOG, GEWOON_HALF, type Deur } from './deuren';
import { MAT_Y, maakDeurmaat, type Deurmaat } from './maat';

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

/** Schuifdeuren met een donker portaal. */
function zetSchuifdeur(plaats: Bouwplaats, { v, u, uit }: Deur, maat: Deurmaat, deurwerk: Deurwerk) {
  const { blok } = maat;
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
}

/** Gewone deur die naar buiten draait, voor wie niet door een draaideur kan of wil, en als nooduitgang. */
function zetGewoneDeur(plaats: Bouwplaats, { uit }: Deur, { op, blok }: Deurmaat, deurwerk: Deurwerk) {
  const breed = GEWOON_HALF * 2;
  plaats.lak(blok([breed + 0.2, 0.12, 0.16], [0, DEUR_HOOG - 0.12, 0], DONKERSTAAL));
  for (const zij of [-1, 1]) plaats.lak(blok([0.1, DEUR_HOOG, 0.12], [zij * (GEWOON_HALF + 0.05), 0, 0], DONKERSTAAL));
  const [v, u] = op(GEWOON_HALF, 0);
  deurwerk.voeg('boven', {
    v, y: 0.02, u, maat: [breed, DEUR_HOOG - 0.16], graden: uit, soort: 'draai', kant: 1, bereik: 2.6, terug: () => true,
  });
  const [bv, bu] = op(0, -0.25);
  hangNooduitgang(plaats, { laag: 'boven', v: bv, y: DEUR_HOOG + 0.3, u: bu, graden: uit + 180 }, 'rechtdoor', 'rechtdoor');
}

function hangNaam(plaats: Bouwplaats, { uit }: Deur, { op }: Deurmaat, ver: number, hoog: number) {
  const naam = plaats.borden.beeld('naam gevel', 512, 80, (stift) => {
    stift.fillStyle = WEGWIJZERBLAUW;
    stift.fillRect(0, 0, 512, 80);
    stift.fillStyle = '#eef1f6';
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.font = `700 52px ${BORDLETTER}`;
    stift.fillText('Station Delft', 256, 43);
  });
  const [bv, bu] = op(0, ver);
  plaats.borden.hang('boven', naam, [2.9, 0.45], { x: bv, y: hoog, z: bu, graden: uit });
}

/** Vloer in de deuropening. Een deur is een aparte vloer, want de hal houdt op bij de gevel. */
function legDeurvloer(plaats: Bouwplaats, { id }: Deur, { op }: Deurmaat, half: number) {
  const [binnen, buiten] = [-0.8, 1.6];
  plaats.vloer({
    id: `deur-${id}`,
    soort: 'deur',
    // Hier ligt de schoonloopmat.
    laag: 'tapijt',
    vlak: [op(-half, binnen), op(half, binnen), op(half, buiten), op(-half, buiten)],
    hoogte: () => 0,
  });
}

/** Zet een ingang neer, met de deur die erbij hoort en de plek waar je binnenkomt. */
export function zetIngang(plaats: Bouwplaats, deur: Deur, deurwerk: Deurwerk) {
  const { id, naam, uit, soort } = deur;
  const maat = maakDeurmaat(deur);
  if (soort === 'draai') {
    bouwDraaideur(plaats, deur, maat, deurwerk);
    hangNaam(plaats, deur, maat, 0.12, DEUR_HOOG + 0.62);
  } else if (soort === 'gewoon') {
    zetGewoneDeur(plaats, deur, maat, deurwerk);
    legDeurvloer(plaats, deur, maat, GEWOON_HALF - 0.1);
  } else {
    zetSchuifdeur(plaats, deur, maat, deurwerk);
    hangNaam(plaats, deur, maat, 0.62, DEUR_HOOG + 0.24);
    legDeurvloer(plaats, deur, maat, DEUR_HALF - 0.15);
  }
  const [v, u] = maat.op(0, soort === 'draai' ? 1.7 : 1.2);
  plaats.plek({ id: `ingang-${id}`, soort: 'ingang', naam, v, u, y: 0, graden: uit + 180, vloer: `deur-${id}` });
}
