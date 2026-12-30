import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RUBRIQUES } from '../docs/edition.mjs';
import { FAMILLES_EN, TEXTES, THEMES_EN, langueAppareil } from '../docs/langue.mjs';
import { aRevoir, basculerLike, codeCourt, ecrireCode, estAime, fusionner, lireCode, lienPartage, lireEtat, lirePartage, parGroupes, parOrdreAlphabetique, parTheme, resumeGouts, themesParDefaut } from '../docs/memoire.mjs';

const section = (id, titre = 'Titre') => ({ id, titre, texte: 'Texte', source: { nom: 'S', url: 'https://exemple.fr' } });

test('un like se pose puis se retire', () => {
  const s = section('tech');
  const likes = basculerLike([], '2026-12-30', s, '2026-12-30');
  assert.equal(estAime(likes, '2026-12-30', s), true);
  assert.deepEqual(basculerLike(likes, '2026-12-30', s, '2026-12-30'), []);
});

test('un autre sujet le même jour n’est pas déjà aimé', () => {
  const likes = basculerLike([], '2026-12-30', section('sport', 'A'), '2026-12-30');
  assert.equal(estAime(likes, '2026-12-30', section('sport', 'B')), false);
});

test('les favoris sont rangés par rubrique, les plus récents d’abord', () => {
  let likes = [];
  for (const [id, titre] of [['sport', 'A'], ['monde', 'B'], ['sport', 'C']]) {
    likes = basculerLike(likes, '2026-12-30', section(id, titre), '2026-12-30');
  }
  const groupes = parTheme(likes);
  assert.deepEqual(groupes.map((g) => g.rubrique.id), ['monde', 'sport']);
  assert.deepEqual(groupes[1].likes.map((l) => l.titre), ['C', 'A']);
});

test('un rappel attend deux jours, et il y en a deux au plus', () => {
  let likes = [];
  for (const titre of ['A', 'B', 'C']) likes = basculerLike(likes, '2026-12-30', section('tech', titre), '2026-12-30');
  assert.equal(aRevoir(likes, '2026-12-31').length, 0);
  const rappels = aRevoir(likes, '2027-01-01');
  assert.equal(rappels.length, 2);
  assert.notEqual(rappels[0].cle, rappels[1].cle);
});

test('des données abîmées donnent un état vide', () => {
  for (const brut of [null, '', 'pas du json', '{"likes":[null,{"cle":1}],"themes":["inconnu"]}']) {
    assert.deepEqual(lireEtat(brut), { likes: [], themes: null, style: 'auto', langue: 'fr', graine: '' });
  }
});

test('les réglages enregistrés sont relus, un style inconnu revient à « auto »', () => {
  const lu = lireEtat(JSON.stringify({ themes: ['tech'], style: 'rose' }));
  assert.deepEqual(lu, { likes: [], themes: ['tech'], style: 'rose', langue: 'fr', graine: '' });
  assert.equal(lireEtat('{"style":"arc-en-ciel"}').style, 'auto');
  assert.equal(lireEtat('{"style":"blanc"}').style, 'auto');
  assert.equal(lireEtat('{"langue":"en","graine":"x"}').langue, 'en');
  assert.equal(lireEtat('{"graine":"x"}').graine, 'x');
});

test('chaque thème et chaque famille a son nom anglais, et les deux langues ont les mêmes textes', () => {
  for (const r of RUBRIQUES) assert.ok(THEMES_EN[r.id] && FAMILLES_EN[r.groupe], r.id);
  assert.deepEqual(Object.keys(TEXTES.en), Object.keys(TEXTES.fr));
});

test('un lien partagé désigne une info, un lien abîmé est ignoré', () => {
  const lien = new URL(lienPartage('https://exemple.fr/G-Know/', '2026-12-30', 'faits-divers'));
  assert.deepEqual(lirePartage(lien.search), { date: '2026-12-30', id: 'faits-divers' });
  for (const recherche of ['', '?info=', '?info=2026-12-30.inconnu', '?info=<b>.sport']) assert.equal(lirePartage(recherche), null);
});

test('un code de transfert redonne réglages et favoris, même coupé en plusieurs lignes', async () => {
  const likes = basculerLike([], '2026-12-30', section('tech', 'Éléphant « rose » 🐘'), '2026-12-30');
  const etat = { likes, themes: ['tech', 'sport'], style: 'rose', langue: 'en', graine: 'abc' };
  const code = await ecrireCode(etat);
  assert.match(code, /^GK1\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(await lireCode(` ${code.slice(0, 20)}\n${code.slice(20)} `), etat);
});

test('un code court garde ses majuscules, avec « WIS » dans tous les sens', () => {
  assert.equal(codeCourt(' WISaB3dE\n'), 'WISaB3dE');
  assert.equal(codeCourt('Wis aB3dE'), 'WISaB3dE');
  for (const faux of ['', 'WIS', 'WISaB3d', 'WISaB3dEf', 'WISaB-dE', 'GK1.abcd']) assert.equal(codeCourt(faux), null, faux);
});

test('un code abîmé ou incomplet est refusé', async () => {
  const code = await ecrireCode({ likes: [], themes: null, style: 'auto', langue: 'fr', graine: 'abc' });
  for (const faux of ['', 'bonjour', 'GK1.', 'GK1.abc', code.slice(0, -8), `${code} merci`]) assert.equal(await lireCode(faux), null, faux);
});

test('l’import remplace les réglages sans perdre de favori ni en doubler', () => {
  const like = (titre, ajoute) => basculerLike([], '2026-12-30', section('tech', titre), ajoute)[0];
  const [a, b, c] = [like('A', '2026-12-28'), like('B', '2026-12-29'), like('C', '2026-12-30')];
  const ici = { likes: [a, c], themes: null, style: 'auto', langue: 'fr', graine: 'ici' };
  const recu = { likes: [a, b], themes: ['tech'], style: 'ciel', langue: 'en', graine: 'ailleurs' };
  assert.deepEqual(fusionner(ici, recu), { ...recu, likes: [a, b, c] });
});

test('un favori garde « en savoir plus »', () => {
  const [like] = basculerLike([], '2026-12-30', { ...section('tech'), plus: 'La suite' }, '2026-12-30');
  assert.equal(like.plus, 'La suite');
});

test('par défaut, tout est coché', () => {
  assert.equal(themesParDefaut().length, RUBRIQUES.length);
});

test('les thèmes sont proposés par ordre alphabétique, accents compris', () => {
  const noms = parOrdreAlphabetique().map((r) => r.nom);
  assert.ok(noms.indexOf('Économie') < noms.indexOf('Histoire'));
  assert.ok(noms.indexOf('Crypto') < noms.indexOf('Économie'));
  assert.equal(noms.at(-1), 'Voyage');
});

test('chaque thème est dans une seule famille', () => {
  const groupes = parGroupes();
  assert.equal(groupes.flatMap((g) => g.rubriques).length, RUBRIQUES.length);
  assert.ok(groupes.every((g) => g.nom && g.rubriques.length > 1));
});

test('chaque rubrique a un identifiant unique, et les rubriques suivies existent', () => {
  const ids = RUBRIQUES.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  const suivies = readFileSync(new URL('../themes-suivis.md', import.meta.url), 'utf8').match(/^- .+$/gm);
  for (const ligne of suivies) assert.ok(ids.includes(ligne.slice(2).trim()), ligne);
});

test('le résumé des goûts est vide sans like', () => {
  assert.equal(resumeGouts([]), '');
  assert.match(resumeGouts(basculerLike([], '2026-12-30', section('tech', 'Nvidia'), '2026-12-30')), /IT & IA : Nvidia/);
});

test('la langue de départ suit celle de l’appareil', () => {
  for (const code of ['fr', 'fr-FR', 'fr-CA', 'FR']) assert.equal(langueAppareil(code), 'fr', code);
  for (const code of ['en-US', 'es', 'de-DE', 'fro', '', undefined]) assert.equal(langueAppareil(code), 'en', code);
});
