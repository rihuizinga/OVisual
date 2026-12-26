import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './Menu.module.css';

/** Eén knop bovenin voor alles wat je maar soms nodig hebt. Onderin blijft het beeld leeg, want daar loopt je duim. */
export function Menu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const vak = useRef<HTMLDivElement>(null);
  const knop = useRef<HTMLButtonElement>(null);
  const id = useId();

  // Wie verder loopt of rondkijkt, is klaar met het menu.
  useEffect(() => {
    if (!open) return;
    const sluitBuiten = ({ target }: PointerEvent) => target instanceof Node && !vak.current?.contains(target) && setOpen(false);
    document.addEventListener('pointerdown', sluitBuiten, true);
    return () => document.removeEventListener('pointerdown', sluitBuiten, true);
  }, [open]);

  function sluitMetEscape({ key, target }: KeyboardEvent) {
    // Een venster dat vanuit het menu openging, sluit eerst zichzelf.
    if (key !== 'Escape' || !open || (target as Element).closest('dialog')) return;
    setOpen(false);
    knop.current?.focus();
  }

  return (
    <div ref={vak} className={styles.menu} onKeyDown={sluitMetEscape}>
      <button
        ref={knop}
        type="button"
        className={styles.knop}
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      {open && <div id={id} role="group" aria-label="Menu" className={styles.lijst}>{children}</div>}
    </div>
  );
}
