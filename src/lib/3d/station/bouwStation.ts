import * as THREE from 'three';
import { zelfdeSpoor } from '@/lib/spoor';
import type { Plattegrond } from '@/services/ov/types';
import { bouwSporen } from '../spoor/bouwSporen';
import { maakSpoorbord } from '../borden/maakBord';
import type { Materialen } from '../spoor/materialen';
import type { Punt } from '../spoor/spoorpad';
import { herhaal, plaat } from '../spoor/vlakken';
import { ligtIn, PERRON_Y, VERDIEPING_M, type Projectie } from '../spoor/wereld';
import { bouwKappen } from './bouwKappen';
import { bouwPijlborden, bouwTrappen, maakTrappen, trapgat } from './bouwTrappen';
import { straatlaag } from './lagen';
import { binnenkant, lengteas } from './vorm';

const VEILIGE_RAND_M = 0.9;
const TRAMPERRON_Y = 0.5;
const BORD_Y = 6.8;

interface Vlak {
  vlak: Punt[];
  soort: Plattegrond['perrons'][number]['soort'];
}

const binnen = (gat: Punt[], vlak: Punt[]) => gat.every((punt) => ligtIn(punt, vlak));

/** Trappen waarvan alleen de plek bekend is, als treden plat op de grond. */
function bouwVlakkeTrappen(vlakken: { vlak: Punt[]; opPerron: boolean }[], materialen: Materialen): THREE.Object3D[] {
  const treden = vlakken.flatMap(({ vlak, opPerron }) => {
    const { midden, richting, half } = lengteas(vlak);
    const [y, hoek] = [(opPerron ? PERRON_Y : 0) + 0.04, Math.atan2(-richting[1], richting[0])];
    return Array.from({ length: Math.floor((half * 2) / 0.6) }, (_, i) => {
      const langs = -half + 0.3 + i * 0.6;
      return { x: midden[0] + richting[0] * langs, y, z: midden[1] + richting[1] * langs, hoek };
    });
  });
  return [
    ...vlakken.map(({ vlak, opPerron }) => plaat(vlak, { onder: opPerron ? PERRON_Y : 0, dikte: 0.03, materiaal: materialen.trap })),
    herhaal(new THREE.BoxGeometry(0.22, 0.05, 1.6), materialen.trede, treden),
  ];
}

function bouwPerrons(vlakken: Vlak[], alleGaten: Punt[][], materialen: Materialen): THREE.Object3D[] {
  return vlakken.flatMap(({ vlak, soort }) => {
    const gaten = alleGaten.filter((gat) => binnen(gat, vlak));
    const perron = plaat(vlak, { onder: 0, dikte: soort === 'trein' ? PERRON_Y : TRAMPERRON_Y, materiaal: materialen.perron, gaten });
    if (soort !== 'trein') return [perron];
    const strepen = binnenkant(vlak, VEILIGE_RAND_M, VEILIGE_RAND_M + 0.12);
    return [perron, ...strepen.map((streep) => plaat(streep, { onder: PERRON_Y, dikte: 0.015, materiaal: materialen.rand }))];
  });
}

/** Schacht onder een trap naar beneden, open aan de bovenkant. */
function bouwSchacht(gat: Punt[], { onzichtbaar, schacht }: Materialen): THREE.Mesh {
  return plaat(gat, { onder: -VERDIEPING_M, dikte: VERDIEPING_M + PERRON_Y - 0.02, materiaal: [onzichtbaar, schacht] });
}

function bouwBorden(nummers: Plattegrond['nummers'], naar: Projectie, eigen: string[]): THREE.Object3D[] {
  return nummers.filter(({ soort }) => soort !== 'metro').map(({ nummer, plek, soort }) => {
    const isEigen = soort === 'trein' && eigen.some((spoor) => zelfdeSpoor(spoor, nummer));
    const bord = maakSpoorbord(nummer, isEigen ? 'eigen' : 'gewoon', soort === 'tram' ? 'tram' : 'spoor');
    const [x, z] = naar([plek.lat, plek.lng]);
    bord.position.set(x, BORD_Y, z);
    return bord;
  });
}

export interface Stationsdelen {
  groep: THREE.Group;
  trappen: THREE.Object3D;
  perrons: Punt[][];
  treinsporen: Punt[][];
  /** Openingen voor trappen naar beneden; de grond moet daar ook open zijn. */
  gaten: Punt[][];
  kappen: THREE.Object3D[];
  /** Spoornummers en pijlen bij trappen. */
  borden: THREE.Object3D;
  pijlborden: THREE.Object3D;
  spoorborden: THREE.Object3D;
}

/** three.js meldt een fout als je niets toevoegt; een station zonder trappen heeft geen pijlborden. */
function groepeer(delen: THREE.Object3D[]): THREE.Group {
  const groep = new THREE.Group();
  if (delen.length > 0) groep.add(...delen);
  return groep;
}

const bovengronds = <T extends { hoogte: number }>(lijst: T[]) => lijst.filter(({ hoogte }) => hoogte >= 0);

export function bouwStation(kaart: Plattegrond, naar: Projectie, eigen: string[], materialen: Materialen): Stationsdelen {
  const plattegrond = straatlaag(kaart);
  const lijnen = bovengronds(plattegrond.sporen).map(({ soort, lijn }) => ({ soort, lijn: lijn.map(naar) }));
  const vlakken = bovengronds(plattegrond.perrons).map(({ vlak, soort }) => ({ soort, vlak: vlak.map(naar) }));
  const perrons = vlakken.filter(({ soort }) => soort === 'trein').map(({ vlak }) => vlak);

  const opgangen = maakTrappen(plattegrond.opgangen, naar);
  const gaten = opgangen
    .filter(({ richting }) => richting === 'omlaag')
    .map(trapgat)
    .filter((gat) => perrons.some((perron) => binnen(gat, perron)));
  // Bekende trappen worden echte trappen; teken alleen de overige als vlak.
  const vlakkeTrappen = plattegrond.trappen
    .map(({ vlak }) => vlak.map(naar))
    .map((vlak) => ({ vlak, opPerron: perrons.some((perron) => ligtIn(vlak[0]!, perron)) }))
    .filter(({ opPerron }) => !opPerron || opgangen.length === 0);
  const kappen = bouwKappen(plattegrond.kappen.map(({ vlak }) => vlak.map(naar)), materialen);

  const borden = new THREE.Group();
  const pijlborden = groepeer(bouwPijlborden(opgangen));
  const spoorborden = groepeer(bouwBorden(plattegrond.nummers, naar, eigen));
  borden.add(pijlborden, spoorborden);

  const groep = new THREE.Group();
  const trappen = bouwTrappen(opgangen, materialen);
  groep.add(
    trappen,
    ...gaten.map((gat) => bouwSchacht(gat, materialen)),
    ...bouwSporen(lijnen.map(({ lijn }) => lijn), materialen),
    ...bouwPerrons(vlakken, gaten, materialen),
    ...bouwVlakkeTrappen(vlakkeTrappen, materialen),
    ...kappen,
    borden,
  );
  const treinsporen = lijnen.filter(({ soort }) => soort === 'trein').map(({ lijn }) => lijn);
  return { groep, trappen, perrons, treinsporen, gaten, kappen, borden, pijlborden, spoorborden };
}
