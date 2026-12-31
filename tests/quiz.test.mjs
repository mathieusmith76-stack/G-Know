import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RUBRIQUES, themesDuJour, tirageDuJour, verifierEdition } from '../docs/edition.mjs';
import { QUESTIONS_PAR_JOUR, bonnes, preparerQuiz, reponsesCourtes, repondre, totalPoints } from '../docs/quiz.mjs';
import { basculerLike, ecrireCode, fusionner, lireCode, lireEtat } from '../docs/memoire.mjs';

const lire = () => JSON.parse(readFileSync(new URL('../docs/edition.json', import.meta.url), 'utf8'));
const quiz = { question: 'Q ?', choix: ['a', 'b', 'c', 'd'], reponse: 0 };
const edition = (date) => ({ date, sections: ['monde', 'sport', 'art', 'mot', 'mode', 'crypto', 'livre'].map((id) => ({ id, titre: id, texte: 'x', quiz })) });
const aime = basculerLike([], '2027-01-01', { id: 'nature', titre: 'Gardée', texte: 'x', quiz }, '2027-01-01');
const jours = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 1, 1 + i)).toISOString().slice(0, 10));

test('cinq questions, les mêmes pour tout le monde sans favori', () => {
  const a = preparerQuiz(edition('2027-01-04'), [], 'a');
  assert.equal(a.length, QUESTIONS_PAR_JOUR);
  assert.deepEqual(a, preparerQuiz(edition('2027-01-04'), [], 'b'));
  for (const q of a) assert.deepEqual([...q.ordre].sort(), [0, 1, 2, 3]);
  assert.deepEqual(preparerQuiz({ date: '2027-01-04', sections: [{ id: 'monde' }] }, aime, 'a'), []);
});

// Une vraie journée : deux sujets par famille et la question, qui n'a pas de quiz.
const journee = (date) => ({ date, sections: themesDuJour([], date).map((id) => ({ id, titre: id, texte: 'x', ...(id !== 'question' && { quiz }) })) });
const TOUS = RUBRIQUES.map((r) => r.id);
const lus = (e, themes, graine) => { const t = tirageDuJour(e, themes, graine); return [...t.principaux, ...t.bonus].map((s) => s.id); };
const posees = (e, themes, graine) => preparerQuiz(e, [], graine, themes).map((q) => q.id);

test('le quiz porte sur des infos du fil, et reste le même pour tous ceux qui suivent tout', () => {
  for (const date of jours) {
    const e = journee(date);
    const commun = posees(e, TOUS, 'a');
    for (const graine of ['a', 'b', 'c', 'd']) {
      assert.deepEqual(posees(e, TOUS, graine), commun);
      assert.ok(commun.every((id) => lus(e, TOUS, graine).includes(id)), date);
    }
  }
});

test('un thème décoché n’est pas demandé, sauf si le fil est trop court pour cinq questions', () => {
  const themes = TOUS.filter((id) => !['monde', 'politique', 'sport', 'faits-divers', 'societe', 'crypto', 'mode'].includes(id));
  for (const date of jours) {
    const e = journee(date);
    const ids = posees(e, themes, 'a');
    assert.equal(ids.length, QUESTIONS_PAR_JOUR);
    assert.ok(ids.every((id) => lus(e, themes, 'a').includes(id)), date);
    const court = posees(e, ['cinema', 'histoire'], 'a');
    assert.equal(new Set(court).size, QUESTIONS_PAR_JOUR);
    assert.deepEqual(court.slice(0, lus(e, ['cinema', 'histoire'], 'a').length).sort(), lus(e, ['cinema', 'histoire'], 'a').sort());
  }
});

test('de temps en temps, une info gardée revient à la dernière place', () => {
  const avec = jours.filter((date) => preparerQuiz(edition(date), aime, 'a').some((q) => q.souvenir));
  assert.ok(avec.length > 8 && avec.length < 35, `${avec.length} jours sur 60`);
  const partie = preparerQuiz(edition(avec[0]), aime, 'a');
  assert.equal(partie.length, QUESTIONS_PAR_JOUR);
  assert.equal(partie.at(-1).titre, 'Gardée');
});

test('les points se comptent, se gardent et ne se rejouent pas', () => {
  const partie = { date: '2027-01-04', questions: preparerQuiz(edition('2027-01-04'), [], 'a'), reponses: [] };
  let etat = lireEtat(null);
  for (const choix of [0, 0, 1, 0, 2]) etat = repondre(etat, etat.quiz ?? partie, choix);
  assert.equal(bonnes(etat.quiz), 3);
  assert.equal(repondre(etat, etat.quiz, 0), etat);
  assert.equal(totalPoints({ ...etat.scores, '2027-01-03': 4 }), 7);
  assert.deepEqual(lireEtat(JSON.stringify(etat)).quiz, etat.quiz);
  assert.equal(lireEtat('{"quiz":{"date":"x"},"scores":{"2027-01-04":99}}').scores, undefined);
});

test('le code de transfert emporte les points, pas la partie', async () => {
  const etat = { ...lireEtat(null), scores: { '2027-01-04': 4 } };
  const recu = await lireCode(await ecrireCode(etat));
  assert.deepEqual(recu.scores, etat.scores);
  assert.deepEqual(fusionner({ ...lireEtat(null), scores: { '2027-01-04': 1 } }, recu).scores, { '2027-01-04': 1 });
});

test('un quiz mal formé est refusé à la vérification', () => {
  const e = lire();
  const s = e.sections.find((x) => x.id !== 'question');
  s.quiz = { ...quiz, choix: ['a', 'a', 'b', 'c'] };
  s.en.quiz = { question: 'Q?', choix: ['a', 'b', 'c', 'd'] };
  assert.deepEqual(verifierEdition(e), [`${s.id} : quiz manquant ou mal formé`]);
});

test('les dates et les mots courts vont deux par ligne, pas les phrases', () => {
  assert.ok(reponsesCourtes(['1999', '1914', '1956', '1977']));
  assert.ok(reponsesCourtes(['21 septembre 1792', '14 juillet 1789', '4 août 1789', '18 mars 1871']));
  assert.ok(!reponsesCourtes(['Fumer', 'Chasser', 'Danser', 'Douze grains de raisin']));
});
