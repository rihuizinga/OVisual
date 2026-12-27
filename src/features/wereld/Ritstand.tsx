import styles from './Ritstand.module.css';

/** De trein waarin je meerijdt, zoals je het zegt: "Intercity naar Dordrecht". */
export interface Meerit {
  trein: string;
  volgende: string | null;
}

/** Bovenin is weinig plaats: de soort trein is genoeg, het eindpunt staat op de schermen in de trein. */
export const treinsoort = (trein: string) => trein.split(' naar ')[0]!;

/** Onder de naam van de trein: waar hij hierna stopt. */
export function Volgendehalte({ rit }: { rit: Meerit | null }) {
  if (!rit?.volgende) return null;
  return <p className={styles.halte}>Volgende: {rit.volgende}</p>;
}
