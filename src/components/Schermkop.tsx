import type { ReactNode } from 'react';
import styles from './Schermkop.module.css';

interface Props {
  titel: string;
  onTerug: () => void;
  children?: ReactNode;
}

export function Schermkop({ titel, onTerug, children }: Props) {
  return (
    <header className={styles.kop}>
      <button type="button" onClick={onTerug} aria-label="Terug">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <div>
        <h2>{titel}</h2>
        {children}
      </div>
    </header>
  );
}
