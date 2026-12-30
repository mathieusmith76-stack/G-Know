import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXTE_MAX, lienSur, lireSuivis, planDuJour, themesDuJour, verifierEdition } from '../docs/edition.mjs';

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
  assert.deepEqual(verifierEdition(e, presentes), []);
  assert.deepEqual(verifierEdition(e, [...presentes, 'absente']), ['rubrique manquante : absente']);
  assert.deepEqual(verifierEdition(e, presentes.slice(1)), [`rubrique en trop : ${presentes[0]}`]);
});

test('un thème par famille, à tour de rôle, et la question chaque jour', () => {
  const suivis = ['monde', 'sport', 'tech', 'question'];
  const lundi = planDuJour(suivis, '2027-01-04');
  const mardi = planDuJour(suivis, '2027-01-05');
  assert.equal(lundi.principaux.length, 2);
  assert.equal(themesDuJour(suivis, '2027-01-04').at(-1), 'question');
  assert.deepEqual([lundi.principaux[0], mardi.principaux[0]].sort(), ['monde', 'sport']);
  assert.deepEqual(lireSuivis('# titre\n- monde\r\n- sport\n'), ['monde', 'sport']);
});

test('un bonus de réflexion chaque jour, en plus des deux autres', () => {
  const suivis = ['monde', 'politique', 'societe', 'sport', 'citation', 'philosophie', 'psychologie'];
  for (const date of ['2027-01-04', '2027-01-05', '2027-01-06']) {
    const { principaux, bonus } = planDuJour(suivis, date);
    assert.equal(bonus.length, 3);
    assert.ok(['citation', 'philosophie', 'psychologie'].includes(bonus[0]));
    assert.ok(!principaux.includes(bonus[0]));
  }
});

test('deux bonus au plus hors réflexion, jamais un sujet déjà prévu', () => {
  const suivis = ['monde', 'politique', 'societe', 'sport', 'tech', 'sciences'];
  const { principaux, bonus } = planDuJour(suivis, '2027-01-04');
  assert.equal(bonus.length, 2);
  assert.equal(new Set([...principaux, ...bonus]).size, principaux.length + bonus.length);
  assert.deepEqual(planDuJour(['monde'], '2027-01-04').bonus, []);
});

test('un texte trop long est signalé', () => {
  const e = lire();
  e.sections[0].texte = 'a'.repeat(TEXTE_MAX + 1);
  assert.equal(verifierEdition(e).length, 1);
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
