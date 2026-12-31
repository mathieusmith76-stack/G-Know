// L'onglet Admin, réservé au créateur : chiffres, courbes et liste des inscrits. Chargé seulement pour lui,
// et en français seulement. Les données viennent de « tableau_de_bord » (supabase/admin.sql), qui refuse tout autre que lui.

export const PERIODES = [7, 30, 90];

const SUJETS = { infos: 'Les infos', quiz: 'Le quiz', groupes: 'Les groupes', presentation: 'Le design', bug: 'Un bug', autre: 'Autre' };
const ENVOIS = { infos: 'Nouvelles infos', classement: 'Classement', recap: 'Récap des potes' };

export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
export const part = (n, sur) => (sur ? `${Math.round((100 * n) / sur)} %` : '–');

// Les n derniers jours, sans la longue suite de zéros d'avant le lancement ; une semaine au moins.
export function fenetre(jours, n) {
  const debut = jours.findIndex((j) => j.inscrits > 0);
  const lancement = debut < 0 ? jours.length : debut;
  return jours.slice(Math.max(jours.length - n, Math.min(lancement, jours.length - 7), 0));
}

// Le haut de l'axe : un nombre rond et pair, pour que la ligne du milieu tombe juste.
export function plafond(max) {
  if (max <= 2) return 2;
  const pas = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((m) => m * pas).find((v) => v >= max && v % 2 === 0) ?? 20 * pas;
}

const jourParis = (date) => new Date(date).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const ecart = (de, a) => Math.round((Date.parse(a) - Date.parse(de)) / 86_400_000);

// « à 11:54 », « hier » ou « il y a 3 j ».
export function quand(date, aujourdHui) {
  const jours = ecart(jourParis(date), aujourdHui);
  if (jours <= 0) return `à ${new Date(date).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })}`;
  return jours === 1 ? 'hier' : `il y a ${jours} j`;
}

export const TRIS = {
  vu: { nom: 'Dernière visite', ordre: (a, b) => b.vu.localeCompare(a.vu) },
  jours: { nom: 'Assiduité', ordre: (a, b) => b.jours - a.jours || b.vu.localeCompare(a.vu) },
  points: { nom: 'Points', ordre: (a, b) => b.points - a.points || b.vu.localeCompare(a.vu) },
  inscrit: { nom: 'Inscription', ordre: (a, b) => b.inscrit.localeCompare(a.inscrit) },
  nom: { nom: 'Nom', ordre: (a, b) => `${a.prenom} ${a.nom}`.localeCompare(`${b.prenom} ${b.nom}`, 'fr') },
};

const jourCourt = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const LISTE_COURTE = 15;

// Gardés d'une ouverture de l'onglet à l'autre.
let periode = 30;
let tri = 'vu';
let toutVoir = false;

export function dessinerAdmin(page, donnees, { el, bouton, recharger }) {
  const { chiffres: c, joueurs, avis, types } = donnees;
  const redessiner = () => dessinerAdmin(page, donnees, { el, bouton, recharger });

  const tuile = (nom, valeur, note) => {
    const n = el('div', 'tuile');
    n.append(el('span', 'vide', nom), el('strong', '', String(valeur)), el('span', 'vide', note));
    return n;
  };
  const tuiles = el('div', 'tuiles');
  tuiles.append(
    tuile('Inscrits', c.joueurs, `+${c.nouveaux7} en 7 j`),
    tuile('Actifs auj.', c.actifs, `hier : ${c.actifsHier}`),
    tuile('Actifs 7 j', c.actifs7, `30 j : ${c.actifs30}`),
    tuile('Quiz auj.', c.quiz, `${c.quizTotal} en tout`),
    tuile('Réussite', c.reussite === null ? '–' : `${c.reussite} %`, 'au quiz'),
    tuile('Reviennent', part(c.revenus, c.anciens), `${c.revenus} sur ${c.anciens}`),
    tuile('Notifs', c.notifs, `${part(c.notifs, c.joueurs)} des inscrits`),
    tuile('En groupe', c.enGroupe, pluriel(c.groupes, 'groupe')),
    tuile('Note', c.note === null ? '–' : `${String(c.note).replace('.', ',')} ★`, `${c.avis} avis`),
  );

  const choix = el('div', 'periode');
  choix.setAttribute('role', 'group');
  choix.setAttribute('aria-label', 'Période des graphiques');
  for (const n of PERIODES) {
    const b = bouton('', `${n} j`, () => {
      periode = n;
      redessiner();
    });
    b.setAttribute('aria-pressed', String(n === periode));
    choix.append(b);
  }
  const jours = fenetre(donnees.jours, periode);
  const largeur = Math.max(240, Math.min(page.clientWidth || 340, 608) - 32);
  const courbes = el('section', 'bloc');
  const tete = el('div', 'tete');
  tete.append(el('h2', '', 'Évolution'), choix);
  courbes.append(
    tete,
    graphe(el, { titre: 'Actifs par jour', jours, cle: 'actifs', largeur }),
    graphe(el, { titre: 'Inscrits au total', jours, cle: 'inscrits', largeur, ligne: true }),
    graphe(el, { titre: 'Quiz joués par jour', jours, cle: 'quiz', largeur }),
    tableau(el, jours),
  );

  const envois = el('section', 'bloc');
  envois.append(el('h2', '', 'Notifications choisies'));
  for (const { id, nb } of types) {
    const ligne = el('div', 'jauge');
    const barre = el('span', 'piste');
    const plein = el('i');
    plein.style.width = `${c.joueurs ? (100 * nb) / c.joueurs : 0}%`;
    barre.append(plein);
    ligne.append(el('span', '', ENVOIS[id]), barre, el('strong', '', String(nb)));
    envois.append(ligne);
  }

  const gens = el('section', 'bloc');
  const teteGens = el('div', 'tete');
  const liste = el('select');
  liste.setAttribute('aria-label', 'Trier les inscrits');
  for (const [id, { nom }] of Object.entries(TRIS)) {
    const option = el('option', '', nom);
    option.value = id;
    liste.append(option);
  }
  liste.value = tri;
  liste.addEventListener('change', () => {
    tri = liste.value;
    redessiner();
  });
  teteGens.append(el('h2', '', pluriel(joueurs.length, 'inscrit')), liste);
  const lignes = el('ul', 'gens');
  const tries = [...joueurs].sort(TRIS[tri].ordre);
  for (const j of toutVoir ? tries : tries.slice(0, LISTE_COURTE)) lignes.append(personne(el, j, donnees.jour));
  gens.append(teteGens, el('p', 'vide', 'Les carrés : présence sur les 14 derniers jours, aujourd’hui à droite.'), lignes);
  if (!toutVoir && tries.length > LISTE_COURTE) {
    gens.append(
      bouton('secondaire', `Voir les ${tries.length}`, () => {
        toutVoir = true;
        redessiner();
      }),
    );
  }

  const retours = el('section', 'bloc');
  retours.append(el('h2', '', 'Avis reçus'));
  if (!avis.length) retours.append(el('p', 'vide', 'Aucun avis pour le moment.'));
  for (const a of avis) {
    const n = el('div', 'retour');
    const haut = el('div', 'tete');
    const etoiles = el('span', 'note', '★'.repeat(a.note) + '☆'.repeat(5 - a.note));
    etoiles.setAttribute('role', 'img');
    etoiles.setAttribute('aria-label', `${a.note} sur 5`);
    haut.append(etoiles, el('span', 'vide', `${SUJETS[a.sujet] ?? a.sujet} · ${a.prenom} ${a.nom} · ${quand(a.le, donnees.jour)}`));
    n.append(haut);
    if (a.texte) n.append(el('p', '', a.texte));
    retours.append(n);
  }

  const titre = el('div', 'tete');
  const heure = new Date(donnees.recu).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const maj = bouton('discret', `↻ ${heure}`, recharger);
  maj.setAttribute('aria-label', `Actualiser, chiffres de ${heure}`);
  titre.append(el('h2', 'intertitre', 'Vue d’ensemble'), maj);
  page.replaceChildren(titre, tuiles, courbes, gens, envois, retours);
}

function personne(el, j, aujourdHui) {
  const n = el('li');
  const haut = el('div', 'tete');
  haut.append(el('strong', '', `${j.prenom} ${j.nom}${j.moi ? ' (toi)' : ''}`), el('span', 'vide', quand(j.vu, aujourdHui)));
  const details = [
    pluriel(j.jours, 'jour'),
    j.quiz ? `${pluriel(j.points, 'pt')} (${part(j.points, j.sur)})` : 'pas de quiz',
    ...(j.heure ? [`🔔 ${j.heure.replace(/^0/, '').replace(':', ' h ').replace(/ 00$/, '')}`] : []),
    ...(j.groupes ? [pluriel(j.groupes, 'groupe')] : []),
  ].map((d) => d.replaceAll(' ', '\u00a0')); // le retour à la ligne ne coupe pas « 1 groupe »
  const presence = el('span', 'presence');
  const vus = new Set(j.visites);
  for (let i = 13; i >= 0; i--) {
    const jour = new Date(Date.parse(aujourdHui) - i * 86_400_000).toISOString().slice(0, 10);
    presence.append(el('i', vus.has(jour) ? 'la' : ''));
  }
  presence.setAttribute('role', 'img');
  presence.setAttribute('aria-label', `Présence : ${vus.size} des 14 derniers jours`);
  const bas = el('div', 'tete');
  bas.append(el('span', 'vide', details.join(' · ')), presence);
  n.append(haut, bas);
  return n;
}

const svg = (nom, attributs) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', nom);
  for (const [cle, v] of Object.entries(attributs)) n.setAttribute(cle, v);
  return n;
};

// Un graphique par mesure ; le doigt, la souris ou les flèches du clavier choisissent le jour lu en haut à droite.
function graphe(el, { titre, jours, cle, largeur, ligne = false }) {
  const [haut, bas, gauche, hauteur] = [6, 16, 24, 104];
  const plancher = hauteur - bas;
  const max = plafond(Math.max(...jours.map((j) => j[cle])));
  const pas = (largeur - gauche) / jours.length;
  const x = (i) => gauche + pas * (i + 0.5);
  const y = (v) => plancher - (v / max) * (plancher - haut);

  const dessin = svg('svg', { viewBox: `0 0 ${largeur} ${hauteur}`, class: 'dessin', role: 'img', tabindex: '0' });
  for (const v of [0, max / 2, max]) {
    dessin.append(svg('line', { x1: gauche, x2: largeur, y1: y(v), y2: y(v), class: 'grille' }));
    const nombre = svg('text', { x: gauche - 6, y: y(v) + 3.5, 'text-anchor': 'end' });
    nombre.textContent = v;
    dessin.append(nombre);
  }
  for (const [i, ancre, px] of [[0, 'start', gauche], [jours.length - 1, 'end', largeur]]) {
    const date = svg('text', { x: px, y: hauteur - 3, 'text-anchor': ancre });
    date.textContent = i ? 'aujourd’hui' : jourCourt(jours[0].jour);
    dessin.append(date);
  }

  const repere = svg('line', { y1: haut, y2: plancher, class: 'repere' });
  let marques = [];
  let point = null;
  if (ligne) {
    const trace = jours.map((j, i) => `${x(i)} ${y(j[cle])}`).join('L');
    point = svg('circle', { r: 4.5, class: 'point' });
    dessin.append(repere, svg('path', { d: `M${x(0)} ${plancher}L${trace}L${x(jours.length - 1)} ${plancher}Z`, class: 'aire' }), svg('path', { d: `M${trace}`, class: 'trait' }), point);
  } else {
    const l = Math.max(1.5, Math.min(24, pas - 2));
    marques = jours.map((j, i) => {
      const h = plancher - y(j[cle]);
      const r = Math.min(4, l / 2, h);
      const g = x(i) - l / 2;
      const m = svg('path', { d: h ? `M${g} ${plancher}V${y(j[cle]) + r}q0 ${-r} ${r} ${-r}h${l - 2 * r}q${r} 0 ${r} ${r}V${plancher}Z` : '', class: 'colonne' });
      dessin.append(m);
      return m;
    });
  }

  const lecture = el('span', 'lecture');
  const dernier = jours.length - 1;
  let actif = dernier;
  const lire = (i, choisi) => {
    actif = i;
    const texte = i === dernier ? 'aujourd’hui' : jourCourt(jours[i].jour);
    lecture.replaceChildren(el('strong', '', String(jours[i][cle])), ` ${texte}`);
    dessin.setAttribute('aria-label', `${titre} : ${jours[i][cle]}, ${texte}`);
    marques.forEach((m, k) => m.classList.toggle('pale', choisi && k !== i));
    repere.style.display = choisi ? '' : 'none';
    repere.setAttribute('x1', x(i));
    repere.setAttribute('x2', x(i));
    point?.setAttribute('cx', x(i));
    point?.setAttribute('cy', y(jours[i][cle]));
  };
  const viser = (e) => {
    const cadre = dessin.getBoundingClientRect();
    const px = ((e.clientX - cadre.left) / cadre.width) * largeur;
    lire(Math.min(dernier, Math.max(0, Math.floor((px - gauche) / pas))), true);
  };
  dessin.addEventListener('pointerdown', viser);
  dessin.addEventListener('pointermove', viser);
  dessin.addEventListener('pointerleave', () => lire(dernier, false));
  dessin.addEventListener('blur', () => lire(dernier, false));
  dessin.addEventListener('keydown', (e) => {
    const sens = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!sens) return;
    e.preventDefault();
    lire(Math.min(dernier, Math.max(0, actif + sens)), true);
  });
  lire(dernier, false);

  const bloc = el('div', 'graphe');
  const tete = el('div', 'tete');
  tete.append(el('h3', '', titre), lecture);
  bloc.append(tete, dessin);
  return bloc;
}

function tableau(el, jours) {
  const bloc = el('details');
  const table = el('table');
  const ligne = (balise, cases) => {
    const n = el('tr');
    n.append(...cases.map((c) => el(balise, '', String(c))));
    return n;
  };
  table.append(ligne('th', ['Jour', 'Actifs', 'Inscrits', 'Quiz']), ...[...jours].reverse().map((j) => ligne('td', [jourCourt(j.jour), j.actifs, j.inscrits, j.quiz])));
  bloc.append(el('summary', '', 'Voir les chiffres jour par jour'), table);
  return bloc;
}
