import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLUS_MAX, RUBRIQUES, TEXTE_MAX, lienSur, lireSuivis, separerCitations, themesDuJour, tirageDuJour, verifierEdition } from '../docs/edition.mjs';

const lire = () => JSON.parse(readFileSync(new URL('../docs/edition.json', import.meta.url), 'utf8'));

test("l'édition livrée est valide", () => {
  assert.deepEqual(verifierEdition(lire()), []);
});

test('la question est obligatoire', () => {
  const e = lire();
  e.sections = e.sections.filter((s) => s.id !== 'question');
  assert.deepEqual(verifierEdition(e), ['rubrique manquante : question']);
});

test('une édition doit suivre les rubriques du jour, sans rien en trop', () => {
  const e = lire();
  const presentes = e.sections.map((s) => s.id);
  for (const s of e.sections.filter((x) => x.id !== 'question')) {
    s.plus = 'Contexte';
    s.en.plus = 'Context';
  }
  assert.deepEqual(verifierEdition(e, presentes), []);
  assert.deepEqual(verifierEdition(e, [...presentes, 'absente']), ['rubrique manquante : absente']);
  assert.deepEqual(verifierEdition(e, presentes.slice(1)), [`rubrique en trop : ${presentes[0]}`]);
});

const familleDe = (id) => RUBRIQUES.find((r) => r.id === id).groupe;
const FAMILLES = new Set(RUBRIQUES.map((r) => r.groupe));
const jours = (n) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));

test('deux thèmes différents par famille et la question, chaque jour', () => {
  for (const suivis of [[], ['monde', 'livre', 'histoire'], RUBRIQUES.map((r) => r.id)]) {
    for (const date of jours(30)) {
      const ids = themesDuJour(suivis, date);
      assert.equal(new Set(ids).size, FAMILLES.size * 2 + 1);
      assert.equal(ids.at(-1), 'question');
      for (const f of FAMILLES) assert.equal(ids.slice(0, -1).filter((id) => familleDe(id) === f).length, 2);
    }
  }
  assert.deepEqual(lireSuivis('# titre\n- monde\r\n- sport\n'), ['monde', 'sport']);
});

test('un thème suivi par famille chaque jour, et tous les thèmes passent en un mois', () => {
  const suivis = lireSuivis(readFileSync(new URL('../themes-suivis.md', import.meta.url), 'utf8'));
  const vus = new Set();
  for (const date of jours(30)) {
    const ids = themesDuJour(suivis, date);
    ids.forEach((id) => vus.add(id));
    for (const f of FAMILLES) assert.ok(ids.some((id) => familleDe(id) === f && suivis.includes(id)), `${date} ${f}`);
  }
  assert.deepEqual(RUBRIQUES.filter((r) => !vus.has(r.id)), []);
});

const editionDu = (date) => ({ date, sections: themesDuJour([], date).map((id) => ({ id })) });
const TOUS = RUBRIQUES.map((r) => r.id);
const idsDe = ({ principaux, bonus, question }) => [...principaux, ...bonus, ...question].map((s) => s.id);

test('chaque personne a un sujet par famille, trois bonus dont un de réflexion, et la question', () => {
  for (const date of jours(20)) {
    const tirage = tirageDuJour(editionDu(date), TOUS, 'a');
    assert.equal(new Set(tirage.principaux.map((s) => familleDe(s.id))).size, FAMILLES.size);
    assert.equal(tirage.principaux.length, FAMILLES.size);
    assert.equal(tirage.bonus.length, 3);
    assert.equal(familleDe(tirage.bonus[0].id), 'Réflexion');
    assert.equal(new Set(idsDe(tirage)).size, 11);
  }
});

test('le tirage est stable pour une personne et varie de l’une à l’autre', () => {
  const e = editionDu('2027-01-04');
  assert.deepEqual(tirageDuJour(e, TOUS, 'a'), tirageDuJour(e, TOUS, 'a'));
  const differents = new Set(Array.from({ length: 20 }, (_, i) => idsDe(tirageDuJour(e, TOUS, `p${i}`)).sort().join()));
  assert.ok(differents.size > 10, `${differents.size} tirages différents`);
});

test('un thème décoché n’est jamais montré', () => {
  const themes = ['monde', 'sport', 'cinema'];
  for (const date of jours(20)) {
    for (const id of idsDe(tirageDuJour(editionDu(date), themes, 'a'))) assert.ok(themes.includes(id));
  }
});

test('un texte trop long est signalé', () => {
  const e = lire();
  e.sections[0].texte = 'a'.repeat(TEXTE_MAX + 1);
  assert.equal(verifierEdition(e).length, 1);
});

test('« en savoir plus » est exigé pour l’édition du jour, dans les deux langues, et pas trop long', () => {
  const section = (plus, plusEn) => ({
    id: 'sport', titre: 'T', texte: 'x', plus, source: { nom: 'S', url: 'https://exemple.fr' },
    en: { titre: 'T', texte: 'x', plus: plusEn },
  });
  const erreurs = (s, attendues) => verifierEdition({ date: '2027-01-04', sections: [s] }, attendues).filter((m) => m.includes('savoir plus'));
  assert.equal(erreurs(section(undefined, undefined), ['sport']).length, 2);
  assert.equal(erreurs(section(undefined, undefined)).length, 0); // les anciennes éditions restent lisibles
  assert.equal(erreurs(section('Suite', undefined)).length, 1);
  assert.equal(erreurs(section('a'.repeat(PLUS_MAX + 1), 'More')).length, 1);
  assert.equal(erreurs(section('Suite', 'More'), ['sport']).length, 0);
});

test('une actu sans source est refusée, la question ouverte est acceptée', () => {
  const e = lire();
  const actu = e.sections.find((s) => s.id !== 'question');
  delete actu.source;
  assert.deepEqual(verifierEdition(e), [`${actu.id} : source https manquante`]);
});

test('seuls les liens https sont acceptés', () => {
  assert.equal(lienSur('javascript:alert(1)'), false);
  assert.equal(lienSur('http://exemple.fr'), false);
  assert.equal(lienSur('https://exemple.fr'), true);
});

test('des données absentes ne font pas planter la vérification', () => {
  assert.ok(verifierEdition(null).length > 0);
});

test('les mots cités sont séparés, seulement pour une citation ou un livre', () => {
  assert.deepEqual(separerCitations('citation', '« Moi. » Dans ses Essais, « De l’amitié ».'), [
    { texte: 'Moi.', cite: true }, { texte: ' Dans ses Essais, ' }, { texte: 'De l’amitié', cite: true }, { texte: '.' },
  ]);
  assert.deepEqual(separerCitations('livre', '"Hello." Then “you”'), [{ texte: 'Hello.', cite: true }, { texte: ' Then ' }, { texte: 'you', cite: true }]);
  assert.deepEqual(separerCitations('citation', 'Sans guillemets, ou « mal fermé'), [{ texte: 'Sans guillemets, ou « mal fermé' }]);
  assert.deepEqual(separerCitations('mot', '« réveil »'), [{ texte: '« réveil »' }]);
});
