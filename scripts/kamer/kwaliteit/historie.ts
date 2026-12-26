import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Geheugen } from '../bron/geheugen.ts';
import { commits, HOOFDTAK, SCHOON } from '../bron/git.ts';
import type { Meting } from '../typen.ts';
import { leesInhouden, maakMeter, meetProject } from './meet.ts';
import { tel } from './register.ts';

/**
 * Meet oudere versies van de hoofdversie alsnog na, zodat de grafiek niet leeg begint.
 * Dit zijn echte metingen van echte versies; tests draaien we niet achteraf en blijven dus onbekend.
 */
export async function meetHistorie(project: string, geheugen: Geheugen, aantal = 60): Promise<void> {
  const bekend = geheugen.lees<Record<string, Meting>>('historie', {});
  const nieuw = commits(project, HOOFDTAK, aantal)
    .filter(({ hash }) => !bekend[hash])
    .reverse();
  if (nieuw.length === 0) return;
  const meter = maakMeter(project);
  const tijdelijk = mkdtempSync(join(tmpdir(), 'huiskamer-'));
  try {
    for (const { hash, tijd } of nieuw) {
      const map = join(tijdelijk, hash);
      mkdirSync(map);
      const pak = execFileSync('git', ['archive', hash], { cwd: project, env: SCHOON, maxBuffer: 512 * 1024 * 1024 });
      execFileSync('tar', ['-x', '-C', map], { input: pak });
      const { vondsten } = await meetProject(leesInhouden(map), meter);
      bekend[hash] = { tijd, aantallen: tel(vondsten), bijAgents: 0, versie: hash };
      rmSync(map, { recursive: true });
    }
  } finally {
    rmSync(tijdelijk, { recursive: true, force: true });
  }
  geheugen.bewaar('historie', bekend);
}
