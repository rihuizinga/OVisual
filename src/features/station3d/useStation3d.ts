import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Gesprekstand } from '@/lib/3d/mensen/ondertitels';
import { useNu } from '@/lib/useNu';
import type { Vertrek, Weer } from '@/services/ov/types';
import { maakStation3d, type Opdracht } from './maakStation3d';

export type Stand = 'laden' | 'klaar' | 'zonder-trein' | 'geen-3d';

export interface Keuze {
  vertrek: Vertrek;
  binnenkijken: boolean;
}

/** Houdt het 3D-beeld gelijk met de opdracht, de klok en het weer. */
export function useStation3d(
  houder: RefObject<HTMLDivElement | null>, opdracht: Opdracht, weer: Weer | null, vertrekken: Vertrek[] | null,
) {
  const { station, plattegrond, trein, spoor, richting, vertrek, looproute, drukte } = opdracht;
  const beeld = useRef<ReturnType<typeof maakStation3d> | null>(null);
  const [stand, setStand] = useState<Stand>('laden');
  const [keuze, setKeuze] = useState<Keuze | null>(null);
  const [gesprek, setGesprek] = useState<Gesprekstand>({ regel: null, kanPraten: false });

  useEffect(() => {
    // Een vers canvas per keer: een opgeruimd canvas kan niet opnieuw 3D tonen.
    const canvas = document.createElement('canvas');
    houder.current!.append(canvas);
    try {
      beeld.current = maakStation3d(canvas, { station, plattegrond, trein, spoor, richting, vertrek, looproute, drukte }, {
        bijTrein: (gelukt) => setStand(gelukt ? 'klaar' : 'zonder-trein'),
        bijGesprek: setGesprek,
        bijKies: (gekozen, binnenkijken) => setKeuze({ vertrek: gekozen, binnenkijken }),
      });
    } catch {
      queueMicrotask(() => setStand('geen-3d'));
    }
    return () => {
      beeld.current?.opruimen();
      beeld.current = null;
      canvas.remove();
    };
  }, [houder, station, plattegrond, trein, spoor, richting, vertrek, looproute, drukte]);

  const nu = useNu(60_000);
  useEffect(() => {
    beeld.current?.zetMoment(nu, weer);
    // Ook opnieuw na het herbouwen van het beeld.
  }, [nu, weer, plattegrond, trein, spoor, richting, vertrek, looproute, drukte]);

  useEffect(() => {
    if (vertrekken) beeld.current?.zetVertrekken(vertrekken);
  }, [vertrekken, plattegrond, trein, spoor, richting, vertrek, looproute, drukte]);

  return { beeld, stand, gesprek, keuze, sluitKeuze: () => setKeuze(null) };
}
