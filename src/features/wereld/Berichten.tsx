import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Berichten.module.css';
import { Incheckbericht } from './Incheckstand';
import { Omroep } from './Omroep';

interface Props {
  wereld: Pick<Wereld, 'bijOmroep'> | null;
  bericht: string;
  ingecheckt: boolean;
  /** Bovenaan staat al waar je heen loopt; dan beginnen de berichten daaronder. */
  onderDoel: boolean;
}

/** Alles wat even bovenin verschijnt, netjes onder elkaar: zo bedekt een bericht nooit een ander. */
export function Berichten({ wereld, bericht, ingecheckt, onderDoel }: Props) {
  return (
    <div className={styles.berichten} data-berichten="" data-lager={onderDoel || undefined}>
      <p className={bericht ? styles.kort : 'alleen-voorlezen'} role="status">{bericht}</p>
      <Omroep wereld={wereld} />
      <Incheckbericht ingecheckt={ingecheckt} />
    </div>
  );
}
