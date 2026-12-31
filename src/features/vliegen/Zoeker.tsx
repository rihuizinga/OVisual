import { useState, type FormEvent } from 'react';
import { leesMeters } from '@/lib/meters';
import type { Coordinaat } from '@/services/ov/types';
import { plaatsService } from '@/services/plaats/plaatsService';
import { adrespunt, BIEB, STAD, type Kaartpunt } from './kaart/punten';
import styles from './VliegenScherm.module.css';
import { meterTussen, zoekPunten, type Vondst } from './zoekPunten';

interface Props {
  pakketten: boolean;
  onPakketten: () => void;
  punten: readonly Kaartpunt[];
  /** Hiervandaan meten we wat dichtbij is. */
  vanaf: Coordinaat;
  onKies: (punt: Kaartpunt) => void;
}

/** Met één tik de dichtstbijzijnde. */
const SNEL = ['Brievenbus', 'Container', 'Supermarkt', 'Eten'];

const aantal = (lijst: readonly unknown[]) => (lijst.length === 1 ? '1 plek gevonden' : `${lijst.length} plekken gevonden`);

function Uitkomst({ gevonden, onKies }: { gevonden: readonly Vondst[]; onKies: (punt: Kaartpunt) => void }) {
  return (
    <ul className={styles.gevonden} aria-label="Gevonden plekken">
      {gevonden.map(({ punt, meters }) => (
        <li key={punt.id}>
          <button type="button" onClick={() => onKies(punt)}>
            <strong>{punt.naam}</strong> <span>{[leesMeters(meters), punt.uitleg].filter(Boolean).join(' · ')}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Zoekt meteen in alles wat we van de stad kennen. Met de knop erbij zoek je ook een straat of adres. */
export function Zoeker({ punten, vanaf, onKies, pakketten, onPakketten }: Props) {
  const [tekst, setTekst] = useState('');
  const [adressen, setAdressen] = useState<Kaartpunt[]>([]);
  const [melding, setMelding] = useState('');
  const vind = (vraag: string) => zoekPunten(punten, vraag, vanaf);
  const gevonden = [...vind(tekst), ...adressen.map((punt) => ({ punt, meters: meterTussen(punt.plek, vanaf) }))];

  function typ(nieuw: string) {
    setTekst(nieuw);
    setAdressen([]);
    setMelding(nieuw.trim() ? aantal(vind(nieuw)) : '');
  }

  async function zoek(event: FormEvent) {
    event.preventDefault();
    if (!tekst.trim()) return;
    try {
      const nieuw = (await plaatsService.zoek(tekst.trim(), { gemeente: STAD.naam })).map(({ naam, plek }) => adrespunt(naam, plek));
      setAdressen(nieuw);
      const alles = [...vind(tekst), ...nieuw];
      setMelding(alles.length > 0 ? aantal(alles) : `Niets gevonden in ${STAD.naam}. Probeer een winkel, straat of adres.`);
    } catch {
      setMelding('Adressen zoeken lukt nu niet.');
    }
  }

  function kies(punt: Kaartpunt) {
    typ('');
    onKies(punt);
  }

  return (
    <div className={styles.zoeker}>
      <form role="search" onSubmit={zoek}>
        <label className="alleen-voorlezen" htmlFor="zoek-plek">Winkel, plek of adres</label>
        <input
          id="zoek-plek" type="search" enterKeyHint="search" autoComplete="off" placeholder="Winkel, plek of adres"
          value={tekst} onChange={(event) => typ(event.target.value)}
        />
        <button type="submit">Zoek</button>
      </form>
      <ul className={styles.snel} aria-label="Snel kiezen">
        <li><button type="button" aria-pressed={tekst === 'Stanislascollege'}
          onClick={() => typ(tekst === 'Stanislascollege' ? '' : 'Stanislascollege')}>Scholen</button></li>
        <li>
          <button type="button" aria-pressed={pakketten} onClick={() => { typ(''); onPakketten(); }}>Pakketpunt</button>
        </li>
        <li><button type="button" onClick={() => kies(BIEB)}>{BIEB.kort}</button></li>
        {SNEL.map((wat) => (
          <li key={wat}>
            <button type="button" aria-pressed={tekst === wat} onClick={() => typ(tekst === wat ? '' : wat)}>{wat}</button>
          </li>
        ))}
      </ul>
      <div className={gevonden.length > 0 || melding ? styles.uitkomst : undefined}>
        <p role="status" className={gevonden.length > 0 || !melding ? 'alleen-voorlezen' : styles.melding}>{melding}</p>
        {gevonden.length > 0 && <Uitkomst gevonden={gevonden} onKies={kies} />}
      </div>
    </div>
  );
}
