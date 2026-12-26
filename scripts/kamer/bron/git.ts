import { execFileSync } from 'node:child_process';

export const HOOFDTAK = 'main';

/** Tijdens een commit wijst git zelf met `GIT_DIR` naar één map. Dan zou elke vraag over die map gaan. */
export const SCHOON = Object.fromEntries(Object.entries(process.env).filter(([naam]) => !naam.startsWith('GIT_')));

/** Vraagt iets aan git, altijd vanuit de eigen projectmap en zonder iets te veranderen. */
export function git(map: string, ...opdracht: string[]): string {
  try {
    return execFileSync('git', ['--no-optional-locks', '-c', 'core.quotepath=off', ...opdracht], {
      cwd: map,
      env: SCHOON,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch (fout) {
    // `git diff --no-index` eindigt met 1 als er verschil is; dat is geen fout.
    const { status, stdout } = fout as { status?: number; stdout?: string };
    return status === 1 && opdracht[0] === 'diff' ? (stdout ?? '') : '';
  }
}

export const regelsVan = (tekst: string) => tekst.split('\n').filter(Boolean);

const bomen = new Map<string, Map<string, string>>();

/** Alle bestanden van een versie met hun vingerafdruk. */
export function boom(map: string, versie: string): Map<string, string> {
  const hash = git(map, 'rev-parse', '--verify', '--quiet', `${versie}^{commit}`).trim();
  const bewaard = bomen.get(hash);
  if (bewaard) return bewaard;
  const inhoud = new Map(
    regelsVan(git(map, 'ls-tree', '-r', hash || versie)).map((regel) => {
      const [kop, pad] = regel.split('\t');
      return [pad!, kop!.split(' ')[2]!] as const;
    }),
  );
  if (hash) bomen.set(hash, inhoud);
  return inhoud;
}

export interface Commit {
  hash: string;
  tijd: string;
  onderwerp: string;
  bestanden: string[];
}

export function commits(map: string, bereik: string, aantal = 400): Commit[] {
  const uitvoer = git(map, 'log', '--no-merges', `-${aantal}`, '--format=%x1e%h%x1f%cI%x1f%s', '--name-only', bereik, '--');
  return uitvoer
    .split('\x1e')
    .filter((deel) => deel.trim())
    .map((deel) => {
      const [kop, ...bestanden] = regelsVan(deel);
      const [hash, tijd, onderwerp] = kop!.split('\x1f');
      return { hash: hash!, tijd: new Date(tijd!).toISOString(), onderwerp: onderwerp ?? '', bestanden };
    });
}

/** De werkmappen van dit project, met hun tak. De eerste is de hoofdmap. */
export function werkmappen(map: string): { pad: string; tak?: string }[] {
  return git(map, 'worktree', 'list', '--porcelain')
    .split('\n\n')
    .filter((deel) => deel.trim())
    .map((deel) => ({
      pad: /^worktree (.+)$/m.exec(deel)![1]!,
      tak: /^branch refs\/heads\/(.+)$/m.exec(deel)?.[1],
    }));
}
