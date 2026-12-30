import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ecrireCode, fusionner, lireCode, lireEtat } from '../docs/memoire.mjs';
import { lireNotifs } from '../docs/notifs.mjs';
import { alerte, composer } from '../supabase/functions/notifications/message.mjs';

const membre = (id, hier, total, moi = false) => ({ id, nom: `${id} X.`, moi, hier, sur: 5, total });
const tout = { types: ['infos', 'classement', 'recap'], langue: 'fr', prete: true };

test('des choix de notifications abîmés sont coupés', () => {
  assert.deepEqual(lireNotifs({ heure: '08:00', types: ['recap', 'infos', 'autre'] }), { heure: '08:00', types: ['infos', 'recap'] });
  for (const faux of [null, {}, { heure: '03:00', types: ['infos'] }, { heure: '08:00', types: [] }]) assert.equal(lireNotifs(faux), null);
});

test('les notifications restent sur leur appareil lors d’un transfert', async () => {
  const notifs = { heure: '09:00', types: ['infos'] };
  const etat = lireEtat(JSON.stringify({ likes: [], notifs }));
  assert.deepEqual(etat.notifs, notifs);
  const recu = await lireCode(await ecrireCode(etat));
  assert.equal(recu.notifs, undefined);
  assert.deepEqual(fusionner(etat, recu).notifs, notifs);
});

test('la proposition de notifications ne revient pas sur un appareil, mais se fait sur le suivant', async () => {
  const etat = lireEtat(JSON.stringify({ likes: [], notifsProposees: true }));
  assert.equal(etat.notifsProposees, true);
  assert.equal(lireEtat(JSON.stringify({ likes: [], notifsProposees: 'x' })).notifsProposees, undefined);
  const recu = await lireCode(await ecrireCode(etat));
  assert.equal(recu.notifsProposees, undefined);
  assert.equal(fusionner(etat, recu).notifsProposees, true);
});

test('la notification réunit infos, classement et récap, sans citer deux fois un pote', () => {
  const groupes = [
    { code: 'AAAAAA', membres: [membre('Ada', 4, 12, true), membre('Léa', 5, 20), membre('Tom', null, 3)] },
    { code: 'BBBBBB', membres: [membre('Ada', 4, 12, true), membre('Léa', 5, 12)] },
  ];
  assert.equal(composer({ ...tout, groupes }).corps, [
    '📰 Ton édition du jour est prête.', '🏆 Groupe AAAAAA : n° 2 sur 3 (12 pts)', '🏆 Groupe BBBBBB : n° 1 sur 2 (12 pts)', '👥 Hier : Léa X. 5/5, toi 4/5',
  ].join('\n'));
});

test('l’alerte du créateur existe dans les deux langues et ne se confond pas avec celle du matin', () => {
  for (const langue of ['fr', 'en']) assert.match(alerte(langue).corps, /⚠️/);
  assert.equal(alerte('fr').tag, 'alerte');
});

test('rien à dire, pas de notification', () => {
  const seul = [{ code: 'AAAAAA', membres: [membre('Ada', 4, 12, true)] }];
  assert.equal(composer({ ...tout, types: ['classement', 'recap'], groupes: seul }), null);
  assert.equal(composer({ ...tout, types: ['infos'], prete: false, groupes: [] }), null);
  assert.equal(composer({ ...tout, groupes: [] }).corps, '📰 Ton édition du jour est prête.');
});
