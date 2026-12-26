import styles from './Spoorbord.module.css';

interface Props {
  spoor: string;
  gewijzigd?: boolean;
}

/** Spoornummer zoals op het perron: wit bord met een blauwe hoek. */
export function Spoorbord({ spoor, gewijzigd = false }: Props) {
  return (
    <span className={`${styles.bord} ${gewijzigd ? styles.gewijzigd : ''}`}>
      <small>{gewijzigd ? 'nu spoor' : 'spoor'}</small> <b>{spoor}</b>
    </span>
  );
}
