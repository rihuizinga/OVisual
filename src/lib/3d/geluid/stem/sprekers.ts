import type { Mengtafel } from '../mix/mengtafel';
import { afstandTot, plaats, type Oor, type Plaatsing } from '../mix/plaatsing';
import { zetVast } from '../mix/richten';
import { MAX_SPREKERS } from '../mix/stemmen';
import { maakStrook, type Strook } from '../mix/stroken';
import type { Plaats } from '../../wereld/typen';
import type { Plek, Zone } from '../typen';
import { plekVan } from '../motor/doorlopend';

const BEREIK = { dichtbij: 1.6, ver: 16 };
/** Wie roept, komt boven de hal uit. */
const ROEPBEREIK = { dichtbij: 3, ver: 28 };
const [VOLUME, UITDOOF_S] = [0.9, 0.05];
/** Tot hier versta je alles; vanaf `ONVERSTAANBAAR_M` hoor je alleen nog dat iemand praat. */
const [VERSTAANBAAR_M, ONVERSTAANBAAR_M] = [3.5, 8];
const ROEP_VERDER = 3;
const [HELDER_HZ, MOMPEL_HZ] = [11_000, 420];

/** Een stem wordt met de afstand sneller dof dan andere geluiden: je luistert mensen niet vanaf de overkant af. */
export function plaatsStem(oor: Oor, plek: Plaats, roept = false): Plaatsing {
  const afstand = afstandTot(oor, plek) / (roept ? ROEP_VERDER : 1);
  const ver = Math.min(1, Math.max(0, (afstand - VERSTAANBAAR_M) / (ONVERSTAANBAAR_M - VERSTAANBAAR_M)));
  const basis = plaats(oor, plek, roept ? ROEPBEREIK : BEREIK);
  return { ...basis, helderHz: Math.min(basis.helderHz, HELDER_HZ * (MOMPEL_HZ / HELDER_HZ) ** ver) };
}

interface Klinkend {
  strook: Strook;
  bron: AudioBufferSourceNode;
  plek: Plek;
  roept?: boolean;
  tot: number;
}

export interface Gesproken {
  buffer: AudioBuffer;
  tempo: number;
  plek: Plek;
  zone: Zone;
  roept?: boolean;
}

/** Speelt gesproken zinnen op de plek van de mond, en loopt mee als iemand beweegt. */
export function maakSprekers(ctx: BaseAudioContext, tafel: Mengtafel) {
  const vrij = Array.from({ length: MAX_SPREKERS }, () => ({ strook: maakStrook(ctx), vanaf: 0 }));
  const klinkend = new Set<Klinkend>();
  const volumeVan = (plaatsing: Plaatsing) => plaatsing.volume * VOLUME;

  function stop(stem: Klinkend) {
    if (!klinkend.delete(stem)) return;
    const nu = ctx.currentTime;
    stem.strook.dicht(nu);
    stem.bron.stop(nu + UITDOOF_S * 4);
    vrij.push({ strook: stem.strook, vanaf: nu + UITDOOF_S * 5 });
  }

  function dichtste(oor: Oor) {
    const ver = (stem: Klinkend) => afstandTot(oor, plekVan(stem.plek));
    return [...klinkend].sort((a, b) => ver(b) - ver(a));
  }

  return {
    /** Geeft terug hoe je de zin meteen afbreekt; null als niemand hem hoort. */
    spreek({ buffer, tempo, plek, zone, roept }: Gesproken, oor: Oor): (() => void) | null {
      const nu = ctx.currentTime;
      const plaatsing = plaatsStem(oor, plekVan(plek), roept);
      if (plaatsing.volume <= 0) return null;
      let baan = vrij.findIndex(({ vanaf }) => vanaf <= nu);
      if (baan < 0) {
        const [verste] = dichtste(oor);
        if (!verste || afstandTot(oor, plekVan(verste.plek)) <= afstandTot(oor, plekVan(plek))) return null;
        stop(verste);
        baan = vrij.length - 1;
      }
      const { strook, vanaf } = vrij.splice(baan, 1)[0]!;
      const begin = Math.max(nu, vanaf);
      const bron = ctx.createBufferSource();
      bron.buffer = buffer;
      zetVast(bron.playbackRate, tempo);
      bron.connect(strook.in);
      strook.begin(plaatsing, volumeVan(plaatsing), tafel.ingang('gesprekken', zone), begin);
      bron.start(begin);
      const stem = { strook, bron, plek, roept, tot: begin + buffer.duration / tempo };
      klinkend.add(stem);
      return () => stop(stem);
    },
    ververs(oor: Oor) {
      const nu = ctx.currentTime;
      for (const stem of klinkend) {
        if (nu > stem.tot) stop(stem);
        else {
          const plaatsing = plaatsStem(oor, plekVan(stem.plek), stem.roept);
          stem.strook.volg(plaatsing, volumeVan(plaatsing), nu);
        }
      }
    },
    /** Of er iemand verstaanbaar dichtbij praat; dan mag de rest zachter. */
    dichtbij: (oor: Oor) => [...klinkend].some(({ plek }) => afstandTot(oor, plekVan(plek)) < ONVERSTAANBAAR_M),
    bezig: () => klinkend.size,
  };
}

export type Sprekers = ReturnType<typeof maakSprekers>;
