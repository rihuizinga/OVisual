import * as THREE from 'three';
import { bouwFiets, type Fiets, type Fietsbeeld, type Fietstype } from '../../fiets';
import { maakFietsmateriaal } from '../../fiets/vorm/materiaal';
import { maakPersonages } from '../../personage/personages';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Houding, Plaats } from '../typen';

const KLEUREN = ['#1f3a34', '#22303f', '#7d1f24', '#26282b', '#b9b3a4', '#3f5a6b', '#6a7f3a', '#8c5a2b'];

export interface Berijder {
  soort: Fietstype;
  uiterlijk: Uiterlijk;
}

/** Eén vorm voor iedereen die hem gebruikt; `van[n]` geeft de stand van exemplaar `n`, dat bij fietser `wie[n]` hoort. */
interface Gietsel {
  naar: THREE.InstancedMesh;
  van: THREE.Mesh[];
  wie: number[];
}

const gelijk = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => ['position', 'color'].every((naam) => {
  const [een, ander] = [a.getAttribute(naam)?.array, b.getAttribute(naam)?.array];
  return een?.length === ander?.length && (!een || een.every((waarde, i) => waarde === ander![i]));
});

/** Wielen en trappers zijn bij de meeste fietsen gelijk en worden dan samen getekend. */
function giet(mallen: readonly Fiets[]): { delen: Gietsel[]; licht: Gietsel } {
  const vormen: Omit<Gietsel, 'naar'>[] = [];
  mallen.forEach((mal, i) => mal.groep.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh) || !deel.visible) return;
    let vorm = vormen.find(({ van }) => van[0]!.material === deel.material && gelijk(van[0]!.geometry, deel.geometry));
    if (!vorm) vormen.push(vorm = { van: [], wie: [] });
    vorm.van.push(deel);
    vorm.wie.push(i);
  }));
  const maak = ({ van, wie }: Omit<Gietsel, 'naar'>): Gietsel => {
    const naar = new THREE.InstancedMesh(van[0]!.geometry, van[0]!.material, van.length);
    wie.forEach((i, n) => naar.setColorAt(n, new THREE.Color(KLEUREN[i % KLEUREN.length])));
    naar.castShadow = van[0]!.castShadow;
    // De fietsers rijden overal; de grens van één plek klopt dus nooit.
    naar.frustumCulled = false;
    naar.count = 0;
    return { naar, van, wie };
  };
  return { delen: vormen.map(maak), licht: maak({ van: mallen.map(({ lichtvlek }) => lichtvlek), wie: mallen.map((_, i) => i) }) };
}

/**
 * Tekent alle fietsers samen. Van elke soort fiets is er één, die als mal voor iedereen om de beurt in de goede stand wordt gezet:
 * zo kosten tien fietsers net zoveel tekenopdrachten als één.
 */
export function maakFietsersbeeld(berijders: readonly Berijder[]) {
  const materiaal = maakFietsmateriaal();
  const soorten = new Map(berijders.map(({ soort }) => [soort, bouwFiets(soort, { kleur: '#ffffff', materiaal, fijn: 1, geladen: true })]));
  const mallen = berijders.map(({ soort }) => soorten.get(soort)!);
  const personages = maakPersonages(berijders.map(({ uiterlijk }) => uiterlijk), { zuinig: true });
  const gegoten = giet(mallen);
  const delen = [...gegoten.delen, gegoten.licht];
  const lichtvlekken = gegoten.licht.naar;
  lichtvlekken.visible = false;
  const groep = new THREE.Group().add(personages.groep, ...delen.map(({ naar }) => naar));

  return {
    groep,
    zetLicht(sterkte: number) {
      materiaal.zetLicht(sterkte);
      lichtvlekken.visible = sterkte > 0;
    },
    /** Zet fietser `i` neer en geeft de houding van wie erop zit. */
    zet(i: number, stand: Fietsbeeld, sec: number): Houding {
      const mal = mallen[i]!;
      mal.zetStand(stand);
      mal.groep.updateMatrixWorld(true);
      for (const { van, naar, wie } of delen) wie.forEach((een, n) => een === i && naar.setMatrixAt(n, van[n]!.matrixWorld));
      const { x, y, z, hoek, snelheid } = stand;
      const houding: Houding = { x, y, z, hoek, snelheid, gebaar: 'fietsen' };
      personages.zet(i, { ...houding, fiets: { greep: mal.grepen() } }, sec);
      return houding;
    },
    klaar(oog: Plaats, aantal: number) {
      for (const { naar, wie } of delen) {
        naar.count = wie.filter((i) => i < aantal).length;
        naar.instanceMatrix.needsUpdate = true;
      }
      personages.klaar(oog);
    },
    opruimen() {
      groep.removeFromParent();
      personages.opruimen();
      for (const { naar } of delen) naar.dispose();
      soorten.forEach((mal) => mal.opruimen());
    },
  };
}
