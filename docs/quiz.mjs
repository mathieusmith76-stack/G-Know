// Le quiz du jour. Tout reste sur l'appareil ; ces fonctions ne touchent pas à la page.
import { QUESTIONS_PAR_JOUR, RUBRIQUES, melange, questionValide, sujetsCommuns, sujetsQuiz, tirageDuJour } from './edition.mjs';

export { QUESTIONS_PAR_JOUR };
// Environ un jour sur trois, la dernière question vient d'une info gardée en favori.
export const UN_SOUVENIR_SUR = 3;

const connus = new Set(RUBRIQUES.map((r) => r.id));
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// La question garde ses textes avec elle : une partie commencée ne change plus en cours de route.
function preparer(date, { id, titre, texte, quiz, en }) {
  const rang = (i) => melange(`${date}|${id}|${i}`);
  return {
    id,
    titre,
    texte,
    question: quiz.question,
    choix: quiz.choix,
    reponse: quiz.reponse,
    // Les réponses sont mélangées : la bonne n'est pas toujours à la même place.
    ordre: [0, 1, 2, 3].sort((a, b) => rang(a) - rang(b)),
    ...(questionValide({ ...en?.quiz, reponse: quiz.reponse }) && {
      en: { titre: en.titre, texte: en.texte, question: en.quiz.question, choix: en.quiz.choix },
    }),
  };
}

// Cinq questions, sur les infos du fil : les sujets communs d'abord, donc les mêmes pour qui les suit tous.
// Un thème décoché est remplacé par une autre info du fil ; un fil trop court est complété,
// pour que chacun joue toujours sur cinq et que les scores se comparent.
export function preparerQuiz(edition, likes, graine, themes = RUBRIQUES.map((r) => r.id)) {
  const { principaux, bonus } = tirageDuJour(edition, themes, graine);
  const fil = new Set([...principaux, ...bonus]);
  const ordre = [...new Set([...sujetsCommuns(edition), ...sujetsQuiz(edition)])];
  const communes = [...ordre.filter((s) => fil.has(s)), ...ordre.filter((s) => !fil.has(s))]
    .slice(0, QUESTIONS_PAR_JOUR)
    .map((s) => preparer(edition.date, s));
  const anciens = likes.filter((l) => questionValide(l.quiz) && l.date < edition.date);
  if (!communes.length || !anciens.length || melange(`${graine}|${edition.date}|souvenir`) % UN_SOUVENIR_SUR) return communes;
  const aime = anciens[melange(`${graine}|${edition.date}|lequel`) % anciens.length];
  const souvenir = { ...preparer(edition.date, { ...aime, id: aime.rubrique }), souvenir: true };
  return [...communes.slice(0, QUESTIONS_PAR_JOUR - 1), souvenir];
}

// Des dates ou des mots courts tiennent deux par ligne ; plus longues, les réponses restent l'une sous l'autre.
export const reponsesCourtes = (choix) => choix.every((c) => c.length <= 18);

export const bonnes = (partie) => partie.reponses.filter((r, i) => r === partie.questions[i].reponse).length;

export const totalPoints = (scores = {}) => Object.values(scores).reduce((somme, n) => somme + n, 0);

// Une réponse donnée ne se reprend pas ; les points du jour suivent au fur et à mesure.
export function repondre(etat, partie, choix) {
  if (partie.reponses.length >= partie.questions.length) return etat;
  const quiz = { ...partie, reponses: [...partie.reponses, choix] };
  return { ...etat, quiz, scores: { ...etat.scores, [quiz.date]: bonnes(quiz) } };
}

export function partieValide(p) {
  return (
    DATE.test(p?.date ?? '') &&
    Array.isArray(p.questions) &&
    p.questions.length > 0 &&
    p.questions.every((q) => questionValide(q) && connus.has(q.id) && Array.isArray(q.ordre) && q.ordre.length === 4) &&
    Array.isArray(p.reponses) &&
    p.reponses.length <= p.questions.length &&
    p.reponses.every(Number.isInteger)
  );
}

export const lireScores = (brut) =>
  Object.fromEntries(
    Object.entries(brut ?? {}).filter(([date, n]) => DATE.test(date) && Number.isInteger(n) && n >= 0 && n <= QUESTIONS_PAR_JOUR),
  );
