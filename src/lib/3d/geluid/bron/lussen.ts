import { AANTAL_FLUITEN } from '../klank/weer';
import type { Klanknaam } from '../klank/voorraad';
import type { Bereik } from '../mix/plaatsing';
import { richt } from '../mix/richten';
import { SOORTEN, type Doorlopendsoort, type Soortnaam } from '../soorten/alle';
import type { Bijzonder, Lusbron, Lussoort, Schoen } from '../typen';
import { maakAlgemeen, type Lusrecept } from './algemeen';
import { SCHOENKLANK, STAPKLANKEN, staplengte, stapnaam } from './kort';
import { eigenschap, maakOpMeters } from './opmeters';
import { maakToren, TOREN_NODIG } from './toren';
import { bundel, speelKort, speelLus, type Kist, type Speler } from './speler';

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

/** Elke koffer heeft eigen wieltjes. Je hoort elke tegelnaad, dus het ritme volgt vanzelf hoe hard iemand loopt. */
function maakKoffer(kist: Kist, { wie = 'koffer' }: Lusbron): Speler {
  const [toon, licht, hard] = [0.75 + eigenschap(wie) * 0.6, 0.8 + eigenschap(wie, 1) * 0.5, 0.5 + eigenschap(wie, 2) * 0.5];
  const uit = kist.ctx.createGain();
  const rol = speelLus(kist, 'koffer', uit);
  const TEGEL_M = 0.6;
  const tik = maakOpMeters(() => TEGEL_M, (begin) => {
    speelKort(kist, 'koffertik', uit, { begin, tempo: licht * (0.97 + Math.random() * 0.06), volume: hard });
  }, eigenschap(wie, 3) * TEGEL_M);
  return {
    uit,
    zet(stand) {
      const tempo = deel(stand.sterkte / 1.6);
      richt(rol.volume, tempo, stand.nu, 0.08);
      richt(rol.tempo, toon * (0.8 + 0.25 * tempo), stand.nu, 0.1);
      tik(stand);
    },
    stop: rol.stop,
  };
}

const KEUZE: readonly Schoen[] = ['sneaker', 'sneaker', 'sneaker', 'zool', 'zool', 'hak', 'laars'];
const schoenVan = (wie: string | number) => KEUZE[Math.floor(eigenschap(wie, 7) * KEUZE.length)]!;

/** Voetstappen van iemand anders; iedereen heeft eigen schoenen. */
function maakStappen(kist: Kist, { wie = 'iemand', vloer = 'perron', laag, schoen = schoenVan(wie) }: Lusbron): Speler {
  const uit = kist.ctx.createGain();
  const zool = SCHOENKLANK[schoen];
  const [toon, pas] = [zool.tempo * (0.9 + eigenschap(wie, 4) * 0.2), 0.92 + eigenschap(wie, 5) * 0.16];
  const stap = maakOpMeters((v) => staplengte(v) * pas, (begin) => {
    speelKort(kist, stapnaam(vloer, laag), uit, {
      begin, tempo: toon * (0.96 + Math.random() * 0.08), volume: zool.volume * (0.8 + Math.random() * 0.2),
    });
  }, eigenschap(wie, 6) * 0.7);
  return { uit, zet: stap, stop() {} };
}

const VERWEG: Bereik = { dichtbij: 1, ver: 2 };

const BIJZONDER: Record<Bijzonder, Lusrecept> = {
  geroezemoes: {
    nodig: ['mensenWeinig', 'mensenVeel'], maak: maakGeroezemoes, zone: 'station', belang: 1, hoogstens: 3,
    bereik: { dichtbij: 4, ver: 60 },
    luid: (mensen) => 0.62 * Math.sqrt(deel(mensen / 60)),
  },
  roltrap: { ...effen('roltrap'), zone: 'station', belang: 1, bereik: { dichtbij: 2.5, ver: 28 }, luid: (aan) => 0.42 * deel(aan) },
  liftmotor: { ...effen('liftmotor'), zone: 'station', belang: 1, bereik: { dichtbij: 2, ver: 20 }, luid: (aan) => 0.36 * deel(aan) },
  ventilatie: { ...effen('ventilatie'), zone: 'station', belang: 0.7, bereik: { dichtbij: 5, ver: 45 }, luid: (aan) => 0.32 * deel(aan) },
  koffer: {
    nodig: ['koffer', 'koffertik'], maak: maakKoffer, zone: 'station', belang: 1.5, hoogstens: 3, bereik: { dichtbij: 1.5, ver: 26 },
    luid: (ms) => 0.42 * deel(ms / 0.6),
  },
  stappen: {
    nodig: STAPKLANKEN, maak: maakStappen, zone: 'station', belang: 1.1, hoogstens: 3, bereik: { dichtbij: 1.5, ver: 16 },
    luid: (ms) => (ms > 0.15 ? 0.26 : 0),
  },
  rails: { ...effen('railzang'), zone: 'station', belang: 1.4, bereik: { dichtbij: 9, ver: 40 }, luid: (hoe) => 0.12 * deel(hoe) },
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
  toren: {
    nodig: TOREN_NODIG, maak: maakToren, zone: 'lucht', belang: 1.2, bereik: { dichtbij: 18, ver: 480 },
    luid: (slaat) => 0.55 * deel(slaat),
  },
};

const algemeen = Object.fromEntries((Object.keys(SOORTEN) as Soortnaam[]).filter((naam) => SOORTEN[naam].aard !== 'kort')
  .map((naam) => [naam, maakAlgemeen(naam)])) as Record<Doorlopendsoort, Lusrecept>;

export const LUSSEN: Record<Lussoort, Lusrecept> = { ...BIJZONDER, ...algemeen };
