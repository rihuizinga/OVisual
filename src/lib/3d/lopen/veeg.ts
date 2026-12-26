/** Zo ver vegen is op volle snelheid. */
const VOL_TEMPO_PX = 90;
const DODE_ZONE_PX = 10;
const DRAAI_PER_PX = 0.0055;

interface Opzet {
  /** Reageer alleen als er nu bestuurd mag worden. */
  actief: () => boolean;
  /** Radialen, rechtsom. */
  bijDraai: (hoek: number) => void;
  /** Van -1 (achteruit) tot 1 (vooruit). */
  bijTempo: (tempo: number) => void;
}

/** Veeg omhoog of omlaag en houd vast voor tempo, veeg opzij om te draaien. Geeft terug hoe je stopt. */
export function maakVeegbesturing(canvas: HTMLCanvasElement, { actief, bijDraai, bijTempo }: Opzet) {
  let begin: number | null = null;
  let vorige = 0;

  function raak(event: PointerEvent) {
    if (!actief() || !event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    [begin, vorige] = [event.clientY, 0];
  }

  function veeg(event: PointerEvent) {
    if (begin === null || !actief() || !event.isPrimary) return;
    bijDraai(event.movementX * DRAAI_PER_PX);
    const omhoog = begin - event.clientY;
    const tempo = Math.abs(omhoog) < DODE_ZONE_PX ? 0 : Math.max(-1, Math.min(1, omhoog / VOL_TEMPO_PX));
    if (tempo !== vorige) bijTempo((vorige = tempo));
  }

  function laatLos() {
    if (begin === null) return;
    begin = null;
    bijTempo(0);
  }

  const luisteraars = { pointerdown: raak, pointermove: veeg, pointerup: laatLos, pointercancel: laatLos };
  const soorten = Object.keys(luisteraars) as (keyof typeof luisteraars)[];
  for (const soort of soorten) canvas.addEventListener(soort, luisteraars[soort]);

  return {
    /** Vergeet een veeg die nog bezig is. */
    laatLos: () => void (begin = null),
    opruimen() {
      for (const soort of soorten) canvas.removeEventListener(soort, luisteraars[soort]);
    },
  };
}
