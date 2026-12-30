// Usage : node scripts/du-jour.mjs [AAAA-MM-JJ]
// Affiche les rubriques à rédiger : une par famille de thèmes suivis, les bonus, plus la question.
import { readFileSync } from 'node:fs';
import { RUBRIQUES, lireSuivis, planDuJour, themesDuJour } from '../docs/edition.mjs';

const date = process.argv[2] ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const suivis = lireSuivis(readFileSync(new URL('../themes-suivis.md', import.meta.url), 'utf8'));

const { bonus } = planDuJour(suivis, date);
console.log(`Rubriques du ${date} :`);
for (const id of themesDuJour(suivis, date)) {
  const { nom, groupe } = RUBRIQUES.find((r) => r.id === id);
  console.log(`- ${id} (${groupe} : ${nom})${bonus.includes(id) ? ' — bonus, ajoute "bonus": true' : ''}`);
}
