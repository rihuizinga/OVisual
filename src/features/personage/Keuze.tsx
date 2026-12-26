import { useId } from 'react';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import type { Keuzegroep, Optie } from './keuzes';
import styles from './Personage.module.css';

interface Props {
  groep: Keuzegroep;
  uiterlijk: Uiterlijk;
  onKies: (uiterlijk: Uiterlijk) => void;
}

function Kleurvlek({ naam, kleur }: Optie) {
  return (
    <>
      <svg viewBox="0 0 44 44" aria-hidden="true">
        {kleur ? <circle cx="22" cy="22" r="17" fill={kleur} /> : <path d="M12 32L32 12" />}
      </svg>
      <span className="alleen-voorlezen">{naam}</span>
    </>
  );
}

/** Eén vraag met een rij antwoorden. Bij kleuren staat de naam van de gekozen kleur achter de vraag. */
export function Keuze({ groep: { titel, opties, metKleuren }, uiterlijk, onKies }: Props) {
  const naam = useId();
  const gekozen = opties.find((optie) => optie.gekozen(uiterlijk));
  return (
    <fieldset className={styles.keuze}>
      <legend>
        {titel}
        {metKleuren && gekozen && <span aria-hidden="true">{gekozen.naam}</span>}
      </legend>
      <div className={metKleuren ? styles.kleuren : styles.vormen}>
        {opties.map((optie) => (
          <label key={optie.naam} title={metKleuren ? optie.naam : undefined}>
            <input type="radio" name={naam} checked={optie === gekozen} onChange={() => onKies(optie.kies(uiterlijk))} />
            {metKleuren ? <Kleurvlek {...optie} /> : optie.naam}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
