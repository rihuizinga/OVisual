/** Losse tekeningen in SVG, elk rond het punt (0, 0). */
export const STOFFEN = ['#e4572e', '#ffc917', '#3f7fd6', '#4fa678', '#b55fa8', '#f39c5a', '#6c6fd1', '#e98ba0'];

export function plaats(tekening: string, x: number, y: number, draai = 0, schaal = 1): string {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${draai.toFixed(1)}) scale(${schaal.toFixed(2)})">${tekening}</g>`;
}

const lijn = 'stroke="#33291f" stroke-opacity="0.35" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

const shirt = (kleur: string) => `
  <path d="M-30-46 L-72-22 L-56 12 L-38 2 L-42 58 Q0 68 42 56 L38 2 L58 10 L72-24 L30-46 Q0-26-30-46Z" fill="${kleur}" ${lijn}/>
  <path d="M-18 10 Q-6 26-14 48 M20 4 Q10 22 18 42" fill="none" ${lijn}/>`;

const broek = (kleur: string) => `
  <path d="M-40-56 L40-56 L56 58 L16 62 L2-12 L-14 62 L-54 56Z" fill="${kleur}" ${lijn}/>
  <path d="M-42-42 L42-42 M0-40 L2-12 M-30 0 Q-36 22-30 40" fill="none" ${lijn}/>`;

const sokken = (kleur: string) => `
  <path d="M-52-46 L-16-50 L-12 6 Q18 14 14 36 Q-14 48-46 32Z" fill="${kleur}" ${lijn}/>
  <path d="M-52-30 L-15-34" fill="none" stroke="#ffffff" stroke-width="9"/>
  <path d="M34-54 L64-34 L30 14 Q44 40 24 52 Q-4 44-2 16Z" fill="${kleur}" ${lijn}/>
  <path d="M26-41 L56-21" fill="none" stroke="#ffffff" stroke-width="9"/>`;

export const KLEREN = [shirt, broek, sokken];

export const prop = `
  <path d="M-20-6 L-10-20 L6-17 L20-8 L17 10 L4 20 L-13 16Z" fill="#fffdf7" ${lijn}/>
  <path d="M-10-20 L-3-3 L20-8 M-3-3 L4 20 M-3-3 L-20-6" fill="none" ${lijn}/>`;

export const kat = `
  <path d="M96 16 Q160 26 140-24" fill="none" stroke="#e08a3c" stroke-width="20" stroke-linecap="round"/>
  <ellipse cx="20" cy="10" rx="92" ry="44" fill="#f0a04b"/>
  <path d="M0-32 l8 26 M34-33 l2 28 M66-24 l-4 24" stroke="#d27a2c" stroke-width="9" stroke-linecap="round"/>
  <path d="M-116-30 L-108-66 L-84-46 L-60-48 L-40-68 L-30-30Z" fill="#f0a04b"/>
  <ellipse cx="-73" cy="-12" rx="46" ry="38" fill="#f0a04b"/>
  <path d="M-100-14 q9 9 18 0 M-64-14 q9 9 18 0 M-78 2 q5 7 10 0" fill="none" stroke="#5b3413" stroke-width="5" stroke-linecap="round"/>`;

export const plant = `
  <path d="M0-10 Q-54-46-46-92 Q-6-70 0-10 M0-10 Q50-40 56-84 Q12-72 0-10 M0-10 Q-14-80 6-116 Q26-70 0-10" fill="#4fa678" stroke="#2f7a55" stroke-width="3"/>
  <path d="M-34-14 H34 L26 40 H-26Z" fill="#e4572e"/><rect x="-39" y="-20" width="78" height="15" rx="4" fill="#c94420"/>`;

export const raam = `
  <rect x="-95" y="-72" width="190" height="144" rx="8" fill="#ffffff"/>
  <rect x="-83" y="-60" width="166" height="120" fill="#a9d6f5"/>
  <circle cx="42" cy="-26" r="19" fill="#ffd64f"/>
  <path d="M-83 60 V24 Q-40 0 0 24 T83 18 V60Z" fill="#7cc08e"/>
  <path d="M-60 44 h84 q22 0 22 16 h-106Z" fill="#ffc917"/><path d="M-52 48 h58 v7 h-58Z" fill="#003082"/>
  <path d="M0-60 V60 M-83 0 H83" stroke="#ffffff" stroke-width="7"/>`;
