import { useState } from 'react';
import s from './Leven.module.css';

type Kunst = 'Schilder' | 'Beeldhouwer' | 'Interieurontwerper';
type Props = { vak: Kunst | 'Brandweerman' | 'Politieagent'; niveau: number; klaar: () => void };
const materialen = {
  Schilder: ['Ochtend', 'Avond', 'Nacht'],
  Beeldhouwer: ['Marmer', 'Brons', 'Koper'],
  Interieurontwerper: ['Indigo', 'Mosgroen', 'Koraal'],
};
const vormen = {
  Schilder: ['Gracht', 'Toren', 'Brug'],
  Beeldhouwer: ['Boog', 'Spiraal', 'Kristal'],
  Interieurontwerper: ['Bank', 'Bureau', 'Tafel'],
};
const kleuren = ['#255496', '#347466', '#b54e3a'];
const silhouet = [
  'M78 101V63A42 42 0 0 1 162 63V101H138V63A18 18 0 0 0 102 63V101Z',
  'M104 101Q161 81 110 64T143 13Q106 32 145 48T130 101Z',
  'M120 12L152 53L131 101H108L88 53Z',
];

function Voorbeeld({ vak, a, b }: { vak: Kunst; a: number; b: number }) {
  return (
    <svg viewBox="0 0 240 130" width="100%" role="img" aria-label={materialen[vak][a] + ' · ' + vormen[vak][b]}>
      <rect width="240" height="130" rx="8" fill="#efe2d0" />
      {vak === 'Schilder' && <>
        <rect width="240" height="130" rx="8" fill={['#9bdbeb', '#fa9661', '#383f7e'][a]} />
        <circle cx="181" cy="33" r="16" fill="#ffefae" />
        <path d="M0 94H240V130H0Z" fill="#30789a" />
        {[0, 29, 58, 153, 182, 211].map((x) => (
          <g key={x} transform={'translate(' + x + ' ' + (x % 3) * 5 + ')'}>
            <path d="M0 84V57L15 41L29 57V84Z" fill={['#a84637', '#efc080', '#783d43'][x % 3]} />
            <path d="M8 62V72M20 62V72" stroke="#fff1bc" strokeWidth="6" />
          </g>
        ))}
        <path d="M0 89H87M153 89H240M78 108H119M135 119H191" stroke="#173c56" strokeWidth="5" />
        {b === 1 && <path d="M106 94V42L119 7L132 42V94Z" fill="#654440" />}
        {b === 2 && <path d="M61 95Q120 44 179 95" stroke="#733f36" strokeWidth="10" fill="none" />}
      </>}
      {vak === 'Beeldhouwer' && <>
        <ellipse cx="136" cy="114" rx="66" ry="7" fill="#b9ac9f" />
        <rect x="83" y="100" width="74" height="15" fill="#354356" />
        <path d={silhouet[b]} fill={['#fffefa', '#886342', '#ba5d34'][a]} stroke="#756053" />
        <path d={silhouet[b]} fill="#162844" opacity="0.22" transform="translate(240 0) scale(-1 1)" />
      </>}
      {vak === 'Interieurontwerper' && <>
        <path d="M0 101H240V130H0Z" fill="#b8865d" />
        <rect x="40" y="14" width="60" height="43" fill="#8fcadd" stroke="white" strokeWidth="5" />
        <path d="M70 14V57M40 36H100" stroke="white" strokeWidth="3" />
        <path d="M180 0V30" stroke="#303952" />
        <path d="M159 45Q180 10 201 45Z" fill="#e1a12b" />
        <ellipse cx="120" cy="111" rx="91" ry="10" fill="#ead5a9" />
        <path d="M63 81V110M177 81V110" stroke="#493425" strokeWidth="6" />
        {b === 0 && <rect x="53" y="62" width="134" height="32" rx="10" fill={kleuren[a]} />}
        {b === 1 && <path d="M98 77V53H142V77Z" fill="#25353b" />}
        {b === 2 && <path d="M110 57H130L125 80H115Z" fill="#e7a03a" />}
        <rect x="45" y="79" width="150" height={b === 0 ? 21 : 8} rx="4" fill={kleuren[a]} stroke="#432e2b" />
      </>}
    </svg>
  );
}

function Meldkamer({ vak, niveau, klaar }: Props) {
  const [gevonden, zet] = useState<number[]>([]);
  const [tip, meld] = useState('');
  const brand = vak === 'Brandweerman';
  const plekken = Array.from({ length: 6 + niveau * 3 }, (_, i) => i + 1);
  const code = niveau * 3 + 4;
  const doel = plekken.filter((i) => brand ? (i + niveau) % 3 === 0 : (i + 2) % plekken.length + 1 === code);
  const gelukt = gevonden.length === doel.length;
  return (
    <>
      <p>{brand ? 'Blus alle brandende ramen.' : 'Vind de gestolen fiets met framenummer ' + (500 + code * 7) + '.'}</p>
      <div className={s.keuzes}>
        {plekken.map((i) => <button key={i} type="button" disabled={gevonden.includes(i) || gelukt} onClick={() => {
          if (!doel.includes(i)) return meld(brand ? 'Dat raam is veilig.' : 'Controleer het nummer nog eens.');
          zet([...gevonden, i]);
          meld(brand ? 'Raam geblust!' : 'Fiets teruggevonden!');
        }}>
          {gevonden.includes(i) ? '✓' : brand ? (doel.includes(i) ? '🔥' : '🪟') : 500 + ((i + 2) % plekken.length + 1) * 7}
        </button>)}
      </div>
      <p role="status">{tip}</p>
      <div className={s.acties}><button type="button" disabled={!gelukt} onClick={klaar}>Melding afronden</button></div>
    </>
  );
}

export function Atelier({ vak, niveau, klaar }: Props) {
  const [kleur, kiesKleur] = useState(-1);
  const [vorm, kiesVorm] = useState(-1);
  if (vak === 'Brandweerman' || vak === 'Politieagent') return <Meldkamer vak={vak} niveau={niveau} klaar={klaar} />;
  const wens = niveau === 3 ? 'Maak je eigen ontwerp voor de finale.' : 'De klant kiest ' + vormen[vak][niveau] + '. Kies zelf de stijl.';
  const geldig = kleur >= 0 && vorm >= 0 && (niveau === 3 || vorm === niveau);
  return (
    <>
      <Voorbeeld vak={vak} a={Math.max(0, kleur)} b={Math.max(0, vorm)} />
      <p className={s.tip}>{wens}</p>
      <div className={s.keuzes}>
        {vormen[vak].map((naam, i) => <button type="button" key={naam} aria-pressed={i === vorm} onClick={() => kiesVorm(i)}>
          {i === vorm && '✓ '}{naam}
        </button>)}
      </div>
      <p>Kies je stijl</p>
      <div className={s.keuzes}>
        {materialen[vak].map((naam, i) => <button type="button" key={naam} aria-pressed={i === kleur} onClick={() => kiesKleur(i)}>
          {i === kleur && '✓ '}{naam}
        </button>)}
      </div>
      <div className={s.acties}>
        <button type="button" disabled={!geldig} onClick={klaar}>{niveau === 3 ? 'Onthullen' : 'Ontwerp inleveren'}</button>
      </div>
    </>
  );
}
