import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Noot } from '@/lib/3d/piano/liedjes';
import { isDichtbij, laatsteRaak, legNoten, lijnen, opRij, zichtVan } from './baan';
import { toetsenIn, type Bereik } from './bereik';
import styles from './Notenbaan.module.css';

interface Props {
  noten: readonly Noot[];
  bereik: Bereik;
  /** Per noot: `r` was raak, `g` is gemist. */
  uitslag: string;
  diep: readonly number[];
  /** Waar het liedje nu is, in seconden. */
  nu: () => number;
}

/** Zoveel lichtflitsen tegelijk; een flits is weg voordat er zoveel nieuwe zijn. */
const FLITSEN = 5;
/** Vanaf zoveel noten achter elkaar telt de baan met je mee. */
const VANAF = 3;
/** Waar de vonken heen vliegen: opzij en omhoog, in rem. */
const VONKEN = [[-1.9, 2.2], [-1.2, 5], [-0.5, 3.4], [0.3, 7], [0.9, 4.2], [1.5, 6], [2, 2.8]] as const;

const deel = (getal: number) => `${getal * 100}%`;
const stijl = (waarden: Record<`--${string}`, string>) => waarden as CSSProperties;

/** Schuift de strook elk beeld mee met het liedje, en zegt welk stuk in beeld is. */
function useStrook(nu: () => number, zicht: number) {
  const strook = useRef<HTMLDivElement>(null);
  const [stuk, setStuk] = useState(0);
  useEffect(() => {
    let beeld = 0;
    // Buiten React om: dit verandert elk beeld.
    const schuif = () => {
      const ver = nu() / zicht;
      if (strook.current) strook.current.style.transform = `translateY(${deel(ver)})`;
      setStuk(Math.floor(ver));
      beeld = requestAnimationFrame(schuif);
    };
    schuif();
    return () => cancelAnimationFrame(beeld);
  }, [nu, zicht]);
  return { strook, stuk };
}

/** De noten die naar de toetsen glijden; raakt een noot de lijn, dan speel je hem. */
export function Notenbaan({ noten, bereik, uitslag, diep, nu }: Props) {
  const zicht = useMemo(() => zichtVan(noten), [noten]);
  const plekken = useMemo(() => legNoten(noten, bereik, zicht), [noten, bereik, zicht]);
  const { strook, stuk } = useStrook(nu, zicht);

  const rij = opRij(uitslag);

  return (
    <div className={styles.baan} aria-hidden="true">
      <div className={styles.venster}>
        {lijnen(bereik).map((plek) => <span key={plek} className={styles.lijn} style={stijl({ '--plek': deel(plek) })} />)}
        {toetsenIn(bereik).filter(({ toets }) => diep.includes(toets)).map(({ toets, plek }) => (
          <span key={toets} className={styles.straal} style={stijl({ '--plek': deel(plek), '--breed': deel(1 / bereik.wit) })} />
        ))}
        <div ref={strook} className={styles.strook}>
          {plekken.map((noot, i) => isDichtbij(noot, stuk) && (
            <span
              key={i}
              className={styles.noot}
              data-slag={uitslag[i]}
              style={stijl({
                '--plek': deel(noot.plek), '--breed': deel(noot.breed), '--onder': deel(noot.onder), '--hoog': deel(noot.hoog),
              })}
            />
          ))}
        </div>
      </div>
      {laatsteRaak(uitslag, FLITSEN).map((i) => (
        <span key={i} className={styles.flits} style={stijl({ '--plek': deel(plekken[i]!.plek) })}>
          {VONKEN.map(([opzij, omhoog]) => (
            <i key={opzij} style={stijl({ '--opzij': `${opzij}rem`, '--omhoog': `${-omhoog}rem` })} />
          ))}
        </span>
      ))}
      {rij >= VANAF && <p key={rij} className={styles.rij}><strong>{rij}</strong> op rij</p>}
    </div>
  );
}
