import type { Gebaar } from '../../../wereld/typen';
import { maakAard } from '../aard';
import { maakAnker } from '../anker';
import { maakControle } from '../controle/controle';
import { maakRit } from '../fietsen';
import { GEBAREN } from '../gebaren';
import type { Draagwijze, Greep } from '../hand/vasthouden';
import { BEKER } from '../hand/drinken';
import { maakIncheck } from '../hand/inchecken';
import { maakHanden } from '../hand/klavier';
import { OPEN } from '../hand/vingers';
import { maakOnderweg } from '../onderweg/onderweg';
import { MIMIEK } from '../mimiek';
import { maakRolstoel } from '../rolstoel/rolstoel';
import { maakSpringer } from '../springen/springen';
import { maakTraploop } from '../trap';
import { PLAN } from '../werk';
import { maakWijzer } from '../wijzen/wijzen';
import { maakPlaats } from '../zitten/plaatsnemen';
import { STOEL } from '../zitten/zitten';

/** De gebaren die over staan, lopen of zitten heen gaan. */
export const LAGEN = Object.keys(GEBAREN) as Gebaar[];

/** Waar iemand nu mee bezig is; alles loopt van beeld naar beeld door. */
export function maakToestand(eigen: number) {
  return {
    eigen,
    aard: maakAard(eigen),
    tijd: eigen * 60,
    fase: eigen,
    nieuw: true,
    gebaar: 'staan' as Gebaar,
    /** Seconden sinds dit gebaar begon. */
    sinds: 0,
    fluit: 0,
    /** Hoe ver de arm omhoog is voor het vertreksein. */
    sein: 0,
    loop: 0,
    loopt: false,
    zit: 0,
    vlak: STOEL,
    vlieg: 0,
    helling: 0,
    bocht: 0,
    blik: 0,
    x: 0,
    y: 0,
    z: 0,
    hoek: 0,
    /** De snelheid waar pas en houding nu bij horen; loopt vloeiend mee met de echte. */
    snelheid: 0,
    /** Hoe ver het lijf sinds het vorige beeld vooruitging, in de maat van het lijf. */
    stap: 0,
    om: 0,
    /** Hoe ver iemand in de houding van het poetsen staat. */
    poetst: 0,
    rit: maakRit(),
    handen: maakHanden(),
    traploop: maakTraploop(),
    sprong: maakSpringer(),
    stoel: maakRolstoel(),
    anker: maakAnker(),
    incheck: maakIncheck(),
    controle: maakControle(),
    wijzer: maakWijzer(),
    onderweg: maakOnderweg(),
    /** Hoort bij hoe iemand wacht; 0 is met de armen over elkaar. */
    wacht: eigen,
    plaats: maakPlaats(),
    /** Wat iemand draagt, hoe ver de arm al zo staat, en hoe krom de vingers zijn. */
    last: null as Draagwijze | null,
    draagt: 0,
    wijze: 'vast' as Draagwijze,
    vingers: OPEN,
    slok: BEKER,
    greep: null as Greep | null,
    doel: new Float32Array(3),
    /** Heeft de hand iets groots vast, met de palm eromheen? */
    tilt: false,
    plan: new Float32Array(PLAN.maat),
    lagen: new Float32Array(LAGEN.length),
    /** Seconden sinds elk gebaar begon; loopt door terwijl het wegzakt. */
    duur: new Float32Array(LAGEN.length),
    mimiek: new Float32Array(MIMIEK.neutraal),
  };
}
export type Toestand = ReturnType<typeof maakToestand>;
