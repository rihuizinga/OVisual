import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { WEGWIJZERBLAUW } from '../../../borden/tekenWegwijzer';
import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Deurwerk } from '../../bewegend/deuren';
import { DONKERSTAAL } from '../../onderdelen/verven';
import { hangNooduitgang } from '../../onderdelen/bewegwijzering';
import { bouwDraaideur, legDrempel } from './draaideur/bouw';
import { DEUR_HOOG, GEWOON_HALF, type Deur } from './deuren';
import { maakDeurmaat, type Deurmaat } from './maat';

/** Gewone deur die naar buiten draait, voor wie niet door een draaideur kan of wil, en als nooduitgang. */
export function zetGewoneDeur(plaats: Bouwplaats, { uit }: Deur, { op, blok }: Deurmaat, deurwerk: Deurwerk, nooduitgang = true) {
  const breed = GEWOON_HALF * 2;
  plaats.lak(blok([breed + 0.2, 0.12, 0.16], [0, DEUR_HOOG - 0.12, 0], DONKERSTAAL));
  for (const zij of [-1, 1]) plaats.lak(blok([0.1, DEUR_HOOG, 0.12], [zij * (GEWOON_HALF + 0.05), 0, 0], DONKERSTAAL));
  const [v, u] = op(GEWOON_HALF, 0);
  deurwerk.voeg('boven', {
    v, y: 0.02, u, maat: [breed, DEUR_HOOG - 0.16], graden: uit, soort: 'draai', kant: 1, bereik: 2.6, terug: () => true,
  });
  if (!nooduitgang) return;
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

/** Vloer buiten langs de deuren van één gevel, zodat je van de ene naar de andere deur kunt. */
export function legStoep(plaats: Bouwplaats, deuren: readonly Deur[]) {
  const [eerste] = deuren;
  if (!eerste) return;
  const { op } = maakDeurmaat(eerste);
  const [av, au] = op(0, 0);
  const [bv, bu] = op(1, 0);
  const langs = deuren.map(({ v, u }) => (v - av) * (bv - av) + (u - au) * (bu - au));
  const [van, tot] = [Math.min(...langs) - 1, Math.max(...langs) + 1];
  plaats.vloer({
    id: `stoep-${eerste.id}`, soort: 'gang', laag: 'steen',
    vlak: [op(van, 0.9), op(tot, 0.9), op(tot, 2.6), op(van, 2.6)], hoogte: () => 0,
  });
}

/** Zet een ingang neer, met de deur die erbij hoort en de plek waar je binnenkomt. */
export function zetIngang(plaats: Bouwplaats, deur: Deur, deurwerk: Deurwerk) {
  const { id, naam, uit, soort } = deur;
  const maat = maakDeurmaat(deur);
  if (soort === 'draai') {
    bouwDraaideur(plaats, deur, deurwerk);
    legDrempel(plaats, deur, maat);
    hangNaam(plaats, deur, maat, 0.12, DEUR_HOOG + 0.62);
  } else {
    zetGewoneDeur(plaats, deur, maat, deurwerk);
    legDeurvloer(plaats, deur, maat, GEWOON_HALF - 0.1);
  }
  // De gewone deur hoort bij de draaideur ernaast: elke ingang staat één keer in de lijst met bestemmingen.
  if (naam === '') return;
  const [v, u] = maat.op(0, soort === 'draai' ? 1.7 : 1.2);
  plaats.plek({ id: `ingang-${id}`, soort: 'ingang', naam, v, u, y: 0, graden: uit + 180, vloer: `deur-${id}` });
}
