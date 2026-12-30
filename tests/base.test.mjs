import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nouveauProfil, profilValide, renommer, synchroniser } from '../docs/base.mjs';
import { ecrireCode, fusionner, lireCode, lireEtat } from '../docs/memoire.mjs';

// Une fausse base qui note les appels reçus.
const fausse = (reponses = {}) => {
  const appels = [];
  const envoyer = async (url, { body }) => {
    const fonction = url.split('/').at(-1);
    appels.push([fonction, JSON.parse(body)]);
    return new Response(JSON.stringify(reponses[fonction] ?? true));
  };
  return { appels, envoyer };
};
const partie = { date: '2027-01-04', questions: [{ reponse: 1 }, { reponse: 2 }], reponses: [1, 0] };

test('une première fois inscrit, puis envoie le score d’une partie terminée, une seule fois', async () => {
  const base = fausse();
  const profil = nouveauProfil(' Ada ', 'Lovelace');
  assert.ok(profilValide(profil));
  const apres = await synchroniser(profil, partie, base.envoyer);
  assert.deepEqual(base.appels.map(([f]) => f), ['inscrire', 'noter_score']);
  assert.equal(base.appels[0][1].p_prenom, 'Ada');
  assert.equal(base.appels[1][1].p_points, 1);
  await synchroniser(apres, partie, base.envoyer);
  assert.deepEqual(base.appels.slice(2).map(([f]) => f), ['visite']);
});

test('une partie en cours n’est pas envoyée, et des données supprimées ne sont pas recréées', async () => {
  const base = fausse({ visite: false });
  const inscrit = { ...nouveauProfil('Ada', 'Lovelace'), inscrit: true };
  assert.equal(await synchroniser(inscrit, partie, base.envoyer), null);
  assert.deepEqual(base.appels.map(([f]) => f), ['visite']);
  const neuf = fausse();
  await synchroniser(nouveauProfil('Ada', 'Lovelace'), { ...partie, reponses: [1] }, neuf.envoyer);
  assert.deepEqual(neuf.appels.map(([f]) => f), ['inscrire']);
});

test('le nom se corrige sans changer de joueur', async () => {
  const base = fausse();
  const profil = { ...nouveauProfil('Adda', 'Lovelace'), inscrit: true };
  assert.deepEqual(await renommer(profil, ' Ada ', 'Byron', base.envoyer), { prenom: 'Ada', nom: 'Byron' });
  assert.deepEqual(base.appels, [['inscrire', { p_jeton: profil.jeton, p_prenom: 'Ada', p_nom: 'Byron' }]]);
});

test('une base en panne remonte une erreur, sans marquer l’inscription comme faite', async () => {
  await assert.rejects(synchroniser(nouveauProfil('Ada', 'L'), null, async () => new Response('', { status: 503 })), /503/);
});

test('l’inscription se garde et suit dans le code de transfert', async () => {
  const etat = { ...lireEtat(null), profil: { ...nouveauProfil('Ada', 'Lovelace'), inscrit: true } };
  assert.deepEqual(lireEtat(JSON.stringify(etat)).profil, etat.profil);
  assert.deepEqual((await lireCode(await ecrireCode(etat))).profil, etat.profil);
  assert.deepEqual(fusionner(etat, lireEtat(null)).profil, etat.profil);
  assert.equal(lireEtat('{"profil":{"jeton":"court","prenom":"A","nom":"B"}}').profil, undefined);
});
