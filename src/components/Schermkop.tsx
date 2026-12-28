import { useEffect, useRef, type ReactNode } from 'react';
import { Telefoonknop } from './Telefoonknop';
import styles from './Schermkop.module.css';

/** Linksboven staat één knop: terug, of in de wereld je telefoon, want daaronder ligt niets meer. */
export type Linksboven = { onTerug: () => void; onTelefoon?: undefined } | { onTelefoon: () => void; onTerug?: undefined };

type Props = Linksboven & {
  titel: string;
  /** Het vraagteken met uitleg, rechts in de hoek. */
  uitleg?: ReactNode;
  children?: ReactNode;
};

export function Schermkop({ titel, onTerug, onTelefoon, uitleg, children }: Props) {
  const kop = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const vorige = document.title;
    document.title = `${titel} – OVisual`;
    return () => {
      document.title = vorige;
    };
  }, [titel]);

  // Zo leest een schermlezer het nieuwe scherm voor, en begint Tab bovenaan.
  useEffect(() => kop.current?.focus({ preventScroll: true }), []);

  return (
    <header className={styles.kop}>
      {onTelefoon ? <Telefoonknop onKlik={onTelefoon} /> : (
        <button type="button" onClick={onTerug} aria-label="Terug">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      )}
      <div>
        <h1 ref={kop} tabIndex={-1}>{titel}</h1>
        {children}
      </div>
      {uitleg}
    </header>
  );
}
