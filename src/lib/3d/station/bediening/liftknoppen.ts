import * as THREE from 'three';
import type { Bouwplaats } from '../basis/bouwplaats';
import { doos } from '../basis/vormen';
import { licht } from '../onderdelen/verven';
import { SCHACHT, type Liftplan } from '../verticaal/lift';
import { doe } from './opstelling';

const [HALF_V, HALF_U] = [SCHACHT[0] / 2, SCHACHT[1] / 2];

/** Naam van een verdieping zoals je hem op de knop zou lezen. */
function verdieping({ stops, sporen = [] }: Liftplan, i: number): string {
  if (i === 0) return 'Naar de uitgang';
  return i === stops.length - 1 ? `Naar spoor ${sporen.join(' en ')}` : 'Naar de tussenverdieping';
}

/** Knoppen naast elke liftdeur en in de cabine. De knop licht op tot de lift er is. */
export function maakLiftknoppen(plaats: Bouwplaats, plan: Liftplan) {
  const { id, v, u, stops } = plan;
  const lift = plaats.liften.find((deel) => deel.id === id)!;
  const wereld = (dv: number, y: number, du: number) => {
    const [x, z] = plaats.stelsel.naarWereld(v + dv, u + du);
    return { x, y, z };
  };
  const lampen = stops.map(({ y, kant }) => {
    const vorm = doos([0.012, 0.075, 0.075], [v + kant * (HALF_V + 0.088), y + 1.0425, u + 0.78], licht('#ff9a1f', 0.45));
    const lamp = new THREE.Mesh(vorm, plaats.materialen.lak);
    lamp.visible = false;
    return lamp;
  });
  const naar = stops.map((_, i) => doe(`naar-${i}`, verdieping(plan, i), 'drukken', () => lift.roep(i)));
  stops.forEach(({ y, kant }, i) => {
    const roep = doe('roep', 'Lift roepen', 'drukken', () => {
      lift.roep(i);
      lampen[i]!.visible = true;
    });
    plaats.bedienbaar.push({
      id: `liftknop-${id}-${i}`,
      naam: 'Liftknop',
      plek: () => wereld(kant * (HALF_V + 0.08), y + 1.08, 0.78),
      sta: () => ({ ...wereld(kant * (HALF_V + 0.7), y, 0.78), hoek: plaats.stelsel.hoek((kant * -Math.PI) / 2) }),
      bereik: 1.1,
      handelingen: () => (lift.open(i) || lampen[i]!.visible ? [] : [roep]),
      reden: () => (lift.open(i) ? 'De lift staat er' : lampen[i]!.visible ? 'De lift komt eraan' : null),
    });
  });
  plaats.bedienbaar.push({
    id: `cabine-${id}`,
    naam: 'Knoppen in de lift',
    plek: () => wereld(0.3, lift.hoogte() + 1.2, HALF_U - 0.22),
    // Krap genoeg dat je er buiten de glazen schacht niet bij kunt.
    bereik: 1.5,
    handelingen: () => naar.filter((_, i) => !lift.open(i)),
  });
  plaats.bewegers.push({
    laag: 'onder',
    altijd: true,
    groep: new THREE.Group().add(...lampen),
    ververs: () => lampen.forEach((lamp, i) => lamp.visible && lift.open(i) && (lamp.visible = false)),
  });
}
