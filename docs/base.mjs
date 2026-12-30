// Les échanges avec la base (Supabase). La clé est publique par nature : elle permet seulement
// d'appeler les fonctions de supabase/schema.sql, jamais de lire les tables.
import { bonnes } from './quiz.mjs';

export const BASE = 'https://dlunksbozsdfeajxjkjg.supabase.co';
export const CLE_PUBLIQUE = 'sb_publishable_gmeXF6V49yBnO4sC0ShFow_3gRa-in0';
export const NOM_MAX = 40;

const rempli = (v) => typeof v === 'string' && v.trim() !== '' && v.length <= NOM_MAX;

export const profilValide = (p) =>
  typeof p?.jeton === 'string' && p.jeton.length >= 30 && p.jeton.length <= 100 && rempli(p.prenom) && rempli(p.nom);

// Le jeton est le secret de l'appareil : il prouve qu'on agit bien pour soi.
export const nouveauProfil = (prenom, nom) => ({
  jeton: crypto.randomUUID(),
  prenom: prenom.trim().slice(0, NOM_MAX),
  nom: nom.trim().slice(0, NOM_MAX),
  inscrit: false,
});

export async function appeler(fonction, parametres, envoyer = fetch) {
  const reponse = await envoyer(`${BASE}/rest/v1/rpc/${fonction}`, {
    method: 'POST',
    headers: { apikey: CLE_PUBLIQUE, 'Content-Type': 'application/json' },
    body: JSON.stringify(parametres),
    signal: AbortSignal.timeout(8000),
  });
  if (!reponse.ok) throw new Error(`${fonction} : HTTP ${reponse.status}`);
  const texte = await reponse.text();
  return texte ? JSON.parse(texte) : null;
}

// Corrige le prénom et le nom : pour un appareil déjà inscrit, « inscrire » les remplace, sans toucher aux scores.
export async function renommer(profil, prenom, nom, envoyer) {
  const { prenom: p_prenom, nom: p_nom } = nouveauProfil(prenom, nom);
  await appeler('inscrire', { p_jeton: profil.jeton, p_prenom, p_nom }, envoyer);
  return { prenom: p_prenom, nom: p_nom };
}

// Met la base à jour : inscription ou visite, puis le score d'une partie terminée pas encore envoyé.
// Rend le profil à jour, ou null si ses données ont été supprimées : on ne le recrée pas en douce.
export async function synchroniser(profil, partie, envoyer) {
  const p_jeton = profil.jeton;
  let suite = profil;
  if (!profil.inscrit) {
    await appeler('inscrire', { p_jeton, p_prenom: profil.prenom, p_nom: profil.nom }, envoyer);
    suite = { ...profil, inscrit: true };
  } else if (!(await appeler('visite', { p_jeton }, envoyer))) {
    return null;
  }
  if (partie && partie.reponses.length === partie.questions.length && suite.envoye !== partie.date) {
    await appeler('noter_score', { p_jeton, p_jour: partie.date, p_points: bonnes(partie), p_sur: partie.questions.length }, envoyer);
    suite = { ...suite, envoye: partie.date };
  }
  return suite;
}
