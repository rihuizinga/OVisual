/** Harder dan 140 rijdt een trein bij ons niet; optrekken en remmen gaan rustig. Schattingen. */
const [MAX_MS, TREK, REM] = [38.9, 0.5, 0.5];
/** Is het volgende station nog niet klaar, dan wacht de trein zo ver voor het punt waar dat station het overneemt. */
const WACHT_M = 480;
const STAP_S = 0.25;

export interface Tussenrit {
  /** Waar het midden van de trein is, in meters langs de baan. */
  langs: () => number;
  snelheid: () => number;
  /**
   * `nu` is de tijd aan het eind van deze stap, en die mag lang zijn: dan haalt de trein in wat hij gemist heeft. `aankomst` is de
   * verwachte tijd op het punt `tot`. Met `klaar` mag de trein het volgende station in.
   */
  stap: (sec: number, nu: number, aankomst: number, klaar: boolean) => void;
  /** Bij `tot`, op kruissnelheid. */
  isEr: () => boolean;
  /** Zoveel seconden duurt het minstens nog tot `tot`. */
  minstens: () => number;
}

/**
 * Een trein tussen twee stations. Hij begint en eindigt op dezelfde `kruis`snelheid, zodat het ene station hem soepel aan het andere
 * doorgeeft. Daartussen rijdt hij zo hard als nodig is om op tijd te komen.
 */
export function maakTussenrit(van: number, tot: number, kruis: number): Tussenrit {
  let [langs, snelheid, mag] = [van, kruis, false];
  function zetVerder(sec: number, tijd: number) {
    const over = tot - langs;
    const gewenst = Math.max(kruis, Math.min(MAX_MS, tijd > 0 ? over / tijd : MAX_MS));
    const grens = mag ? Math.sqrt(kruis * kruis + 2 * REM * Math.max(0, over)) : Math.sqrt(2 * REM * Math.max(0, over - WACHT_M));
    const doel = Math.min(gewenst, grens);
    snelheid = Math.max(doel, snelheid - 2 * REM * sec, 0) < snelheid
      ? Math.max(doel, snelheid - 2 * REM * sec, 0)
      : Math.min(doel, snelheid + TREK * sec);
    langs = Math.min(tot, langs + snelheid * sec);
  }
  return {
    langs: () => langs,
    snelheid: () => snelheid,
    stap(sec, nu, aankomst, klaar) {
      mag ||= klaar;
      for (let over = sec; over > 1e-9; over -= STAP_S) zetVerder(Math.min(STAP_S, over), (aankomst - nu) / 1000 + over);
    },
    isEr: () => langs >= tot,
    minstens: () => (tot - langs) / MAX_MS,
  };
}
