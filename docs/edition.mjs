// Règles d'une édition, partagées par la page et par la vérification en ligne de commande.

export const RUBRIQUES = [
  { id: 'monde', nom: 'Monde', emoji: '🌍' },
  { id: 'politique', nom: 'Politique', emoji: '🏛️' },
  { id: 'tech', nom: 'IT & IA', emoji: '🤖' },
  { id: 'crypto', nom: 'Crypto', emoji: '🪙' },
  { id: 'histoire', nom: 'Histoire', emoji: '📜' },
  { id: 'citation', nom: 'Citation', emoji: '💬' },
  { id: 'livre', nom: 'Passage de livre', emoji: '📖' },
  { id: 'sport', nom: 'Sport', emoji: '🏅' },
  { id: 'faits-divers', nom: 'Fait divers', emoji: '🔎' },
  ...[
    ['agriculture', 'Agriculture', '🌾'],
    ['animaux', 'Animaux', '🐾'],
    ['archeologie', 'Archéologie', '🏺'],
    ['architecture', 'Architecture', '🏗️'],
    ['art', 'Art', '🎨'],
    ['astronomie', 'Astronomie & espace', '🔭'],
    ['automobile', 'Automobile', '🚗'],
    ['aviation', 'Aviation', '✈️'],
    ['bande-dessinee', 'Bande dessinée & manga', '💥'],
    ['bien-etre', 'Bien-être', '🧘'],
    ['biographie', 'Portrait du jour', '👤'],
    ['bourse', 'Bourse', '📈'],
    ['chiffre', 'Chiffre du jour', '🔢'],
    ['cinema', 'Cinéma', '🎬'],
    ['climat', 'Climat & environnement', '🌱'],
    ['danse', 'Danse', '💃'],
    ['defense', 'Défense', '🛡️'],
    ['design', 'Design', '✏️'],
    ['economie', 'Économie', '💶'],
    ['education', 'Éducation', '🎓'],
    ['energie', 'Énergie', '⚡'],
    ['entreprises', 'Entreprises', '🏢'],
    ['expression', 'Expression française', '🗣️'],
    ['finances-perso', 'Finances personnelles', '👛'],
    ['geographie', 'Géographie', '🗺️'],
    ['geopolitique', 'Géopolitique', '🧭'],
    ['horlogerie', 'Horlogerie', '⌚'],
    ['idee-recue', 'Idée reçue', '🙅'],
    ['immobilier', 'Immobilier', '🏠'],
    ['inventions', 'Inventions & innovation', '💡'],
    ['jardinage', 'Jardinage', '🪴'],
    ['jeux-video', 'Jeux vidéo', '🎮'],
    ['justice', 'Justice & droit', '⚖️'],
    ['langues', 'Langues du monde', '🌐'],
    ['litterature', 'Littérature', '📚'],
    ['luxe', 'Luxe', '💎'],
    ['mathematiques', 'Mathématiques', '➗'],
    ['medias', 'Médias', '📰'],
    ['mode', 'Mode', '👗'],
    ['monument', 'Monuments & patrimoine', '🏰'],
    ['mot', 'Mot du jour', '🔤'],
    ['musique', 'Musique', '🎵'],
    ['mythologie', 'Mythologie', '🐉'],
    ['nature', 'Nature', '🌳'],
    ['nourriture', 'Nourriture & gastronomie', '🍽️'],
    ['oceans', 'Océans', '🌊'],
    ['pays', 'Pays du jour', '🧳'],
    ['people', 'People', '🌟'],
    ['philosophie', 'Philosophie', '🦉'],
    ['photographie', 'Photographie', '📷'],
    ['psychologie', 'Psychologie', '🧠'],
    ['religions', 'Religions', '🕊️'],
    ['sante', 'Santé & médecine', '🩺'],
    ['sciences', 'Sciences', '🔬'],
    ['series', 'Séries & télé', '📺'],
    ['societe', 'Société', '👥'],
    ['spectacle', 'Théâtre & spectacle', '🎭'],
    ['transports', 'Transports', '🚆'],
    ['travail', 'Travail & emploi', '💼'],
    ['vin', 'Vin & boissons', '🍷'],
    ['voyage', 'Voyage', '🏝️'],
  ].map(([id, nom, emoji]) => ({ id, nom, emoji, facultative: true })),
  { id: 'question', nom: 'Question ouverte', emoji: '🤔' },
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

export function verifierEdition(edition) {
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
  for (const r of RUBRIQUES) if (!r.facultative && !vues.has(r.id)) erreurs.push(`rubrique manquante : ${r.id}`);
  return erreurs;
}
