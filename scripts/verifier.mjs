// Usage : node scripts/verifier.mjs [--du-jour] [chemin/edition.json]
// --du-jour exige exactement les rubriques données par scripts/du-jour.mjs pour la date de l'édition.
import { readFileSync } from 'node:fs';
import { lireSuivis, themesDuJour, verifierEdition } from '../docs/edition.mjs';

const args = process.argv.slice(2);
const chemin = args.find((a) => !a.startsWith('--')) ?? new URL('../docs/edition.json', import.meta.url);
const edition = JSON.parse(readFileSync(chemin, 'utf8'));
const suivis = () => lireSuivis(readFileSync(new URL('../themes-suivis.md', import.meta.url), 'utf8'));
const erreurs = verifierEdition(edition, args.includes('--du-jour') ? themesDuJour(suivis(), edition.date) : undefined);

if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('Édition valide.');
