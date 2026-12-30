// Textes de l'interface et noms des thèmes en français et en anglais.
export const LANGUES = [
  { id: 'fr', nom: 'Français' },
  { id: 'en', nom: 'English' },
];

export const TEXTES = {
  fr: {
    locale: 'fr-FR',
    jour: "Aujourd'hui", favoris: 'Favoris', reglages: 'Réglages',
    fin: "C'est tout pour aujourd'hui. Laquelle vas-tu raconter ?",
    erreur: "L'édition du jour n'a pas pu être chargée. Réessaie plus tard.",
    stockage: 'Ce navigateur ne permet pas d’enregistrer tes choix.',
    source: 'Source :', garder: 'Garder', retirer: 'Retirer des favoris',
    question: '🤔 Question', bonus: '🎁 Bonus',
    rien: 'Rien aujourd’hui pour tes thèmes. Ajoutes-en dans Réglages.',
    souviens: 'Tu t’en souviens ?', aimeLe: 'Aimé le',
    aucunFavori: 'Rien ici pour l’instant. Touche ♡ sous une info que tu veux raconter.',
    choisis: 'Choisis tes thèmes', mesThemes: 'Mes thèmes', plusTard: 'Tu pourras les changer dans les réglages.',
    partir: 'C’est parti', aide: 'Coche une famille, ou ouvre-la (▸). Chaque matin : un sujet par famille, tiré au sort dans tes thèmes, et trois bonus.',
    unTheme: 'Garde au moins un thème.', enregistre: 'Enregistré ✓', nonEnregistre: 'Non enregistré.', enregistrer: 'Enregistrer',
    detail: 'Détail', couleur: 'Couleur', langue: 'Langue',
    gouts: 'Mes goûts', goutsAide: 'Copie ce résumé et donne-le à Claude. Il sera public, comme le site.',
    copier: 'Copier', copie: 'Copié.', selectionne: 'Sélectionne le texte et copie-le.',
    aimeQuelques: 'Aime quelques infos pour obtenir un résumé.',
    horsLigne: 'Hors ligne : voici la dernière édition enregistrée.',
    installer: 'Installer l’appli', installerAide: 'G-Know s’ouvre depuis ton écran d’accueil et se lit sans réseau.',
    installerBouton: 'Installer', installerMenu: 'Dans le menu du navigateur, choisis « Installer » ou « Ajouter à l’écran d’accueil ».',
    installerIphone: 'Dans Safari, touche Partager (parfois rangé dans le menu ···), puis « Sur l’écran d’accueil ».',
    installerIphoneNote: 'Sur iPhone, l’appli installée ne reprend pas tes thèmes ni tes favoris de Safari : copie ton code ci-dessous, puis colle-le dans l’appli.',
    transfert: 'Transférer mes réglages', transfertAide: 'Copie ton code et colle-le dans l’appli installée ou sur un autre téléphone. Il contient tes thèmes et tes favoris.',
    codeCopier: 'Copier mon code', codeColler: 'Colle ici le code de l’autre appareil :', codeImporter: 'Importer',
    codeInvalide: 'Ce code n’est pas valide ou il est incomplet.', codeImporte: 'Transfert réussi ✓', codeImpossible: 'Ce navigateur ne peut pas créer de code.',
    codeDeja: 'J’ai déjà un code de transfert',
    savoirPlus: 'En savoir plus',
    partager: 'Partager', partageImpossible: 'Partage impossible', partageeAvecToi: 'Partagé avec toi',
    partagePerime: 'L’info qu’on t’a envoyée n’est plus en ligne. Voici celles du jour.',
    quiz: 'Quiz', pasDeQuiz: 'Pas encore de quiz pour cette édition. Reviens demain matin.',
    bonneReponse: 'Bonne réponse ✓', rate: 'Raté.', suivante: 'Question suivante', voirScore: 'Voir mon score',
    tonScore: 'Ton score du jour', total: 'Total de points', joursJoues: 'jours joués',
    reviens: 'Cinq nouvelles questions demain.', quizSouvenir: '♥ Tu avais gardé cette info.',
  },
  en: {
    locale: 'en-GB',
    jour: 'Today', favoris: 'Favourites', reglages: 'Settings',
    fin: "That's all for today. Which one will you tell someone?",
    erreur: "Today's edition could not be loaded. Please try again later.",
    stockage: 'This browser cannot save your choices.',
    source: 'Source:', garder: 'Save', retirer: 'Remove from favourites',
    question: '🤔 Question', bonus: '🎁 Bonus',
    rien: 'Nothing for your topics today. Add some in Settings.',
    souviens: 'Do you remember?', aimeLe: 'Liked on',
    aucunFavori: 'Nothing here yet. Tap ♡ on a story you want to tell.',
    choisis: 'Choose your topics', mesThemes: 'My topics', plusTard: 'You can change them in Settings.',
    partir: "Let's go", aide: 'Tick a family, or open it (▸). Every morning: one story per family, drawn from your topics, plus three bonuses.',
    unTheme: 'Keep at least one topic.', enregistre: 'Saved ✓', nonEnregistre: 'Not saved.', enregistrer: 'Save',
    detail: 'Details', couleur: 'Colour', langue: 'Language',
    gouts: 'My tastes', goutsAide: 'Copy this summary and give it to Claude. It will be public, like the site.',
    copier: 'Copy', copie: 'Copied.', selectionne: 'Select the text and copy it.',
    aimeQuelques: 'Like a few stories to get a summary.',
    horsLigne: 'Offline: here is the last saved edition.',
    installer: 'Install the app', installerAide: 'G-Know opens from your home screen and works without a connection.',
    installerBouton: 'Install', installerMenu: 'In the browser menu, choose “Install” or “Add to Home screen”.',
    installerIphone: 'In Safari, tap Share (sometimes inside the ··· menu), then “Add to Home Screen”.',
    installerIphoneNote: 'On iPhone, the installed app does not carry over your topics or favourites from Safari: copy your code below, then paste it into the app.',
    transfert: 'Transfer my settings', transfertAide: 'Copy your code and paste it into the installed app or on another phone. It holds your topics and favourites.',
    codeCopier: 'Copy my code', codeColler: 'Paste the code from the other device here:', codeImporter: 'Import',
    codeInvalide: 'This code is not valid or is incomplete.', codeImporte: 'Transfer done ✓', codeImpossible: 'This browser cannot create a code.',
    codeDeja: 'I already have a transfer code',
    savoirPlus: 'Read more',
    partager: 'Share', partageImpossible: 'Could not share', partageeAvecToi: 'Shared with you',
    partagePerime: 'The story you were sent is no longer online. Here are today’s.',
    quiz: 'Quiz', pasDeQuiz: 'No quiz for this edition yet. Come back tomorrow morning.',
    bonneReponse: 'Correct ✓', rate: 'Missed.', suivante: 'Next question', voirScore: 'See my score',
    tonScore: 'Your score today', total: 'Total points', joursJoues: 'days played',
    reviens: 'Five new questions tomorrow.', quizSouvenir: '♥ You saved this story.',
  },
};

export const THEMES_EN = {
  monde: 'World', politique: 'Politics', tech: 'IT & AI', crypto: 'Crypto', histoire: 'History', citation: 'Quote',
  livre: 'Books', sport: 'Sport', 'faits-divers': 'Odd news', societe: 'Society', economie: 'Economy',
  entreprises: 'Business', bourse: 'Markets', immobilier: 'Property', sciences: 'Science', astronomie: 'Space',
  sante: 'Health', inventions: 'Inventions', climat: 'Climate', nature: 'Nature & animals', geographie: 'Geography',
  archeologie: 'Archaeology', mythologie: 'Myths & religions', art: 'Art & heritage', cinema: 'Cinema',
  series: 'TV series', musique: 'Music', 'jeux-video': 'Video games', mot: 'French words', philosophie: 'Philosophy',
  psychologie: 'Psychology', nourriture: 'Food', mode: 'Fashion', voyage: 'Travel', automobile: 'Cars',
  'bien-etre': 'Wellbeing', question: 'A question for you',
};

export const FAMILLES_EN = {
  Actualité: 'News', 'Art de vivre': 'Lifestyle', 'Culture & arts': 'Culture & arts', 'Économie & argent': 'Economy & money',
  'Histoire & géographie': 'History & geography', Réflexion: 'Reflection', 'Sciences & tech': 'Science & tech',
};

export const STYLES_EN = { auto: 'Auto', creme: 'Cream', rose: 'Pink', menthe: 'Mint', ciel: 'Sky', sombre: 'Dark' };

export const nomTheme = (rubrique, langue) => (langue === 'en' ? THEMES_EN[rubrique.id] : rubrique.nom);
export const nomFamille = (groupe, langue) => (langue === 'en' ? FAMILLES_EN[groupe] : groupe);

// La version anglaise d'une info quand elle existe, sinon le français.
export const traduire = (section, langue) =>
  langue === 'en' && section.en ? { ...section, titre: section.en.titre, texte: section.en.texte, plus: section.en.plus } : section;
