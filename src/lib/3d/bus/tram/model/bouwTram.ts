import * as THREE from 'three';
import type { Werk } from '../../../navigatie/werk';
import { maakLichtstand, metBinnenlicht } from '../../../station/basis/binnenlicht';
import { voegSamen, type Vorm } from '../../../station/basis/vormen';
import type { Rijstand } from '../../binnen/ligging';
import { maakLampen } from '../../model/lampen';
import { maakSchermen, type Schermplek } from '../../model/schermen';
import type { Bouwplaats, Voertuigbeeld } from '../../soort/beeld';
import { BAK, BAKKEN, BINNEN, CABINE_M, HALF, HOOG, type Baksoort } from '../maten';
import { bouwBankjes, bouwBinnenwerk } from './binnenwerk';
import { bouwDeurvormen, maakTramdeuren } from './deuren';
import { bouwGlas } from './glas';
import { bouwLampvormen, GLOED } from './lampen';
import { bouwRomp, helling } from './romp';

/** Verder weg zie je niets van het binnenwerk. */
const BINNEN_ZICHT_M = 45;
/** Het licht binnen reikt iets voorbij de wanden; eindigt het er precies op, dan krijgen ze stippels. */
const RUIM_M = 0.03;

const SCHERMEN: Record<Baksoort, readonly Schermplek[]> = {
  kop: [
    { wat: 'voor', maat: [1.4, 0.19], plek: { x: 0, y: 2.6, z: helling(2.6) - 0.02, graden: 0 } },
    { wat: 'binnen', maat: [0.7, 0.3], plek: { x: 0, y: 2.33, z: CABINE_M + 0.04, graden: 180 } },
  ],
  midden: [
    ...[-1, 1].map((kant): Schermplek =>
      ({ wat: 'zij', maat: [0.92, 0.2], plek: { x: kant * (HALF + 0.004), y: 2.62, z: 4.4, graden: kant * 90 } })),
    { wat: 'binnen', maat: [0.7, 0.3], plek: { x: 0, y: 2.32, z: 0.42, graden: 180 } },
  ],
};

interface Bakvorm { romp: Vorm; binnen: Vorm; glas: Vorm }

function* werkBak(soort: Baksoort): Werk<Bakvorm> {
  const romp = bouwRomp(soort);
  yield;
  const heleRomp = voegSamen(romp);
  yield;
  const binnen = bouwBinnenwerk(soort);
  yield;
  binnen.push(...bouwBankjes(soort));
  yield;
  const heelBinnen = voegSamen(binnen);
  yield;
  return { romp: heleRomp, binnen: heelBinnen, glas: bouwGlas(soort) };
}

function maakStoffen() {
  const licht = maakLichtstand();
  licht.halMin.value.set(-BINNEN - RUIM_M, 0.2, -0.1);
  licht.halMax.value.set(BINNEN + RUIM_M, HOOG.plafond + 0.02, BAK + 0.1);
  return {
    lak: metBinnenlicht(new THREE.MeshStandardMaterial({
      vertexColors: true, emissive: '#ffffff', emissiveIntensity: 2.2, side: THREE.DoubleSide,
    }), licht, { lak: true }),
    ruit: new THREE.MeshStandardMaterial({
      color: '#46545a', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, side: THREE.DoubleSide, forceSinglePass: true,
      depthWrite: false,
    }),
  };
}
type Stoffen = ReturnType<typeof maakStoffen>;

function maakBakken(vormen: Record<Baksoort, Bakvorm>, { lak, ruit }: Stoffen) {
  return BAKKEN.map(({ soort, om }) => {
    const { romp, binnen, glas } = vormen[soort];
    const [buiten, interieur, glaswerk] = [new THREE.Mesh(romp, lak), new THREE.Mesh(binnen, lak), new THREE.Mesh(glas, ruit)];
    buiten.castShadow = true;
    glaswerk.renderOrder = 2;
    // Bak 3 en 4 staan andersom; hun begin is dan hun achterkant.
    const inhoud = new THREE.Group().add(buiten, interieur, glaswerk);
    if (om) {
      inhoud.rotation.y = Math.PI;
      inhoud.position.z = BAK;
    }
    return { groep: new THREE.Group().add(inhoud), inhoud, interieur };
  });
}

/** Eén tram van vier bakken die elk hun eigen plek op het spoor hebben. */
function bouwTram(
  vormen: Record<Baksoort, Bakvorm>, deurvormen: ReturnType<typeof bouwDeurvormen>, lampvormen: ReturnType<typeof bouwLampvormen>,
  stoffen: Stoffen,
): Voertuigbeeld {
  const bakken = maakBakken(vormen, stoffen);
  const deuren = maakTramdeuren(deurvormen, stoffen.lak, stoffen.ruit);
  const lampen = maakLampen(lampvormen, GLOED);
  const schermen = maakSchermen(BAKKEN.map(({ soort }) => SCHERMEN[soort]));
  schermen.beelden.forEach((beeld, i) => bakken[i]!.inhoud.add(beeld));
  const [voorlicht, ...achterlicht] = lampen.beelden;
  bakken[0]!.inhoud.add(voorlicht!);
  bakken.at(-1)!.inhoud.add(...achterlicht);
  lampen.zet('achter', 0.6);
  const groep = new THREE.Group().add(...bakken.map((bak) => bak.groep), ...deuren.beelden);
  let [ligt, open]: [Rijstand | null, readonly number[]] = [null, []];
  const zetDeuren = () => ligt?.bakken && deuren.zet(ligt.bakken, open);
  return {
    groep,
    zetOp(stand) {
      stand.bakken?.forEach(({ stand: { x, y, z, hoek } }, i) => {
        bakken[i]!.groep.position.set(x, y, z);
        bakken[i]!.groep.rotation.y = -hoek;
      });
      ligt = stand;
      zetDeuren();
    },
    rol: () => {},
    zetDeuren(nieuw) {
      if (nieuw.length === open.length && nieuw.every((deel, i) => deel === open[i])) return;
      open = nieuw;
      zetDeuren();
    },
    kniel: () => {},
    zetLamp: (naam, sterkte) => void ((naam === 'rijden' || naam === 'remmen') && lampen.zet(naam, sterkte)),
    toon: schermen.toon,
    zetAfstand: (meter) => bakken.forEach(({ interieur }) => (interieur.visible = meter < BINNEN_ZICHT_M)),
    opruimen() {
      for (const deel of [deuren, lampen, schermen]) deel.opruimen();
      groep.removeFromParent();
    },
  };
}

/** Vormen die alle trams delen. Bak 3 en 4 gebruiken die van bak 2 en 1. */
export function* tramplaats(): Werk<Bouwplaats> {
  const vormen = { kop: yield* werkBak('kop'), midden: yield* werkBak('midden') };
  yield;
  const [deurvormen, lampvormen, stoffen] = [bouwDeurvormen(), bouwLampvormen(), maakStoffen()];
  return {
    bouw: () => bouwTram(vormen, deurvormen, lampvormen, stoffen),
    opruimen() {
      const alle = [...Object.values(vormen.kop), ...Object.values(vormen.midden), deurvormen.lijst, deurvormen.glas];
      for (const vorm of [...alle, ...Object.values(lampvormen)]) vorm.dispose();
      stoffen.lak.dispose();
      stoffen.ruit.dispose();
    },
  };
}
