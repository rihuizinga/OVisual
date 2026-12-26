import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';
import type { Piano } from '@/lib/3d/piano/maakPiano';
import { lettersVoor, toetsOp, type Bereik } from './bereik';

type Toetsen = Pick<Piano, 'druk' | 'los' | 'losAlles' | 'staOp'>;

/** Bovenaan de toets is zacht, onderaan hard: zoals je bij een echte piano meer hefboom hebt aan de rand. */
const kracht = (y: number) => 0.4 + 0.55 * Math.min(1, Math.max(0, y));
const [LETTER, LETTER_HARD] = [0.68, 0.95];
/** Zo lang klinkt een toon als een schermlezer op de toets klikt. */
const KLIK_MS = 600;

/** Houdt bij welke vinger of letter welke toets vasthoudt. Eén toets kan door twee tegelijk worden vastgehouden. */
function maakGreep(piano: Toetsen) {
  const vast = new Map<string, number>();
  const los = (wie: string) => {
    const toets = vast.get(wie);
    vast.delete(wie);
    if (toets !== undefined && ![...vast.values()].includes(toets)) piano.los(toets);
  };
  return {
    los,
    pak(wie: string, toets: number | null, hard: number) {
      if (vast.get(wie) === toets) return;
      los(wie);
      if (toets === null) return;
      vast.set(wie, toets);
      piano.druk(toets, hard);
    },
    heeft: (wie: string) => vast.has(wie),
    /** De app gaat weg of het beeld verandert: geen toon mag blijven hangen. */
    alles() {
      vast.clear();
      piano.losAlles();
    },
  };
}

type Greep = ReturnType<typeof maakGreep>;

const inInvoer = (doel: EventTarget | null) => doel instanceof HTMLElement && doel.matches('input, select, textarea');

interface Stand {
  bereik: Bereik;
  schuif: (octaven: number) => void;
}

/** De letters van een computer, Escape, en alles los als de app weggaat. */
function useLetters(piano: Toetsen, greep: RefObject<Greep | null>, nu: RefObject<Stand>) {
  useEffect(() => {
    const hand = greep.current!;
    function omlaag(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        piano.staOp();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || inInvoer(event.target)) return;
      const toets = lettersVoor(nu.current.bereik).get(event.code);
      const octaaf = { KeyZ: -1, KeyX: 1 }[event.code];
      if (toets === undefined && octaaf === undefined) return;
      event.stopPropagation();
      event.preventDefault();
      if (event.repeat) return;
      if (octaaf) nu.current.schuif(octaaf);
      else if (toets !== undefined) hand.pak(event.code, toets, event.shiftKey ? LETTER_HARD : LETTER);
    }
    const omhoog = (event: KeyboardEvent) => hand.los(event.code);
    const weg = () => document.hidden && hand.alles();
    // Eerst wij, dan de wereld: anders draait de camera mee met de letters.
    window.addEventListener('keydown', omlaag, true);
    window.addEventListener('keyup', omhoog, true);
    window.addEventListener('blur', hand.alles);
    window.addEventListener('pagehide', hand.alles);
    document.addEventListener('visibilitychange', weg);
    return () => {
      window.removeEventListener('keydown', omlaag, true);
      window.removeEventListener('keyup', omhoog, true);
      window.removeEventListener('blur', hand.alles);
      window.removeEventListener('pagehide', hand.alles);
      document.removeEventListener('visibilitychange', weg);
      hand.alles();
    };
  }, [piano, greep, nu]);
}

/** Spelen met vingers, muis, letters en schermlezer. */
export function useVingers(piano: Toetsen, bereik: Bereik, schuif: (octaven: number) => void) {
  const greep = useRef<Greep>(null);
  greep.current ??= maakGreep(piano);
  const nu = useRef<Stand>({ bereik, schuif });
  useEffect(() => void (nu.current = { bereik, schuif }));
  useLetters(piano, greep, nu);

  function vinger(event: PointerEvent<HTMLElement>, begin: boolean) {
    const wie = `vinger-${event.pointerId}`;
    const vak = event.currentTarget;
    if (!begin && !vak.hasPointerCapture?.(event.pointerId) && !greep.current!.heeft(wie)) return;
    const { left, top, width, height } = vak.getBoundingClientRect();
    const [x, y] = [(event.clientX - left) / width, (event.clientY - top) / height];
    // Glij je er boven of onder uit, dan houd je de toets gewoon vast.
    greep.current!.pak(wie, toetsOp(bereik, x, Math.min(1, Math.max(0, y))), kracht(y));
  }
  const til = (event: PointerEvent<HTMLElement>) => greep.current!.los(`vinger-${event.pointerId}`);

  return {
    /** Voor het hele toetsenbord: zo kun je van toets naar toets glijden, met elke vinger apart. */
    vlak: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button > 0) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        vinger(event, true);
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => vinger(event, false),
      onPointerUp: til,
      onPointerCancel: til,
      // Een vinger zit eerst vast aan de losse toets en gaat dan naar het hele vlak; die eerste overgang is geen loslaten.
      onLostPointerCapture: (event: PointerEvent<HTMLElement>) => event.target === event.currentTarget && til(event),
    },
    houd: (toets: number) => greep.current!.pak(`knop-${toets}`, toets, LETTER),
    laat: (toets: number) => greep.current!.los(`knop-${toets}`),
    /** Een klik zonder vinger, zoals van een schermlezer: een korte toon. */
    klik(toets: number) {
      const wie = `klik-${toets}`;
      greep.current!.los(wie);
      greep.current!.pak(wie, toets, LETTER);
      setTimeout(() => greep.current!.los(wie), KLIK_MS);
    },
  };
}
