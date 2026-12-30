import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXTE_MAX, lienSur, verifierEdition } from '../docs/edition.mjs';

const lire = () => JSON.parse(readFileSync(new URL('../docs/edition.json', import.meta.url), 'utf8'));

test("l'édition livrée est valide", () => {
  assert.deepEqual(verifierEdition(lire()), []);
});

test('une rubrique manquante est signalée', () => {
  const e = lire();
  e.sections = e.sections.filter((s) => s.id !== 'sport');
  assert.deepEqual(verifierEdition(e), ['rubrique manquante : sport']);
});

test('un texte trop long est signalé', () => {
  const e = lire();
  e.sections[0].texte = 'a'.repeat(TEXTE_MAX + 1);
  assert.equal(verifierEdition(e).length, 1);
});

test('une actu sans source est refusée, la question ouverte est acceptée', () => {
  const e = lire();
  delete e.sections[0].source;
  assert.deepEqual(verifierEdition(e), ['monde : source https manquante']);
});

test('seuls les liens https sont acceptés', () => {
  assert.equal(lienSur('javascript:alert(1)'), false);
  assert.equal(lienSur('http://exemple.fr'), false);
  assert.equal(lienSur('https://exemple.fr'), true);
});

test('des données absentes ne font pas planter la vérification', () => {
  assert.ok(verifierEdition(null).length > 0);
});
