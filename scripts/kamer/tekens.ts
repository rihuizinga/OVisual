// Voor de koerier. Zonder woorden: haalt bij GitHub op wie werk opstuurde en of de hoofdversie goed is.
// Met woorden: bewaart welke sessies draaien, bijvoorbeeld: node scripts/kamer/tekens.ts bus=ja schoonmaak=uit
import { maakGeheugen } from './bron/geheugen.ts';
import { werkmappen } from './bron/git.ts';
import { GEEN_GITHUB, vraagGithub } from './bron/tekens/github.ts';
import { leesSessies } from './bron/tekens/sessies.ts';

const project = process.cwd();
const geheugen = maakGeheugen(werkmappen(project)[0]?.pad ?? project);
const delen = process.argv.slice(2);
if (delen.length) {
  geheugen.bewaar('sessies', leesSessies(delen, new Date().toISOString()));
  console.log(`goed: ${delen.length} sessies bewaard`);
} else {
  const github = vraagGithub(project, geheugen.lees('github', GEEN_GITHUB));
  geheugen.bewaar('github', github);
  const { controle } = github;
  console.log(`goed: hoofdversie ${controle ? `${controle.versie} ${controle.uitslag}` : 'zonder verse uitslag'}`);
}
