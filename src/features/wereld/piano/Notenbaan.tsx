import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import type { Noot } from '@/lib/3d/piano/liedjes';
import { legNoten, zichtVan } from './baan';
import type { Bereik } from './bereik';
import styles from './Notenbaan.module.css';

interface Props {
  noten: readonly Noot[];
  bereik: Bereik;
  /** Per noot: `r` was raak, `g` is gemist. */
  uitslag: string;
  /** Waar het liedje nu is, in seconden. */
  nu: () => number;
}

const deel = (getal: number) => `${getal * 100}%`;

/** De noten die naar de toetsen glijden; raakt een noot de lijn, dan speel je hem. */
export function Notenbaan({ noten, bereik, uitslag, nu }: Props) {
  const strook = useRef<HTMLDivElement>(null);
  const zicht = useMemo(() => zichtVan(noten), [noten]);
  const plekken = useMemo(() => legNoten(noten, bereik, zicht), [noten, bereik, zicht]);

  useEffect(() => {
    let beeld = 0;
    // Buiten React om: dit verandert elk beeld.
    const schuif = () => {
      if (strook.current) strook.current.style.transform = `translateY(${deel(nu() / zicht)})`;
      beeld = requestAnimationFrame(schuif);
    };
    schuif();
    return () => cancelAnimationFrame(beeld);
  }, [nu, zicht]);

  return (
    <div className={styles.baan} aria-hidden="true">
      <div ref={strook} className={styles.strook}>
        {plekken.map(({ plek, breed, onder, hoog }, i) => (
          <span
            key={i}
            className={styles.noot}
            data-slag={uitslag[i]}
            style={{ '--plek': deel(plek), '--breed': deel(breed), '--onder': deel(onder), '--hoog': deel(hoog) } as CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}
