import type { Wereldmelding } from '@/lib/3d/wereld/bouw/luisteraars';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Berichten.module.css';
import { Incheckbericht } from './Incheckstand';
import { Omroep } from './omroep/Omroep';
import { Gidstekst } from './rondvaart/Gidstekst';

interface Props {
  wereld: Pick<Wereld, 'bijOmroep' | 'vaarzin'> | null;
  bericht: string;
  melding: Pick<Wereldmelding, 'ingecheckt' | 'doel' | 'tegenover' | 'leest'>;
  inGesprek: boolean;
}

/** Alles wat even bovenin verschijnt, netjes onder elkaar: zo bedekt een bericht nooit een ander, en ook geen gezicht. */
export function Berichten({ wereld, bericht, melding: { ingecheckt, doel, tegenover, leest }, inGesprek }: Props) {
  // Bovenaan staat al waar je heen loopt; dan beginnen de berichten daaronder.
  const onderDoel = doel !== null && !bericht;
  const aangekeken = tegenover || inGesprek;
  return (
    <div className={styles.berichten} data-berichten="" data-lager={onderDoel || undefined} data-tegenover={aangekeken || undefined}>
      <p className={bericht ? styles.kort : 'alleen-voorlezen'} role="status">{bericht}</p>
      <p className="alleen-voorlezen" role="status">{leest}</p>
      {wereld && <Gidstekst wereld={wereld} />}
      <Omroep wereld={wereld} klein={aangekeken} />
      <Incheckbericht ingecheckt={ingecheckt} />
    </div>
  );
}
