import { AANTAL_FLUITEN } from '../klank/weer';
import type { Klanknaam } from '../klank/voorraad';
import type { Bereik } from '../mix/plaatsing';
import { richt } from '../mix/richten';
import type { Lussoort, Zone } from '../typen';
import { bundel, speelKort, speelLus, type Kist, type Speler } from './speler';

export interface Lusrecept {
  nodig: readonly Klanknaam[];
  bereik: Bereik;
  zone: Zone;
  belang: number;
  /** Hoe hard het van dichtbij is, van 0 tot 1. */
  luid: (sterkte: number) => number;
  maak: (kist: Kist) => Speler;
}

const deel = (x: number) => Math.min(1, Math.max(0, x));

/** Geluid dat alleen harder of zachter wordt. */
const effen = (naam: Klanknaam) => ({
  nodig: [naam],
  maak: (kist: Kist) => bundel(kist.ctx, (uit) => [speelLus(kist, naam, uit, 1)], () => {}),
});

/** Bij weinig mensen hoor je losse stemmen, bij veel een zee van geluid. */
function maakGeroezemoes(kist: Kist): Speler {
  const lussen = (uit: GainNode) => [speelLus(kist, 'mensenWeinig', uit), speelLus(kist, 'mensenVeel', uit)];
  return bundel(kist.ctx, lussen, ({ sterkte, nu }, [weinig, veel]) => {
    const vol = deel((sterkte - 5) / 20);
    richt(weinig!.volume, Math.sqrt(1 - vol), nu, 0.4);
    richt(veel!.volume, Math.sqrt(vol), nu, 0.4);
  });
}

function maakRegen(kist: Kist): Speler {
  return bundel(kist.ctx, (uit) => [speelLus(kist, 'regenruis', uit), speelLus(kist, 'druppels', uit)], ({ sterkte, nu }, [ruis, tik]) => {
    richt(ruis!.volume, 0.25 + 0.75 * sterkte, nu, 0.5);
    richt(tik!.volume, 1 - 0.5 * sterkte, nu, 0.5);
  });
}

/** Rollen, ventilatie en trillen van de trein waar je zelf in zit. */
function maakInterieur(kist: Kist): Speler {
  const lussen = (uit: GainNode) => [speelLus(kist, 'gerommel', uit), speelLus(kist, 'ventilatie', uit, 0.6)];
  return bundel(kist.ctx, lussen, ({ sterkte, nu }, [rijden]) => {
    const tempo = deel(sterkte / 39);
    richt(rijden!.volume, tempo ** 0.8, nu, 0.2);
    richt(rijden!.tempo, 0.7 + 0.5 * tempo, nu, 0.2);
  });
}

/** Af en toe een vogel, soms links en soms rechts. Overdag vaker dan in de schemer. */
function maakVogels(kist: Kist): Speler {
  const uit = kist.ctx.createGain();
  const kanten = [-0.7, 0.1, 0.75].map((pan) => {
    const kant = kist.ctx.createStereoPanner();
    kant.pan.value = pan;
    kant.connect(uit);
    return kant;
  });
  let wacht = 0.4;
  const kies = (n: number) => Math.floor(Math.random() * n);
  return {
    uit,
    zet({ sec, nu, sterkte }) {
      wacht -= sec;
      if (wacht > 0 || sterkte <= 0) return;
      const soort = `vogel${kies(AANTAL_FLUITEN)}` as Klanknaam;
      const duur = speelKort(kist, soort, kanten[kies(3)]!, {
        begin: nu + 0.02, volume: 0.35 + Math.random() * 0.65, tempo: 0.88 + Math.random() * 0.24,
      });
      wacht = duur + 0.3 + (Math.random() * 3.5) / Math.max(0.2, sterkte);
    },
    stop() {},
  };
}

const VERWEG: Bereik = { dichtbij: 1, ver: 2 };

export const LUSSEN: Record<Lussoort, Lusrecept> = {
  geroezemoes: {
    nodig: ['mensenWeinig', 'mensenVeel'], maak: maakGeroezemoes, zone: 'station', belang: 1, bereik: { dichtbij: 4, ver: 60 },
    luid: (mensen) => 0.62 * Math.sqrt(deel(mensen / 60)),
  },
  roltrap: { ...effen('roltrap'), zone: 'station', belang: 1, bereik: { dichtbij: 2.5, ver: 28 }, luid: (aan) => 0.42 * deel(aan) },
  liftmotor: { ...effen('liftmotor'), zone: 'station', belang: 1, bereik: { dichtbij: 2, ver: 20 }, luid: (aan) => 0.36 * deel(aan) },
  ventilatie: { ...effen('ventilatie'), zone: 'station', belang: 0.7, bereik: { dichtbij: 5, ver: 45 }, luid: (aan) => 0.32 * deel(aan) },
  koffer: {
    nodig: ['koffer'], zone: 'station', belang: 1.2, bereik: { dichtbij: 1.5, ver: 22 }, luid: (ms) => 0.42 * deel(ms / 1.6),
    maak: (kist) => bundel(kist.ctx, (uit) => [speelLus(kist, 'koffer', uit, 1)], ({ sterkte, nu }, [rol]) =>
      richt(rol!.tempo, Math.min(1.8, Math.max(0.5, sterkte / 1.4)), nu, 0.1)),
  },
  interieur: {
    nodig: ['gerommel', 'ventilatie'], maak: maakInterieur, zone: 'trein', belang: 2, bereik: VERWEG,
    luid: (ms) => 0.4 + 0.25 * deel(ms / 39),
  },
  wind: {
    nodig: ['wind'], zone: 'lucht', belang: 0.8, bereik: VERWEG, luid: (kracht) => 0.75 * deel(kracht) ** 1.2,
    maak: (kist) => bundel(kist.ctx, (uit) => [speelLus(kist, 'wind', uit, 1)], ({ sterkte, nu }, [ruis]) =>
      richt(ruis!.tempo, 0.8 + 0.5 * deel(sterkte), nu, 0.8)),
  },
  regen: {
    nodig: ['regenruis', 'druppels'], maak: maakRegen, zone: 'lucht', belang: 0.9, bereik: VERWEG,
    luid: (kracht) => 0.6 * Math.sqrt(deel(kracht)),
  },
  vogels: {
    nodig: ['vogel0', 'vogel1', 'vogel2', 'vogel3'], maak: maakVogels, zone: 'lucht', belang: 0.8, bereik: VERWEG,
    luid: (licht) => 0.3 * deel(licht),
  },
};
