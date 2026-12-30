import { RUBRIQUES, lienSur } from './edition.mjs';
import { STYLES, aRevoir, basculerLike, cle, estAime, lireEtat, parGroupes, parTheme, resumeGouts, themesParDefaut } from './memoire.mjs';

const CLE = 'g-know';
const $ = (s) => document.querySelector(s);

const el = (balise, classe, texte) => {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte) n.textContent = texte;
  return n;
};

const bouton = (classe, texte, action) => {
  const b = el('button', classe, texte);
  b.type = 'button';
  b.addEventListener('click', action);
  return b;
};

const lireStockage = () => {
  try {
    return localStorage.getItem(CLE);
  } catch {
    return null;
  }
};

let etat = lireEtat(lireStockage());
let edition = null;
let vue = 'jour';

function enregistrer() {
  try {
    localStorage.setItem(CLE, JSON.stringify(etat));
    return true;
  } catch (erreur) {
    console.warn('Impossible d’enregistrer', erreur);
    $('#avis').textContent = 'Ce navigateur ne permet pas d’enregistrer tes choix.';
    return false;
  }
}

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const aujourdHui = () => iso(new Date());
const jour = (date, options) => new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', options);

const rubriqueDe = (id) => RUBRIQUES.find((r) => r.id === id);
const themes = () => etat.themes ?? themesParDefaut();

function carte(section, date, etiquette) {
  const rubrique = rubriqueDe(section.id);
  const article = el('article', `carte ${rubrique.id}`);
  const coeur = bouton('coeur', '', () => {
    etat = { ...etat, likes: basculerLike(etat.likes, date, section, aujourdHui()) };
    enregistrer();
    // Dans le fil du jour, on ne redessine pas tout pour garder la position de lecture.
    if (vue === 'favoris') afficherFavoris();
    else majCoeur();
  });
  const majCoeur = () => {
    const aime = estAime(etat.likes, date, section);
    coeur.textContent = aime ? '♥' : '♡';
    coeur.setAttribute('aria-pressed', String(aime));
    coeur.setAttribute('aria-label', aime ? `Retirer « ${section.titre} » des favoris` : `Garder « ${section.titre} »`);
  };
  majCoeur();
  // Le cœur partage la première ligne avec la rubrique ; la source ferme la carte.
  const tete = el('div', 'entete');
  tete.append(el('p', 'rubrique', etiquette ?? `${rubrique.emoji} ${rubrique.nom}`), coeur);
  article.append(tete, el('h2', '', section.titre), el('p', '', section.texte));
  if (section.source && lienSur(section.source.url)) {
    const source = el('a', 'source', `Source : ${section.source.nom}`);
    source.href = section.source.url;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    article.append(source);
  }
  return article;
}

const commeSection = (like) => ({ id: like.rubrique, titre: like.titre, texte: like.texte, source: like.source });

function afficherJour() {
  const page = $('#page');
  const sommaire = $('#sommaire');
  page.replaceChildren();
  sommaire.replaceChildren();
  if (!edition) return;

  if (!etat.themes) page.append(choixThemes(true));

  // Rangé par famille, puis les bonus ; la question ferme la page.
  const rang = ({ rubrique, s }) => (rubrique.id === 'question' ? 2 : s.bonus ? 1 : 0);
  const visibles = parGroupes()
    .flatMap((g) => g.rubriques)
    .filter((rubrique) => themes().includes(rubrique.id))
    .map((rubrique) => ({ rubrique, s: edition.sections.find((x) => x.id === rubrique.id) }))
    .filter(({ s }) => s)
    .sort((a, b) => rang(a) - rang(b));
  for (const { rubrique, s } of visibles) {
    // Un seul raccourci par famille, même si une édition en contient plusieurs sujets.
    const raccourci = rubrique.id === 'question' ? '🤔 Question' : s.bonus ? '🎁 Bonus' : rubrique.groupe;
    if (![...sommaire.children].some((a) => a.textContent === raccourci)) {
      const lien = el('a', '', raccourci);
      lien.href = `#${rubrique.id}`;
      sommaire.append(lien);
    }
    const famille = s.bonus ? '🎁 Bonus' : rubrique.groupe;
    const article = carte(s, edition.date, `${famille} · ${rubrique.emoji} ${rubrique.nom}`);
    article.id = rubrique.id;
    page.append(article);
  }
  if (!visibles.length) page.append(el('p', 'vide', 'Rien aujourd’hui pour tes thèmes. Ajoutes-en dans Réglages.'));

  // Ce qui est déjà dans l'édition affichée n'a pas besoin d'être rappelé.
  const duJour = new Set(edition.sections.map((s) => cle(edition.date, s)));
  const rappels = aRevoir(etat.likes.filter((l) => !duJour.has(l.cle)), aujourdHui());
  if (rappels.length) {
    page.append(el('h3', 'intertitre', 'Tu t’en souviens ?'));
    for (const like of rappels) {
      const rubrique = rubriqueDe(like.rubrique);
      page.append(carte(commeSection(like), like.date, `${rubrique.emoji} Aimé le ${jour(like.ajoute, { day: 'numeric', month: 'long' })}`));
    }
  }
}

function afficherFavoris() {
  const page = $('#favoris');
  page.replaceChildren();
  const groupes = parTheme(etat.likes);
  if (!groupes.length) {
    page.append(el('p', 'vide', 'Rien ici pour l’instant. Touche ♡ sous une info que tu veux raconter.'));
    return;
  }
  for (const { rubrique, likes } of groupes) {
    page.append(el('h3', 'intertitre', `${rubrique.emoji} ${rubrique.nom}`));
    for (const like of likes) {
      page.append(carte(commeSection(like), like.date, jour(like.date, { day: 'numeric', month: 'long', year: 'numeric' })));
    }
  }
}

// Une famille : sa case coche tout, le bouton montre le détail.
function famille({ nom, rubriques }) {
  const bloc = el('div', 'famille');
  const tete = el('div', 'tete');
  const etiquette = el('label');
  const tout = el('input');
  tout.type = 'checkbox';
  etiquette.append(tout, nom);

  const liste = el('div', 'choix');
  liste.hidden = true;
  const cases = rubriques.map((rubrique) => {
    const choix = el('label');
    const caseACocher = el('input');
    caseACocher.type = 'checkbox';
    caseACocher.value = rubrique.id;
    caseACocher.checked = themes().includes(rubrique.id);
    choix.append(caseACocher, `${rubrique.emoji} ${rubrique.nom}`);
    liste.append(choix);
    return caseACocher;
  });

  const deplier = bouton('deplier', '', () => {
    liste.hidden = !liste.hidden;
    maj();
  });
  const maj = () => {
    const n = cases.filter((c) => c.checked).length;
    tout.checked = n === cases.length;
    tout.indeterminate = n > 0 && n < cases.length;
    deplier.textContent = `${n}/${cases.length} ${liste.hidden ? '▸' : '▾'}`;
    deplier.setAttribute('aria-expanded', String(!liste.hidden));
    deplier.setAttribute('aria-label', `Détail de ${nom} : ${n} sur ${cases.length} cochés`);
  };
  tout.addEventListener('change', () => {
    for (const c of cases) c.checked = tout.checked;
    maj();
  });
  liste.addEventListener('change', maj);
  maj();

  tete.append(etiquette, deplier);
  bloc.append(tete, liste);
  return bloc;
}

function choixThemes(premiereFois) {
  const bloc = el('form', 'bloc');
  bloc.append(el('h2', '', premiereFois ? 'Choisis tes thèmes' : 'Mes thèmes'));
  if (premiereFois) bloc.append(el('p', '', 'Tu pourras les changer dans les réglages.'));

  const liste = el('div', 'familles');
  liste.append(...parGroupes().map(famille));
  const message = el('p', 'message');
  message.setAttribute('role', 'status');
  const valider = el('button', 'principal', 'C’est parti');
  const aide = el('p', 'vide', 'Coche une famille, ou ouvre-la (▸). Chaque matin : un sujet par famille et trois bonus.');
  bloc.append(aide, liste);
  if (premiereFois) bloc.append(valider);
  bloc.append(message);

  const garder = () => {
    const choisis = [...liste.querySelectorAll('.choix input:checked')].map((c) => c.value);
    if (!choisis.length) {
      message.textContent = 'Garde au moins un thème.';
      return false;
    }
    etat = { ...etat, themes: choisis };
    message.textContent = enregistrer() ? 'Enregistré ✓' : 'Non enregistré.';
    return true;
  };
  // Dans les réglages, chaque case est enregistrée dès qu'on la touche.
  if (!premiereFois) liste.addEventListener('change', garder);
  bloc.addEventListener('submit', (e) => {
    e.preventDefault();
    if (garder() && premiereFois) afficherJour();
  });
  return bloc;
}

function appliquerStyle() {
  const racine = document.documentElement;
  if (etat.style === 'auto') delete racine.dataset.style;
  else racine.dataset.style = etat.style;
  $('meta[name="theme-color"]').content = getComputedStyle(racine).getPropertyValue('--fond').trim();
}

function choixStyle() {
  const bloc = el('section', 'bloc');
  const liste = el('div', 'styles');
  for (const { id, nom } of STYLES) {
    const etiquette = el('label');
    const rond = el('input');
    rond.type = 'radio';
    rond.name = 'style';
    rond.checked = etat.style === id;
    rond.addEventListener('change', () => {
      etat = { ...etat, style: id };
      enregistrer();
      appliquerStyle();
    });
    const pastille = el('span', 'pastille');
    if (id !== 'auto') pastille.dataset.style = id;
    etiquette.append(rond, pastille, nom);
    liste.append(etiquette);
  }
  bloc.append(el('h2', '', 'Couleur de la page'), liste);
  return bloc;
}

function afficherReglages() {
  const page = $('#reglages');
  page.replaceChildren(choixStyle(), choixThemes(false));

  const gouts = el('section', 'bloc');
  gouts.append(
    el('h2', '', 'Mes goûts'),
    el('p', '', 'Copie ce résumé et donne-le à Claude. Il sera public, comme le site.'),
  );
  const texte = resumeGouts(etat.likes);
  if (texte) {
    const zone = el('textarea');
    zone.readOnly = true;
    zone.rows = 8;
    zone.value = texte;
    const message = el('p', 'message');
    message.setAttribute('role', 'status');
    gouts.append(
      zone,
      bouton('principal', 'Copier', async () => {
        try {
          await navigator.clipboard.writeText(texte);
          message.textContent = 'Copié.';
        } catch {
          zone.select();
          message.textContent = 'Sélectionne le texte et copie-le.';
        }
      }),
      message,
    );
  } else {
    gouts.append(el('p', 'vide', 'Aime quelques infos pour obtenir un résumé.'));
  }
  page.append(gouts);
}

function montrer(nom) {
  vue = nom;
  for (const b of document.querySelectorAll('#onglets button')) b.setAttribute('aria-current', String(b.dataset.vue === nom));
  $('#sommaire').hidden = nom !== 'jour';
  $('#page').hidden = nom !== 'jour';
  $('#fin').hidden = nom !== 'jour' || !edition;
  $('#favoris').hidden = nom !== 'favoris';
  $('#reglages').hidden = nom !== 'reglages';
  if (nom === 'jour') afficherJour();
  if (nom === 'favoris') afficherFavoris();
  if (nom === 'reglages') afficherReglages();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

for (const b of document.querySelectorAll('#onglets button')) b.addEventListener('click', () => montrer(b.dataset.vue));

appliquerStyle();
// Un autre onglet ouvert sur la page ne doit pas écraser ce qui vient d'être enregistré.
window.addEventListener('storage', (e) => {
  if (e.key !== CLE) return;
  etat = lireEtat(e.newValue);
  appliquerStyle();
  montrer(vue);
});

try {
  const reponse = await fetch('./edition.json', { cache: 'no-cache' });
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
  edition = await reponse.json();
  $('#date').textContent = jour(edition.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  montrer(vue);
} catch (erreur) {
  console.error(erreur);
  $('#page').textContent = "L'édition du jour n'a pas pu être chargée. Réessaie plus tard.";
}
