import type { ReactNode } from 'react';
import styles from './Melding.module.css';

interface Props {
  children: ReactNode;
  soort?: 'info' | 'fout';
  actie?: { label: string; onKlik: () => void };
}

export function Melding({ children, soort = 'info', actie }: Props) {
  return (
    <div className={`${styles.melding} ${styles[soort]}`} role={soort === 'fout' ? 'alert' : undefined}>
      <span>{children}</span>
      {actie && (
        <button type="button" onClick={actie.onKlik}>
          {actie.label}
        </button>
      )}
    </div>
  );
}
