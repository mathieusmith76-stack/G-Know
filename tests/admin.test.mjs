import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIS, fenetre, part, plafond, pluriel, quand } from '../docs/admin.mjs';
import { lireEtat } from '../docs/memoire.mjs';

const suite = (n, lancement) => Array.from({ length: n }, (_, i) => ({ jour: i, inscrits: i >= lancement ? 1 : 0 }));

test('les graphiques commencent au lancement, avec une semaine au moins', () => {
  assert.equal(fenetre(suite(90, 88), 30).length, 7);
  assert.equal(fenetre(suite(90, 70), 30).length, 20);
  assert.equal(fenetre(suite(90, 70), 7).length, 7);
  assert.equal(fenetre(suite(90, 0), 90).length, 90);
  assert.equal(fenetre(suite(90, 90), 30).length, 7);
});

test('le haut de l’axe est rond, pair et assez grand', () => {
  assert.deepEqual([0, 1, 3, 5, 9, 10, 11, 25, 99, 101, 300].map(plafond), [2, 2, 4, 6, 10, 10, 20, 40, 100, 200, 400]);
});

test('les dates se lisent à l’heure de Paris', () => {
  assert.equal(quand('2026-12-31T10:54:00Z', '2026-12-31'), 'à 11:54');
  assert.equal(quand('2026-12-30T23:30:00Z', '2026-12-31'), 'à 00:30');
  assert.equal(quand('2026-12-30T22:30:00Z', '2026-12-31'), 'hier');
  assert.equal(quand('2026-12-27T10:00:00Z', '2026-12-31'), 'il y a 4 j');
});

test('pourcentages, pluriels et tris', () => {
  assert.equal(part(1, 3), '33 %');
  assert.equal(part(0, 0), '–');
  assert.deepEqual([pluriel(0, 'groupe'), pluriel(1, 'groupe'), pluriel(2, 'groupe')], ['0 groupe', '1 groupe', '2 groupes']);
  const gens = [{ prenom: 'B', nom: 'B', vu: '1', inscrit: '2', jours: 1, points: 9 }, { prenom: 'A', nom: 'A', vu: '2', inscrit: '1', jours: 3, points: 0 }];
  const premier = (id) => [...gens].sort(TRIS[id].ordre)[0].prenom;
  assert.deepEqual(['vu', 'jours', 'points', 'inscrit', 'nom'].map(premier), ['A', 'A', 'B', 'B', 'A']);
});

test('le repère du créateur se garde sur l’appareil', () => {
  const profil = { jeton: 'x'.repeat(36), prenom: 'Ada', nom: 'L', inscrit: true };
  assert.equal(lireEtat(JSON.stringify({ profil })).profil.createur, undefined);
  assert.equal(lireEtat(JSON.stringify({ profil: { ...profil, createur: true } })).profil.createur, true);
});
