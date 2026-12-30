// Usage : node scripts/verifier.mjs [chemin/edition.json]
import { readFileSync } from 'node:fs';
import { verifierEdition } from '../docs/edition.mjs';

const chemin = process.argv[2] ?? new URL('../docs/edition.json', import.meta.url);
const erreurs = verifierEdition(JSON.parse(readFileSync(chemin, 'utf8')));

if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('Édition valide.');
