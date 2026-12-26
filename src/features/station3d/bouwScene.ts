import { laadGebouwen } from '@/lib/3d/omgeving/gebouwen';
import { maakGrond } from '@/lib/3d/omgeving/grond';
import { maakLampen } from '@/lib/3d/omgeving/lampen';
import type { Sfeer } from '@/lib/3d/omgeving/sfeer';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import { maakMaterialen, zetKaartkleuren } from '@/lib/3d/spoor/materialen';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { bouwStation } from '@/lib/3d/station/bouwStation';
import type { Plattegrond } from '@/services/ov/types';
import type { Kijkpunt } from './camerastanden';

/** Zet station, grond, gebouwen en lampen op het toneel. */
export function bouwScene(toneel: Toneel, plattegrond: Plattegrond, spoor: string | null) {
  const { scene, vraagBeeld } = toneel;
  const midden = plattegrond.station;
  const naar = maakProjectie(midden);
  const materialen = maakMaterialen();
  const station = bouwStation(plattegrond, naar, spoor ? [spoor] : [], materialen);
  const grond = maakGrond(midden, station.gaten, vraagBeeld);
  const lampen = maakLampen(scene);
  const spoorpunten = [...station.perrons, ...station.treinsporen].flat();
  const gebouwen = laadGebouwen({ midden, luchtfoto: grond.foto, spoorpunten: () => spoorpunten, perrons: station.perrons, toneel });
  scene.add(grond.groep, station.groep, gebouwen.tegels.group);

  return {
    scene,
    naar,
    station,
    gebouwen,
    lampen,
    /** Overzicht en looproute zijn een lichte kaart; bij de trein zie je het echte licht en weer. */
    zetKijkpunt(punt: Kijkpunt, sfeer: Sfeer) {
      const alsKaart = punt === 'station' || punt === 'route';
      toneel.zetLicht(sfeer, alsKaart);
      toneel.zetOnderKap(punt === 'perron');
      grond.alsKaart(alsKaart);
      zetKaartkleuren(materialen, alsKaart);
      gebouwen.zetStijl(alsKaart, sfeer.lampen);
      gebouwen.toonHal(punt === 'route' ? 'trein' : punt);
      lampen.zetSterkte(alsKaart ? 0 : sfeer.lampen);
      // Bij de route telt alleen je eigen weg; andere borden leiden af.
      station.borden.visible = punt !== 'route';
      for (const kap of station.kappen) kap.visible = punt === 'perron' || punt === 'station';
    },
    opruimen() {
      gebouwen.opruimen();
      grond.opruimen();
    },
  };
}
