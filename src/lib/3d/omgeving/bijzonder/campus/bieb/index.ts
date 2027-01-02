import * as THREE from 'three';
import { Maaksel } from '../maaksel';
import { dakhoogte, KEGEL, TRAP } from '../maten';
import { maakCampusmateriaal } from '../materiaal';
import { maakGlaspui } from './glaspui';
import { bouwInrichting, bouwStoelen } from './inrichting';
import { bouwKegelbinnen } from './kegelbinnen';
import { maakLichtkaart } from './lichtkaart';
import { maakOpschrift } from './opschrift';
import { HAL_Y, traplijn } from './plan';
import { bouwStudie } from './studie';
import { bouwZaal } from './zaal';

/** Zo dichtbij wordt de binnenkant gebouwd, en pas zo ver weg gaat hij het geheugen weer uit. */
const [BOUW_M, WEG_M] = [110, 170];

/** In stukjes gebouwd: elk beeld één, zodat je er tijdens het lopen niets van merkt. */
const STUKKEN: readonly ((maak: Maaksel) => void)[] = [bouwZaal, bouwKegelbinnen, bouwStoelen, bouwStudie, bouwInrichting];

/** Zolang er binnen niets staat, kijk je tegen donker glas; anders zie je dwars door het dak. */
function maakDonkereDeur(materiaal: THREE.Material): THREE.Mesh {
  const maak = new Maaksel();
  const [a, b] = traplijn(1.006);
  maak.muur(a, b, [HAL_Y, Math.min(HAL_Y + 3.2, dakhoogte(TRAP.deur[0]))], { kleur: '#1d2427', gloed: 0.4 });
  return new THREE.Mesh(maak.bouw(), materiaal);
}

function verwijder(deel: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null) {
  if (!deel) return;
  deel.removeFromParent();
  deel.material.map?.dispose();
  deel.material.dispose();
  deel.geometry.dispose();
}

/** De bibliotheek van binnen. Bestaat alleen als je in de buurt bent. */
export function maakBiebBinnen(stand: { vrij: { value: number }; lampen: { value: number } }, klok: { value: THREE.Vector2 }) {
  const kaart = maakLichtkaart();
  const materiaal = maakCampusmateriaal(stand, klok, false, { value: 0 }, kaart);
  const groep = new THREE.Group();
  const deur = maakDonkereDeur(materiaal);
  const kamers: THREE.Mesh[] = [];
  let glas: ReturnType<typeof maakGlaspui> | null = null;
  let bord: ReturnType<typeof maakOpschrift> = null;
  groep.add(deur);
  function ruimKamersOp() {
    for (const kamer of kamers.splice(0)) {
      kamer.removeFromParent();
      kamer.geometry.dispose();
    }
    verwijder(glas);
    verwijder(bord);
    glas = null;
    bord = null;
    deur.visible = true;
  }
  return {
    groep,
    /** Met de plek van de camera in meters van de campus. Geeft terug of er nog een stuk moet komen. */
    ververs({ x, z }: { x: number; z: number }): boolean {
      const ver = Math.hypot(x - KEGEL.midden[0], z - KEGEL.midden[1]);
      if (ver > WEG_M && kamers.length > 0) ruimKamersOp();
      if (ver > BOUW_M || kamers.length === STUKKEN.length) return false;
      const maak = new Maaksel();
      STUKKEN[kamers.length]!(maak);
      if (kamers.length + 1 === STUKKEN.length) {
        glas = maakGlaspui(maak);
        groep.add(glas);
      }
      const kamer = new THREE.Mesh(maak.bouw(), materiaal);
      kamer.receiveShadow = false;
      kamers.push(kamer);
      groep.add(kamer);
      deur.visible = kamers.length < STUKKEN.length;
      if (!deur.visible) {
        bord = maakOpschrift();
        if (bord) groep.add(bord);
      }
      return deur.visible;
    },
    opruimen() {
      ruimKamersOp();
      deur.geometry.dispose();
      kaart.dispose();
      materiaal.dispose();
    },
  };
}
