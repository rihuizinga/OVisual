import * as THREE from 'three';
import { maakLampen, zetGloed } from '@/lib/3d/licht/lampen';
import type { Sfeer } from '@/lib/3d/licht/sfeer';
import { laadGebouwen } from '@/lib/3d/omgeving/gebouwen';
import { maakGrond } from '@/lib/3d/omgeving/grond';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import { maakMaterialen } from '@/lib/3d/spoor/materialen';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { bouwOnderstation } from '@/lib/3d/station/bouwOnderstation';
import { bouwStation } from '@/lib/3d/station/bouwStation';
import { isOndergronds } from '@/lib/3d/station/lagen';
import type { Plattegrond } from '@/services/ov/types';
import { isVanBoven, type Kijkpunt } from './camerastanden';

/** Van bovenaf zijn borden op ware grootte niet te lezen. */
const BORD_VAN_BOVEN = 6.5;

/** Groter en door het dak heen zichtbaar, zodat je de sporen ook van boven herkent. */
function zetVanBoven(bord: THREE.Object3D, vanBoven: boolean) {
  if (!(bord instanceof THREE.Sprite)) return;
  const maat = (bord.userData.maat ??= bord.scale.clone()) as THREE.Vector3;
  const diep = (bord.userData.diep ??= { test: bord.material.depthTest }) as { test: boolean };
  bord.scale.copy(maat).multiplyScalar(vanBoven ? BORD_VAN_BOVEN : 1);
  bord.material.depthTest = !vanBoven && diep.test;
  bord.renderOrder = vanBoven ? 12 : 0;
}

/** Zet station, grond, gebouwen en lampen op het toneel. */
export function bouwScene(toneel: Toneel, plattegrond: Plattegrond, spoor: string | null) {
  const { scene, vraagBeeld } = toneel;
  const midden = plattegrond.station;
  const naar = maakProjectie(midden);
  const materialen = maakMaterialen();
  const eigen = spoor ? [spoor] : [];
  const straat = bouwStation(plattegrond, naar, eigen, materialen);
  const diep = isOndergronds(plattegrond) ? bouwOnderstation(plattegrond, naar, eigen, materialen) : null;
  const grond = maakGrond(midden, straat.gaten, vraagBeeld);
  const lampen = maakLampen(scene);
  const spoorpunten = [...straat.perrons, ...straat.treinsporen].flat();
  const gebouwen = laadGebouwen({ midden, luchtfoto: grond.foto, spoorpunten: () => spoorpunten, perrons: straat.perrons, toneel });
  scene.add(grond.groep, straat.groep, gebouwen.tegels.group);
  if (diep) scene.add(diep.groep);
  let laatste: { punt: Kijkpunt; sfeer: Sfeer } | null = null;

  function zetKijkpunt(punt: Kijkpunt, sfeer: Sfeer) {
    laatste = { punt, sfeer };
    const vanBoven = isVanBoven(punt);
    const opOoghoogte = punt === 'binnen' || punt === 'loop' || punt === 'coupe';
    const onder = diep !== null && !vanBoven;
    if (diep) diep.groep.visible = onder;
    for (const deel of [grond.groep, straat.groep, gebouwen.tegels.group]) deel.visible = !onder;
    toneel.zetLicht(sfeer, onder);
    toneel.zetOnderKap(opOoghoogte);
    gebouwen.zetLampen(sfeer.lampen);
    gebouwen.toonHal(punt !== 'route' && punt !== 'trein');
    const sterkte = onder ? 1 : sfeer.lampen;
    lampen.zetSterkte(sterkte);
    zetGloed(scene, sterkte);
    // Bij de route telt alleen je eigen weg; andere borden leiden af.
    straat.borden.visible = punt !== 'route';
    straat.pijlborden.visible = !vanBoven;
    straat.spoorborden.children.forEach((bord) => zetVanBoven(bord, vanBoven));
    for (const kap of straat.kappen) kap.visible = opOoghoogte;
  }

  return {
    naar,
    /** De laag waar de treinen stoppen. */
    station: diep ?? straat,
    gebouwen,
    lampen,
    zetKijkpunt,
    /** In een gang onder het spoor zie je alleen de trappen nog. */
    zetInGang(aan: boolean) {
      if (diep) return;
      for (const deel of [grond.groep, gebouwen.tegels.group]) deel.visible = !aan;
      for (const deel of straat.groep.children) deel.visible = !aan || deel === straat.trappen;
      if (aan && laatste) toneel.zetLicht(laatste.sfeer, true);
      else if (laatste) zetKijkpunt(laatste.punt, laatste.sfeer);
    },
    opruimen() {
      gebouwen.opruimen();
      grond.opruimen();
    },
  };
}
