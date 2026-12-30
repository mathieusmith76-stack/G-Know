import { RUBRIQUES, lienSur } from './edition.mjs';

const el = (balise, classe, texte) => {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte) n.textContent = texte;
  return n;
};

const jour = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function afficher(edition) {
  document.querySelector('#date').textContent = jour(edition.date);
  const page = document.querySelector('#page');
  const sommaire = document.querySelector('#sommaire');
  page.replaceChildren();
  sommaire.replaceChildren();

  for (const rubrique of RUBRIQUES) {
    const s = edition.sections.find((x) => x.id === rubrique.id);
    if (!s) continue;

    const lien = el('a', '', `${rubrique.emoji} ${rubrique.nom}`);
    lien.href = `#${rubrique.id}`;
    sommaire.append(lien);

    const carte = el('article', `carte ${rubrique.id}`);
    carte.id = rubrique.id;
    carte.append(el('p', 'rubrique', `${rubrique.emoji} ${rubrique.nom}`), el('h2', '', s.titre), el('p', '', s.texte));
    if (s.source && lienSur(s.source.url)) {
      const source = el('a', 'source', `Source : ${s.source.nom}`);
      source.href = s.source.url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      carte.append(source);
    }
    page.append(carte);
  }
  document.querySelector('#fin').hidden = false;
}

try {
  const reponse = await fetch('./edition.json', { cache: 'no-cache' });
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
  afficher(await reponse.json());
} catch (erreur) {
  console.error(erreur);
  document.querySelector('#page').textContent = "L'édition du jour n'a pas pu être chargée. Réessaie plus tard.";
}
