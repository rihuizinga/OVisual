import * as THREE from 'three';
import { zetTreinkijk } from '@/lib/3d/materiaal/doorkijk';
import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import { klem, kortsteDraai, meng, vloeiend } from '@/lib/rekenen/getal';
import { HELLING } from '../meekijken';
import type { Plaats } from '../typen';
import type { Kijkrichting } from '../volgcamera';
import { BEGIN_M } from '../zoom';

/** Wat de camera van een trein, of een ander smal voertuig, moet weten. */
export type Rijtuig = Pick<Treinwereld, 'naarTrein' | 'naarWereld' | 'hoekInWereld' | 'vrijBinnen'>;

/** Zo ver achter je loopt hij mee; met zoomen kan dat iets dichterbij of verder weg. */
const [ACHTER_M, DICHTST_M, VERST_M] = [3.1, 2.3, 3.8];
/** Verder van het midden van de trein komt hij niet: dan vult de zijwand het beeld. */
const ZIJ_M = 1.05;
/** Dichterbij dan dit hoort hij niet te staan, ook niet als je vlak langs de wand loopt, zoals op een trap. */
const NIET_DICHTER_M = 1.3;
/** Zo ver van het midden sta je in de deuropening, en zo ver blijft hij daar minstens van je af. */
const [IN_DEUR_M, IN_DEUR_AF_M] = [0.9, 1.9];
/** Als je dwars op het gangpad staat, draait hij maar zo ver mee: dan blijft hij achter je, maar in het gangpad. */
const DWARS = 0.6;
/** Pas als je zo ver bent omgedraaid, zwaait hij naar de andere kant van het gangpad. */
const OM_HOEK = 1.66;
/** Hoogtes boven je voeten, de fijnste eerst; op een trap is boven of onder je soms meer plek. */
const HOOGTES_M = [1.75, 1.6, 1.45, 1.9, 2.1, 1.3, 2.4, 1.1, 2.7, 0.9, 3];
/** Zwaait hij vlak langs je, dan liever over je heen als daar plek is, zoals op een trap: nooit om je gezicht heen. */
const VLAKBIJ_M = [2.6, 2.4, 2.2, ...HOOGTES_M];
/** Zoveel lucht houdt hij boven zich vrij, anders is het plafond een groot deel van het beeld. */
const PLAFOND_M = 0.25;
/** Daar kijkt hij naar: je middel, dan zie je je hoofd, je voeten en weinig plafond. Vlak langs je, tijdens het zwaaien, iets hoger. */
const [KIJK_M, KIJK_DICHTBIJ_M] = [0.95, 1.2];
/** Zo ver kun je zelf omhoog en omlaag kijken zonder dat je uit beeld loopt. */
const EIGEN_HELLING = 0.22;
/** Hoe vlug hij draait, van hoogte wisselt en dichterbij komt. */
const VLUG = { hoek: 10, hoogte: 7, afstand: 5 };
/** Harder zwaait hij niet, in radialen en in meters per seconde: anders voelt omdraaien als een sprong. */
const [HARDST_ZWAAIEN, HARDST_MPS] = [6, 14];
/** Zo lang duurt het schuiven van en naar de gewone camera. */
const WISSEL_S = 0.6;
/** Je ogen zijn bij het opstaan nooit verder van je voeten dan dit. */
const VLAK_M = 2.2;
/** Binnen kijk je wat breder. */
export const GANG_FOV = 64;

const naar = (nu: number, doel: number, sec: number, vlug: number) => meng(nu, doel, 1 - Math.exp(-sec * vlug));

/** Naar welke kant van het gangpad je kijkt, en hoe schuin de camera achter je hangt. Hoek 0 is dwars, een kwartslag is langs de trein. */
export function maakGanghoek() {
  let kant = 0;
  return (hoek: number): number => {
    const as = Math.PI / 2;
    if (kant === 0 || Math.abs(kortsteDraai(hoek - kant * as)) > OM_HOEK) kant = Math.sin(hoek) < 0 ? -1 : 1;
    const schuin = kortsteDraai(hoek - kant * as);
    return kant * as + schuin * (1 - (1 - DWARS) * klem(Math.abs(schuin) / as));
  };
}

/** Ruimte van je personage tot waar de camera aan die kant nog mag staan. */
const ruimteOpzij = (kant: number, opzij: number) => ZIJ_M - Math.sign(kant) * klem(opzij, -ZIJ_M + 0.1, ZIJ_M - 0.1);

/** Sta je dicht bij de wand, dan blijft de camera meer in de lengte van de trein; anders staat hij in je nek. */
export function langsWand(hoek: number, opzij: number): number {
  const hoogst = klem(ruimteOpzij(Math.cos(hoek), opzij) / NIET_DICHTER_M);
  if (Math.abs(Math.cos(hoek)) <= hoogst) return hoek;
  const as = Math.sin(hoek) < 0 ? -Math.PI / 2 : Math.PI / 2;
  return as + Math.sign(kortsteDraai(hoek - as)) * Math.asin(hoogst);
}

/** Hoe hard hij nu mag zwaaien. Langs de zijwand schuift hij per graad veel verder op dan vrij achter je. */
function hardst({ hoek, afstand }: Stand): number {
  const bijWand = Math.abs(Math.cos(hoek)) * afstand > ZIJ_M * 0.8;
  return Math.min(HARDST_ZWAAIEN, HARDST_MPS / (bijWand ? Math.max(afstand, afstand ** 2 / ZIJ_M) : afstand));
}

/** Schuift van de ene plek naar de andere om je heen, en niet dwars door je heen. Beide gezien vanaf jou. */
export function omJouHeen(van: THREE.Vector3, naar: Readonly<Plaats>, deel: number): THREE.Vector3 {
  const [hoek, doel] = [Math.atan2(van.x, van.z), Math.atan2(naar.x, naar.z)];
  const ver = meng(Math.hypot(van.x, van.z), Math.hypot(naar.x, naar.z), deel);
  const nu = hoek + kortsteDraai(doel - hoek) * deel;
  return van.set(Math.sin(nu) * ver, meng(van.y, naar.y, deel), Math.cos(nu) * ver);
}

interface Stand {
  hoek: number;
  afstand: number;
  hoogte: number;
}

/** Waar de camera hoort te staan, in de rechte trein: achter je in het gangpad, zo hoog als het plafond daar toelaat. */
export function kiesPlek({ naarTrein, vrijBinnen }: Rijtuig, ik: Plaats, hoek: number, gewenst: number): Stand {
  const { langs, opzij, hoogte } = naarTrein(ik);
  const zij = Math.cos(hoek);
  const ruimte = ruimteOpzij(zij, opzij) / Math.max(0.01, Math.abs(zij));
  // Sta je in de deur, dan mag hij even door de wand: die valt weg, en tegen je rug aan zie je niets.
  const verst = Math.min(gewenst, Math.abs(opzij) > IN_DEUR_M ? Math.max(ruimte, IN_DEUR_AF_M) : ruimte);
  for (let afstand = verst; afstand > verst * 0.6; afstand -= 0.3) {
    const plek = { langs: langs - Math.sin(hoek) * afstand, opzij: opzij + zij * afstand };
    const vrij = (h: number) => [-0.1, 0, PLAFOND_M].every((extra) => vrijBinnen({ ...plek, hoogte: hoogte + h + extra }));
    const past = (afstand < NIET_DICHTER_M ? VLAKBIJ_M : HOOGTES_M).find(vrij);
    if (past !== undefined) return { hoek, afstand, hoogte: past };
  }
  return { hoek, afstand: verst, hoogte: HOOGTES_M[0]! };
}

/**
 * De camera in een smal voertuig. Hij duwt zich niet tegen je rug als er iets achter je staat, maar blijft op afstand in het gangpad;
 * wat dan voor je staat, zoals een stoel, een paal of een wand, valt weg (`doorkijk.ts`). Draai je om, dan zwaait hij door het gangpad mee.
 */
export function maakGangcamera(camera: THREE.PerspectiveCamera) {
  const [plek, draai, blik] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.PerspectiveCamera()];
  blik.up.set(0, 1, 0);
  /** Waar hij het laatst stond, gezien vanaf jou: zo kan hij om je heen naar de gewone camera draaien. */
  const vanJou = new THREE.Vector3();
  let nu: Stand | null = null;
  let kies = maakGanghoek();
  let deel = 0;
  /** Waar je ogen waren toen je opstond; van daar gaat hij recht naar achteren. */
  const ogen = new THREE.Vector3();
  let [staatOp, vanOgen] = [false, false];

  function volg(sec: number, trein: Rijtuig, ik: Plaats, kijk: Kijkrichting, zoom: number) {
    const lokaal = trein.naarTrein(ik);
    const doel = langsWand(kies(kortsteDraai(kijk.hoek - trein.hoekInWereld(lokaal.langs, 0))), lokaal.opzij);
    const gewenst = klem((ACHTER_M * zoom) / BEGIN_M, DICHTST_M, VERST_M);
    const zwaai = nu ? kortsteDraai(doel - nu.hoek) * (1 - Math.exp(-sec * VLUG.hoek)) : 0;
    const hoek = nu ? nu.hoek + klem(zwaai, -hardst(nu) * sec, hardst(nu) * sec) : doel;
    const { afstand, hoogte } = kiesPlek(trein, ik, hoek, gewenst);
    const dichtst = Math.abs(lokaal.opzij) > IN_DEUR_M ? IN_DEUR_AF_M : 1;
    nu = {
      hoek,
      // Opzij is de wand een harde grens; naar achteren gaat hij rustig.
      afstand: nu ? Math.min(naar(nu.afstand, afstand, sec, VLUG.afstand), Math.max(afstand, dichtst)) : afstand,
      hoogte: nu ? naar(nu.hoogte, hoogte, sec, VLUG.hoogte) : hoogte,
    };
    const { x, y, z } = trein.naarWereld({
      langs: lokaal.langs - Math.sin(hoek) * nu.afstand,
      opzij: lokaal.opzij + Math.cos(hoek) * nu.afstand,
      hoogte: lokaal.hoogte + nu.hoogte,
    });
    blik.position.copy(plek.set(x, y, z));
    vanJou.subVectors(plek, ik);
    const kijkhoogte = meng(KIJK_DICHTBIJ_M, KIJK_M, klem(nu.afstand - 1));
    blik.lookAt(ik.x, ik.y + kijkhoogte, ik.z);
    // Dichtbij vul je het beeld al; dan mag het nauwelijks nog omhoog of omlaag.
    const eigen = EIGEN_HELLING * klem((nu.afstand - 0.8) / 2, 0.2);
    blik.rotateX(-klem(kijk.helling - HELLING, -eigen, eigen));
    draai.copy(blik.quaternion);
  }

  return {
    /** Bepaalt deze camera nu het beeld? */
    actief: () => deel > 0.5,
    /** Hoeveel hij meetelt, voor de breedte van het beeld. */
    deel: () => vloeiend(deel),
    /** Je staat op van je stoel in de trein: vanaf je ogen naar het gangpad, en niet buitenom. */
    vanStoel() {
      ogen.copy(camera.position);
      staatOp = true;
    },
    doorOgen: () => vanOgen && deel < 0.5,
    /** Spring meteen naar de goede plek, zoals na het laden. */
    las: () => void (nu = null),
    /** Zonder trein schuift het beeld terug naar de gewone camera. Met `doorTrein` stap je net uit: dan valt de wand weg. */
    ververs(sec: number, trein: Rijtuig | null, ik: Plaats, kijk: Kijkrichting, zoom: number, doorTrein = false) {
      if (staatOp) [deel, staatOp, vanOgen] = [0, false, ogen.sub(ik).length() < VLAK_M];
      deel = klem(deel + (trein ? sec : -sec) / WISSEL_S);
      if (trein) volg(sec, trein, ik, kijk, zoom);
      else if (deel === 0) [nu, kies] = [null, maakGanghoek()];
      vanOgen &&= trein !== null && deel < 1;
      const zacht = vloeiend(deel);
      if (vanOgen) camera.position.copy(plek.lerpVectors(ogen, vanJou, zacht)).add(ik);
      else if (zacht > 0) camera.position.copy(omJouHeen(plek.subVectors(camera.position, ik), vanJou, zacht)).add(ik);
      if (zacht > 0) camera.quaternion.slerp(draai, zacht);
      zetTreinkijk((trein && deel > 0) || doorTrein ? ik : null);
    },
  };
}
