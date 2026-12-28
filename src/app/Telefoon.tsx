import { useLayoutEffect, useRef, type ReactNode } from 'react';
import styles from './Telefoon.module.css';

interface Props {
  /** Eén scherm terug; op het eerste scherm gaat de telefoon weg. */
  onTerug: () => void;
  onWeg: () => void;
  children: ReactNode;
}

/** De telefoon van je personage. Hij ligt over de wereld heen, dus je staat daarna nog op dezelfde plek. */
export function Telefoon({ onTerug, onWeg, children }: Props) {
  const venster = useRef<HTMLDialogElement>(null);
  const inHand = useRef(false);

  useLayoutEffect(() => {
    const dialoog = venster.current!;
    inHand.current = true;
    dialoog.showModal();
    // De browser kiest anders de eerste knop; zo leest een schermlezer eerst waar je bent.
    [...dialoog.querySelectorAll('h1')].at(-1)?.focus({ preventScroll: true });
    return () => {
      inHand.current = false;
      dialoog.close();
      // Pakte je hem tijdens het laden, dan is de knop van toen er niet meer; zonder dit ben je met het toetsenbord je plek kwijt.
      if (document.activeElement === document.body) document.querySelector<HTMLElement>('[data-telefoonknop]')?.focus();
    };
  }, []);

  return (
    <dialog
      ref={venster}
      className={styles.telefoon}
      aria-label="Je telefoon"
      // Escape, en op Android ook de terugknop.
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onTerug();
      }}
      // Een browser mag het venster toch zelf sluiten; dan is de telefoon echt weg.
      onClose={(event) => event.target === event.currentTarget && inHand.current && !event.currentTarget.open && onWeg()}
    >
      <div className={styles.scherm}>{children}</div>
      <button type="button" className={styles.weg} onClick={onWeg}>Stop je telefoon weg</button>
    </dialog>
  );
}

/** Eén scherm op de telefoon; elk scherm schuift apart. */
export const Blad = ({ children }: { children: ReactNode }) => <div className={styles.blad}>{children}</div>;
