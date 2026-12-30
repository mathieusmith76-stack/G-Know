// Règles d'une édition, partagées par la page et par la vérification en ligne de commande.

// L'ordre ici est celui de la page du jour ; « groupe » sert à les cocher par famille.
export const RUBRIQUES = [
  ...[
    ['monde', 'Monde', '🌍', 'Actualité'],
    ['politique', 'Politique', '🏛️', 'Actualité'],
    ['tech', 'IT & IA', '🤖', 'Sciences & tech'],
    ['crypto', 'Crypto', '🪙', 'Économie & argent'],
    ['histoire', 'Histoire', '📜', 'Histoire & géographie'],
    ['citation', 'Citation', '💬', 'Réflexion'],
    ['livre', 'Livres', '📖', 'Culture & arts'],
    ['sport', 'Sport', '🏅', 'Actualité'],
    ['faits-divers', 'Fait divers', '🔎', 'Actualité'],
  ].map(([id, nom, emoji, groupe]) => ({ id, nom, emoji, groupe })),
  ...[
    ['societe', 'Société', '👥', 'Actualité'],
    ['economie', 'Économie', '💶', 'Économie & argent'],
    ['entreprises', 'Entreprises', '🏢', 'Économie & argent'],
    ['bourse', 'Bourse', '📈', 'Économie & argent'],
    ['immobilier', 'Immobilier', '🏠', 'Économie & argent'],
    ['sciences', 'Sciences', '🔬', 'Sciences & tech'],
    ['astronomie', 'Espace', '🔭', 'Sciences & tech'],
    ['sante', 'Santé', '🩺', 'Sciences & tech'],
    ['inventions', 'Inventions', '💡', 'Sciences & tech'],
    ['climat', 'Climat', '🌱', 'Sciences & tech'],
    ['nature', 'Nature & animaux', '🐾', 'Sciences & tech'],
    ['geographie', 'Géographie', '🗺️', 'Histoire & géographie'],
    ['archeologie', 'Archéologie', '🏺', 'Histoire & géographie'],
    ['mythologie', 'Mythes & religions', '🐉', 'Histoire & géographie'],
    ['art', 'Art & patrimoine', '🎨', 'Culture & arts'],
    ['cinema', 'Cinéma', '🎬', 'Culture & arts'],
    ['series', 'Séries & télé', '📺', 'Culture & arts'],
    ['musique', 'Musique', '🎵', 'Culture & arts'],
    ['jeux-video', 'Jeux vidéo', '🎮', 'Culture & arts'],
    ['mot', 'Mots & expressions', '🗣️', 'Culture & arts'],
    ['philosophie', 'Philosophie', '🦉', 'Réflexion'],
    ['psychologie', 'Psychologie', '🧠', 'Réflexion'],
    ['nourriture', 'Gastronomie', '🍽️', 'Art de vivre'],
    ['mode', 'Mode', '👗', 'Art de vivre'],
    ['voyage', 'Voyage', '🏝️', 'Art de vivre'],
    ['automobile', 'Automobile', '🚗', 'Art de vivre'],
    ['bien-etre', 'Bien-être', '🧘', 'Art de vivre'],
  ].map(([id, nom, emoji, groupe]) => ({ id, nom, emoji, groupe })),
  { id: 'question', nom: 'Question à te poser', emoji: '🤔', groupe: 'Réflexion' },
];

export const TEXTE_MAX = 320;
const SANS_SOURCE = new Set(['question']);

const rempli = (v) => typeof v === 'string' && v.trim() !== '';

export function lienSur(url) {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

// Un sujet par famille et par jour, en tournant entre les thèmes suivis ; la question revient chaque jour.
export function themesDuJour(suivis, date) {
  const jour = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  const familles = new Map();
  for (const r of RUBRIQUES) {
    if (r.id === 'question' || !suivis.includes(r.id)) continue;
    if (!familles.has(r.groupe)) familles.set(r.groupe, []);
    familles.get(r.groupe).push(r.id);
  }
  return [...[...familles.values()].map((ids) => ids[jour % ids.length]), 'question'];
}

// Les identifiants listés dans themes-suivis.md, un par ligne commençant par « - ».
export const lireSuivis = (texte) => [...texte.matchAll(/^- (\S+)\s*$/gm)].map((m) => m[1]);

// « attendues » : les rubriques que l'édition doit contenir, ni plus ni moins.
export function verifierEdition(edition, attendues) {
  const erreurs = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(edition?.date ?? '')) erreurs.push('date absente ou mal formée (AAAA-MM-JJ)');
  const sections = Array.isArray(edition?.sections) ? edition.sections : [];
  const vues = new Set();
  for (const s of sections) {
    const id = s?.id;
    if (!RUBRIQUES.some((r) => r.id === id)) erreurs.push(`rubrique inconnue : ${id}`);
    if (vues.has(id)) erreurs.push(`rubrique en double : ${id}`);
    vues.add(id);
    if (!rempli(s?.titre)) erreurs.push(`${id} : titre vide`);
    if (!rempli(s?.texte)) erreurs.push(`${id} : texte vide`);
    else if (s.texte.length > TEXTE_MAX) erreurs.push(`${id} : texte trop long (${s.texte.length}/${TEXTE_MAX})`);
    if (!SANS_SOURCE.has(id) && !(rempli(s?.source?.nom) && lienSur(s?.source?.url))) {
      erreurs.push(`${id} : source https manquante`);
    }
  }
  for (const id of attendues ?? ['question']) if (!vues.has(id)) erreurs.push(`rubrique manquante : ${id}`);
  if (attendues) for (const id of vues) if (!attendues.includes(id)) erreurs.push(`rubrique en trop : ${id}`);
  return erreurs;
}
