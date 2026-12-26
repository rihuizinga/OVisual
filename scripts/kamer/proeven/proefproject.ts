import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { vi } from 'vitest';
import { SCHOON } from '../bron/git.ts';
import { maakVerzamelaar } from '../stand.ts';

/** Deze proeven draaien echt git; op een drukke computer duurt dat even. */
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

export const minuten = (aantal: number) => new Date(Date.now() - aantal * 60_000).toISOString();
export const LANGE_REGEL = `export const lang = '${'a'.repeat(150)}';\n`;
export const TREIN = 'a0123456789abcdef';

function schrijf(bestand: string, inhoud: string): void {
  mkdirSync(dirname(bestand), { recursive: true });
  writeFileSync(bestand, inhoud);
}

/** Een klein echt project met git, één agent in een eigen werkmap en een logboek. */
export function maakProefproject() {
  const wortel = realpathSync(mkdtempSync(join(tmpdir(), 'huiskamer-proef-')));
  const project = join(wortel, 'project');
  const werkmap = join(project, '.claude', 'worktrees', 'trein');
  const sessie = join(wortel, 'logs', project.replace(/[^\w]/g, '-'), 'gesprek');
  const logboek = join(sessie, 'subagents', `agent-${TREIN}.jsonl`);
  const git = (map: string, ...opdracht: string[]) =>
    execFileSync('git', ['-c', 'user.name=Proef', '-c', 'user.email=proef@example.nl', ...opdracht], {
      cwd: map,
      env: SCHOON,
      stdio: 'pipe',
    });
  let nummer = 0;

  schrijf(join(project, 'src/main.tsx'), "import './lib/3d/trein/bak.ts';\n");
  schrijf(join(project, 'src/lib/3d/trein/bak.ts'), 'export const bak = 1;\n');
  schrijf(join(project, '.gitignore'), '.claude\n.huiskamer\n.env\n');
  schrijf(join(project, '.env'), 'GEHEIM=nooit-tonen\n');
  git(project, 'init', '-q', '-b', 'main');
  git(project, 'add', '-A');
  git(project, 'commit', '-qm', 'Begin');
  git(project, 'worktree', 'add', '-q', '-b', 'trein', werkmap);
  schrijf(`${sessie}.jsonl`, '');
  const meta = (finished: boolean) =>
    schrijf(
      logboek.replace('.jsonl', '.meta.json'),
      JSON.stringify({ description: 'Geluid Agent: deuren die opengaan', finished, worktreePath: werkmap, worktreeBranch: 'trein' }),
    );
  meta(false);

  const regel = (tijd: string, message: object) =>
    appendFileSync(logboek, `${JSON.stringify({ uuid: `u${(nummer += 1)}`, timestamp: tijd, message })}\n`);

  /** Eén handeling met uitkomst, zoals die echt in een logboek staat. */
  function handeling(name: string, input: object, tijd = minuten(1), content = 'klaar', is_error = false): void {
    const id = `toolu_proef${(nummer += 1)}`;
    regel(tijd, { role: 'assistant', content: [{ type: 'tool_use', id, name, input }] });
    regel(tijd, { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content, is_error }] });
  }
  return {
    project,
    werkmap,
    git,
    handeling,
    klaar: () => {
      regel(minuten(1), { role: 'assistant', stop_reason: 'end_turn', content: [] });
      meta(true);
    },
    schrijf: (pad: string, inhoud: string) => schrijf(join(werkmap, pad), inhoud),
    schrijfHoofd: (pad: string, inhoud: string) => schrijf(join(project, pad), inhoud),
    // Hoe druk deze computer is, doet hier niet ter zake. De gewone meetduur test `computer.test.ts`.
    kamer: (budget?: number) => maakVerzamelaar(project, join(wortel, 'logs'), project, { budget, meetduur: 20 }),
    ruimOp: () => rmSync(wortel, { recursive: true, force: true }),
  };
}
