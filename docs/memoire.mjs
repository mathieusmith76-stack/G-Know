// Likes, rappels et thèmes suivis. Tout reste sur l'appareil ; ces fonctions ne touchent pas à la page.
import { RUBRIQUES } from './edition.mjs';

export const DELAI_RAPPEL = 2; // jours avant qu'un like revienne
export const RAPPELS_MAX = 2;

const connus = new Set(RUBRIQUES.map((r) => r.id));

// Tout est coché au départ : avec deux thèmes par famille et par jour, en cacher viderait des familles.
export const themesParDefaut = () => RUBRIQUES.map((r) => r.id);

// Pour les listes à cocher : « Économie » se range à E, pas après Z.
export const parOrdreAlphabetique = () => [...RUBRIQUES].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

// Familles de thèmes, elles aussi par ordre alphabétique.
export function parGroupes() {
  const groupes = new Map();
  for (const rubrique of parOrdreAlphabetique()) {
    if (!groupes.has(rubrique.groupe)) groupes.set(rubrique.groupe, []);
    groupes.get(rubrique.groupe).push(rubrique);
  }
  return [...groupes]
    .map(([nom, rubriques]) => ({ nom, rubriques }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

// Couleurs de page proposées ; « auto » suit le mode clair ou sombre du téléphone.
export const STYLES = [
  { id: 'auto', nom: 'Auto' },
  { id: 'creme', nom: 'Crème' },
  { id: 'rose', nom: 'Rose' },
  { id: 'menthe', nom: 'Menthe' },
  { id: 'ciel', nom: 'Ciel' },
  { id: 'sombre', nom: 'Sombre' },
];

// Lit ce qui est enregistré ; une donnée abîmée donne un état vide plutôt qu'une page cassée.
export function lireEtat(brut) {
  let d = null;
  try {
    d = JSON.parse(brut);
  } catch {
    /* rien d'enregistré ou illisible */
  }
  const likes = Array.isArray(d?.likes)
    ? d.likes.filter((l) => typeof l?.cle === 'string' && connus.has(l.rubrique) && typeof l.titre === 'string')
    : [];
  const themes = Array.isArray(d?.themes) ? d.themes.filter((t) => connus.has(t)) : [];
  const style = STYLES.some((s) => s.id === d?.style) ? d.style : 'auto';
  const langue = d?.langue === 'en' ? 'en' : 'fr';
  const graine = typeof d?.graine === 'string' ? d.graine : '';
  return { likes, themes: themes.length ? themes : null, style, langue, graine };
}

// La date ne suffit pas : une édition relancée le même jour peut changer de sujet.
export const cle = (date, section) => `${date}|${section.id}|${section.titre}`;

export const estAime = (likes, date, section) => likes.some((l) => l.cle === cle(date, section));

export function basculerLike(likes, date, section, aujourdHui) {
  const k = cle(date, section);
  if (likes.some((l) => l.cle === k)) return likes.filter((l) => l.cle !== k);
  const { id, titre, texte, source, en } = section;
  return [...likes, { cle: k, rubrique: id, titre, texte, source, ...(en && { en }), date, ajoute: aujourdHui }];
}

// Favoris regroupés dans l'ordre des rubriques, les plus récents d'abord.
export function parTheme(likes) {
  return RUBRIQUES.map((rubrique) => ({
    rubrique,
    likes: likes.filter((l) => l.rubrique === rubrique.id).reverse(),
  })).filter((g) => g.likes.length);
}

// Lien vers une info précise de l'édition du jour. Il ne dit rien de la personne qui partage.
export const lienPartage = (page, date, id) => `${page}?info=${date}.${id}`;

export function lirePartage(recherche) {
  const [, date, id] = /^(\d{4}-\d{2}-\d{2})\.([a-z-]+)$/.exec(new URLSearchParams(recherche).get('info') ?? '') ?? [];
  return connus.has(id) ? { date, id } : null;
}

const numeroDuJour = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);

// Quelques likes assez anciens, qui tournent d'un jour à l'autre.
export function aRevoir(likes, aujourdHui) {
  const jour = numeroDuJour(aujourdHui);
  const mûrs = likes.filter((l) => jour - numeroDuJour(l.ajoute) >= DELAI_RAPPEL);
  const n = Math.min(RAPPELS_MAX, mûrs.length);
  return Array.from({ length: n }, (_, i) => mûrs[(jour * RAPPELS_MAX + i) % mûrs.length]);
}

// Texte à copier dans gouts.md pour orienter les prochaines éditions.
export function resumeGouts(likes) {
  const lignes = parTheme(likes).map(
    ({ rubrique, likes: l }) => `- ${rubrique.nom} : ${l.slice(0, 8).map((x) => x.titre).join(' ; ')}`,
  );
  return lignes.length ? `# Ce que j'ai aimé\n\n${lignes.join('\n')}\n` : '';
}
