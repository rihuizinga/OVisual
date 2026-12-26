import styles from './Spoorbord.module.css';

interface Props {
  spoor: string;
  gewijzigd?: boolean;
  /** Bus, tram en metro hebben een perron. */
  woord?: 'spoor' | 'perron';
}

/** Spoornummer zoals op het perron: wit bord met een blauwe hoek. */
export function Spoorbord({ spoor, gewijzigd = false, woord = 'spoor' }: Props) {
  return (
    <span className={`${styles.bord} ${gewijzigd ? styles.gewijzigd : ''}`}>
      <small>{gewijzigd ? `nu ${woord}` : woord}</small> <b>{spoor}</b>
    </span>
  );
}
