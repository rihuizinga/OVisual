import { useEffect, useRef, useState, type RefObject } from 'react';
import { maakUitvalteller, wachtOpAdem } from '@/lib/3d/herstel/uitval';
import { meldKrap } from '@/lib/3d/licht/zuinig';
import type { Coordinaat } from '@/services/ov/types';
import { maakVlucht, type Terugvlucht } from './maakVlucht';

type Bestuur = ReturnType<typeof maakVlucht>;

/** `terug`: het toestel pakte het beeld af, en het komt er zo weer aan. `weg`: dat gebeurde te vaak achter elkaar. */
type Vluchtstand = 'vliegt' | 'terug' | 'weg' | 'geen-3d';

/** Laat de vlucht leven zolang dit scherm open is. Pakt het toestel het beeld af, dan vlieg je vanzelf op dezelfde plek verder. */
export function useVlucht(houder: RefObject<HTMLDivElement | null>, begin: Coordinaat, bijPlek: (plek: Coordinaat) => void) {
  const vlucht = useRef<Bestuur | null>(null);
  const terug = useRef<Terugvlucht | null>(null);
  const [magWeer] = useState(maakUitvalteller);
  const [poging, setPoging] = useState(0);
  const [stand, setStand] = useState<Vluchtstand>('vliegt');

  useEffect(() => {
    const canvas = document.createElement('canvas');
    houder.current!.append(canvas);
    let open = true;
    canvas.addEventListener('webglcontextlost', () => {
      if (!open) return;
      terug.current = vlucht.current?.terug() ?? terug.current;
      meldKrap();
      const nogEens = magWeer(Date.now());
      setStand(nogEens ? 'terug' : 'weg');
      if (nogEens) setPoging((keer) => keer + 1);
    });
    function bouw() {
      try {
        vlucht.current = maakVlucht(canvas, begin, { bijPlek, terug: terug.current });
        terug.current = null;
        queueMicrotask(() => open && setStand('vliegt'));
      } catch {
        queueMicrotask(() => open && setStand('geen-3d'));
      }
    }
    const stop = terug.current ? wachtOpAdem(bouw) : bouw();
    return () => {
      open = false;
      stop?.();
      vlucht.current?.opruimen();
      vlucht.current = null;
      canvas.remove();
    };
  }, [houder, begin, bijPlek, magWeer, poging]);

  // Een andere plaats gekozen: dan begin je daar, ook als het beeld net weg was.
  useEffect(() => () => void (terug.current = null), [begin]);

  return { vlucht, stand, opnieuw: () => setPoging((keer) => keer + 1) };
}
