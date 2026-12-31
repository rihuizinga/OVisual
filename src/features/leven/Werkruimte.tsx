import { useState, type ReactNode } from 'react';
import s from './Leven.module.css';

const zalen: Record<string, [string, string, string]> = {
  Docent: ['Klaslokaal', 'Naar het bord', '#647d76'],
  Bibliotheek: ['Bibliotheek', 'Naar de werkplek', '#62708d'],
  Zorgmedewerker: ['Patiëntenkamer', 'Naar het bed', '#b5dbdc'],
  Brandweerman: ['Kazerne', 'Naar de tankautospuit', '#84747a'],
  Politieagent: ['Meldkamer', 'Naar het scherm', '#516885'],
  Keramist: ['Keramiekatelier', 'Naar de draaischijf', '#d2ad86'],
  Botanicus: ['Tropische kas', 'Naar de kweektafel', '#86bd9b'],
  Museumgids: ['Museumzaal', 'Bekijk het kunstwerk', '#206166'],
  Schilder: ['Schildersatelier', 'Naar de ezel', '#cf956c'],
};

function Instrument({ vak }: { vak: string }) {
  if (vak === 'Zanger') return <g>
    <path d="M160 75v82m-21 0h42" stroke="#baced6" strokeWidth="5" />
    <rect x="148" y="46" width="24" height="40" rx="12" fill="#eac674" />
    <path d="M151 56h18m-18 7h18m-18 7h18" stroke="#484056" strokeWidth="3" />
  </g>;
  if (vak === 'Gitarist') return <g transform="rotate(13 160 110)">
    <path d="M148 87q-18 3-13 22c5 10-13 12-9 33q4 21 34 21t34-21c4-21-14-23-9-33q5-19-13-22Z" fill="#e69944" />
    <path d="M160 39v75" stroke="#713e2e" strokeWidth="12" />
    <circle cx="160" cy="116" r="13" fill="#302332" stroke="#fcdc8d" strokeWidth="2" />
    <path d="M158 38v105m4-105v105" stroke="white" />
  </g>;
  return <g fill="#191a32">
    <path d="M95 158V70q17-12 44-12h86v100h-9v-42H104v42Z" />
    <rect x="102" y="89" width="116" height="21" fill="#fff5dd" />
    {Array.from({ length: 14 }, (_, i) =>
      <rect key={i} x={108 + i * 8} y="89" width="4" height={i % 7 === 2 || i % 7 === 6 ? 1 : 13} />)}
  </g>;
}

function Tafel({ vak }: { vak: string }) {
  return <g>
    <path fill="#684633" d="M85 161v-49h150v49h-10v-36H95v36Z" />
    <path d="M79 113h162" stroke="#edba83" strokeWidth="8" />
    {vak === 'Politieagent' ? <>
      <rect x="105" y="44" width="110" height="66" rx="5" fill="#162435" />
      <path d="M111 50h98v50h-98Z" fill="#38758a" />
      <path d="m111 80 38-23 60 34m-67 9 23-50m25 0-19 50" stroke="#aeebec" strokeWidth="3" fill="none" />
      <circle cx="159" cy="68" r="6" fill="#ffcf42" />
    </> : vak === 'Keramist' ? <>
      <ellipse cx="160" cy="104" rx="49" ry="7" fill="#493e46" />
      <path d="M139 46q20 13-1 24t8 33h28q29-22 8-33t-1-24Z" fill="#fcf7e5" />
      <path d="M141 55h38m-46 23q27 21 54 0m-47 18h40" stroke="#2653a0" strokeWidth="5" fill="none" />
      <circle cx="160" cy="74" r="7" fill="#2653a0" />
    </> : [-39, 0, 39].map((x) => <g key={x} transform={`translate(${x} 0)`}>
      <path d="M160 92q-34-4-25-30 20 2 25 19 1-29 24-31 6 20-24 42" fill={x ? '#29694e' : '#74a538'} />
      <path d="M144 86h32l-4 23h-24Z" fill="#cf6949" />
    </g>)}
  </g>;
}

function Werkplek({ vak }: { vak: string }) {
  if (vak === 'Docent' || vak === 'Bibliotheek') return <g>
    <rect x="85" y="46" width="150" height="70" fill="#204839" stroke="#dcbe91" strokeWidth="5" />
    <text x="160" y="90" textAnchor="middle" fill="#fff" fontSize="24">{vak === 'Docent' ? '3 × 4 = ?' : 'TU Library'}</text>
    <path d="M92 159v-27h136v27" stroke="#7b4123" strokeWidth="10" fill="none" />
    <rect x="76" y="121" width="168" height="12" rx="4" fill="#e1a468" />
    <path d="M98 116h36m-33-10h36" stroke="#e8e4de" strokeWidth="9" />
  </g>;
  if (vak === 'Brandweerman') return <g>
    <rect x="74" y="48" width="172" height="95" rx="10" fill="#d53b31" />
    <path d="M89 59h142v44H89Z" fill="#2a3a4b" />
    <path d="M160 58v45M85 113h150" stroke="white" strokeWidth="6" />
    <path d="M84 146h34m84 0h34" stroke="#242438" strokeWidth="22" />
    <path d="M87 128h25m96 0h25" stroke="#ffe48f" strokeWidth="10" />
    <path d="M92 44h27m82 0h27" stroke="#68dbff" strokeWidth="9" />
  </g>;
  if (vak === 'Zorgmedewerker') return <g>
    <path d="M80 155V82m0 43h164v30m0-31V95" stroke="#425c6e" strokeWidth="7" />
    <rect x="84" y="103" width="156" height="19" rx="6" fill="#fffef0" />
    <ellipse cx="109" cy="99" rx="24" ry="10" fill="white" />
    <path d="M134 121V89h102v32Z" fill="#52a9b5" />
    <path d="M162 37v38m-19-19h38" stroke="#d54a48" strokeWidth="12" />
  </g>;
  if (vak === 'Museumgids' || vak === 'Schilder') return <g>
    {vak === 'Schilder' && <path d="M111 164l49-140 49 140" stroke="#75452a" strokeWidth="8" fill="none" />}
    <rect x="100" y="40" width="120" height="88" fill="#ffce73" stroke="#895432" strokeWidth="4" />
    <path d="M109 49h102v70H109Z" fill="#94cad7" />
    <circle cx="183" cy="70" r="12" fill="#fff3ba" />
    <path d="M109 93l15-14 14 12V72l6-18 6 18v21l17-10 15 11 15-12 14 11v26H109Z" fill="#34445a" />
    <path d="M109 101h102v18H109Z" fill="#498093" />
    <path d="M130 105h31m14 7h26" stroke="#ffd19e" strokeWidth="3" />
  </g>;
  return zalen[vak] ? <Tafel vak={vak} /> : <Instrument vak={vak} />;
}

export function Werkruimte({ vak, locatie, kinderen, verlaat }: { vak: string; locatie: string; kinderen: ReactNode; verlaat: () => void }) {
  const [actief, kies] = useState('');
  const ruimte = locatie === 'de TU Library' ? 'Bibliotheek' : vak === 'Stadsgids' ? 'Museumgids' : vak;
  const [zaal, actie, tint] = zalen[ruimte] ?? ['Theaterzaal', 'Naar het podium', '#482849'];
  const open = actief === vak;
  return (
    <>
      <h3>{zaal === 'Theaterzaal' && locatie !== 'Theater de Veste' ? 'Cafépodium' : zaal} · {locatie}</h3>
      {open ? kinderen : <button className={s.start} type="button" onClick={() => kies(vak)} aria-label={actie}>
        <svg viewBox="0 0 320 214" width="100%" aria-hidden="true">
          <rect width="320" height="214" rx="14" fill={tint} />
          <path d="M0 0l51 26v102L0 171Zm320 0-51 26v102l51 43Z" fill="#182439" opacity=".31" />
          <path d="M0 171l51-43h218l51 43v43H0Z" fill="#8d6857" />
          {[79, 160, 241].map((x) => <g key={x} transform={`translate(${x} 0)`}>
            <path d="M0 0v21" stroke="#19314e" strokeWidth="3" />
            <path d="M-12 15h24l7 10h-38Z" fill="#17283c" />
            <path d="M-15 25h30l60 118H-75Z" fill="#fff4b7" opacity=".17" />
            <path d="M-14 26h28" stroke="#ffffdb" strokeWidth="3" />
          </g>)}
          <ellipse cx="160" cy="155" rx="111" ry="11" fill="#271c31" opacity=".35" />
          <Werkplek vak={ruimte} />
          <rect x="30" y="171" width="260" height="36" rx="18" fill="#ffd044" />
          <text x="160" y="194" fontSize="16" textAnchor="middle" fill="#111e46" fontWeight="bold">{actie} ›</text>
        </svg>
      </button>}
      <div className={s.keuzes}>
        {open && <button type="button" onClick={() => kies('')}>Terug naar de zaal</button>}
        <button type="button" onClick={verlaat}>Verlaat werkplek</button>
      </div>
    </>
  );
}
