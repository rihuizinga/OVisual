import { useState } from 'react';
import s from './Leven.module.css';

type Props = { vak: 'Keramist' | 'Botanicus' | 'Museumgids'; niveau: number; klaar: () => void };
type Ronde = Omit<Props, 'vak'>;

function Aardewerk({ niveau, klaar }: Ronde) {
  const motieven = ['Tulp', 'Ruit', 'Ster'];
  const links = [[0, 1], [1, 0, 2], [2, 0, 1, 0], [1, 2, 0, 0, 2]][niveau]!;
  const [rechts, zet] = useState<number[]>([]);
  const [mis, meld] = useState(false);
  const af = rechts.length === links.length;
  return (
    <>
      <h3>Royal Delft · Delfts blauw</h3>
      <p>Spiegel de linkerkant van het bord. Begin bovenaan en werk rechts naar beneden.</p>
      <svg viewBox="0 0 260 154" width="100%" role="img" aria-label="Bord met een blauwe rand en geschilderde motieven">
        <circle cx="130" cy="77" r="73" fill="#faf7ed" stroke="#77bafe" strokeWidth="4" />
        <circle cx="130" cy="77" r="39" fill="none" stroke="#1847a0" strokeWidth="2" />
        <path d="M130 112V80M130 96Q106 95 108 77ZM130 106Q157 102 153 85Z" fill="#3176be" stroke="#1847a0" />
        <path d="M112 51L124 60L130 43L136 60L148 51Q149 84 130 82Q111 84 112 51" fill="#124b9e" />
        {[-1, 1].map((zijde) => links.map((linksNr, i) => {
          const hoek = Math.PI * (i + 0.5) / links.length;
          const nr = zijde < 0 ? linksNr : rechts[i];
          return (
            <g key={zijde + '/' + i}
              transform={'translate(' + (130 + zijde * 55 * Math.sin(hoek)) + ' ' + (77 - 55 * Math.cos(hoek)) + ')'}>
              <circle r="11" fill={nr === undefined ? '#d9e5ff' : '#f5faff'} stroke="#7999bf" />
              {nr === 0 && <path d="M-7 -4L-3 -1L0 -7L3 -1L7 -4Q7 6 1 5V9H-1V5Q-7 6 -7 -4" fill="#1544a1" />}
              {nr === 1 && <path d="M0 -9L7 0L0 9L-7 0Z" fill="#1544a1" />}
              {nr === 2 && <path d="M0 -9L3 -3L9 0L3 3L0 9L-3 3L-9 0L-3 -3Z" fill="#1544a1" />}
            </g>
          );
        }))}
      </svg>
      <p>Links van boven naar beneden · {links.map((i) => motieven[i]).join(' · ')}</p>
      <div className={s.keuzes}>
        {motieven.map((naam, i) => <button key={naam} type="button" disabled={af} onClick={() => {
          meld(i !== links[rechts.length]);
          if (i === links[rechts.length]) zet([...rechts, i]);
        }}>{naam}</button>)}
      </div>
      <p role="status">{mis ? 'Kijk naar het motief aan de overkant.' : rechts.length + ' van ' + links.length + ' klaar'}</p>
      <div className={s.acties}><button type="button" disabled={!af} onClick={klaar}>Bord afbakken</button></div>
    </>
  );
}

function Kas({ niveau, klaar }: Ronde) {
  const namen = ['Cactus', 'Varen', 'Orchidee'];
  const doel = [[1, 2, 1], [1, 3, 2], [2, 4, 3], [2, 5, 4]][niveau]!;
  const [water, geef] = useState([0, 0, 0]);
  const af = water.every((n, i) => n === doel[i]);
  return (
    <>
      <h3>Hortus TU Delft · De kas</h3>
      <p>Geef elke plant precies het gevraagde aantal druppels. Tik nogmaals na vijf om opnieuw te beginnen.</p>
      <svg viewBox="0 0 240 112" width="100%" aria-hidden="true">
        <rect width="240" height="112" rx="8" fill="#dbefe0" />
        {water.map((n, i) => (
          <g key={namen[i]} transform={'translate(' + (40 + 80 * i) + ' 78)'}>
            <g transform={'scale(1 ' + (0.45 + Math.min(n / doel[i]!, 1) * 0.55) + ')'}>
              <path d="M0 0V-50" stroke="#19604b" strokeWidth={i === 0 ? 13 : 3} strokeLinecap="round" />
              <path d="M0 -8Q-28 -8 -29 -35Q-5 -33 0 -8M0 -18Q29 -17 28 -43Q3 -41 0 -18" fill="#388366" />
              {n === doel[i] && [0, 72, 144, 216, 288].map((r) =>
                <ellipse key={r} cx="0" cy="-59" rx="5" ry="9" transform={'rotate(' + r + ' 0 -52)'} fill="#df4776" />)}
            </g>
            <path d="M-21 -4H21L15 22H-15Z" fill="#b65c36" />
            <rect x="-24" y="-7" width="48" height="8" rx="2" fill="#ec8a55" />
          </g>
        ))}
      </svg>
      <div className={s.keuzes}>
        {namen.map((naam, i) => <button type="button" key={naam} onClick={() => geef(water.map((n, j) => i === j ? (n + 1) % 6 : n))}>
          {naam} · {water[i]}/{doel[i]} {water[i] === doel[i] && '✓'}
        </button>)}
      </div>
      <div className={s.acties}><button type="button" disabled={!af} onClick={klaar}>Kas openen</button></div>
    </>
  );
}

function Zaal({ niveau, klaar }: Ronde) {
  const kaarten = [
    ['Een meisje draait zich om. Aan haar oor glanst een sieraad.', 'Meisje met de parel'],
    ['Een vrouw schenkt melk in een schaal naast brood.', 'Het melkmeisje'],
    ['Over het water zie je de skyline van Delft en de stadspoorten.', 'Gezicht op Delft'],
    ['Een smalle doorgang tussen twee huizen van baksteen.', 'Het straatje'],
  ] as const;
  const [stap, zet] = useState(0);
  const [mis, meld] = useState(false);
  const af = stap > niveau;
  const vraag = kaarten[(niveau + stap * 3) % 4]!;
  return (
    <>
      <h3>Vermeer Centrum · Rondleiding</h3>
      <p>Een bezoeker zoekt een schilderij. Welk werk bedoelt die?</p>
      <p aria-live="polite">{af ? 'Alle bezoekers geholpen!' : '“' + vraag[0] + '”'}</p>
      <div className={s.keuzes}>
        {kaarten.map(([, titel]) => <button key={titel} type="button" disabled={af} onClick={() => {
          meld(titel !== vraag[1]);
          if (titel === vraag[1]) zet(stap + 1);
        }}>{titel}</button>)}
      </div>
      <p role="status">{mis ? 'Kijk nog eens naar de beschrijving.' : stap + ' van ' + (niveau + 1) + ' geholpen'}</p>
      <div className={s.acties}><button type="button" disabled={!af} onClick={klaar}>Rondleiding afronden</button></div>
    </>
  );
}

export function Uitje({ vak, niveau, klaar }: Props) {
  const Spel = { Keramist: Aardewerk, Botanicus: Kas, Museumgids: Zaal }[vak];
  return <Spel niveau={niveau} klaar={klaar} />;
}
