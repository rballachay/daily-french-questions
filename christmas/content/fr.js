// Questions en FRANÇAIS. Modifiez librement !
// Une entrée par jour (18–25), exactement 3 questions chacune.
//
// Types de questions :
//   choice   → choix multiple. `answer` = index de la bonne option (0 = première).
//   text     → réponse à taper. `answers` = liste des réponses acceptées
//              (majuscules, accents et ponctuation ignorés).
//   scramble → mot mélangé. `answer` = le mot (les lettres sont mélangées automatiquement).
// `hint` (indice) est optionnel.

export default {
  18: [
    { type: "choice", q: "À REMPLACER : Quel renne a le nez rouge ?", options: ["Tornade", "Rodolphe", "Comète", "Éclair"], answer: 1 },
    { type: "text", q: "À REMPLACER : Que mange-t-on traditionnellement au réveillon au Québec ?", answers: ["tourtiere", "la tourtiere", "tourtière"] },
    { type: "scramble", q: "À REMPLACER : Remettez les lettres dans l'ordre", answer: "SAPIN", hint: "On le décore" },
  ],
  19: [
    { type: "choice", q: "À REMPLACER : Question 1 du 19 déc.", options: ["A", "B", "C", "D"], answer: 0 },
    { type: "text", q: "À REMPLACER : Question 2 du 19 déc.", answers: ["reponse"] },
    { type: "scramble", q: "À REMPLACER : Mot mélangé", answer: "NEIGE" },
  ],
  20: [
    { type: "choice", q: "À REMPLACER : Question 1 du 20 déc.", options: ["A", "B", "C", "D"], answer: 0 },
    { type: "text", q: "À REMPLACER : Question 2 du 20 déc.", answers: ["reponse"] },
    { type: "scramble", q: "À REMPLACER : Mot mélangé", answer: "CADEAU" },
  ],
  21: [
    { type: "choice", q: "À REMPLACER : Question 1 du 21 déc.", options: ["A", "B", "C", "D"], answer: 0 },
    { type: "text", q: "À REMPLACER : Question 2 du 21 déc.", answers: ["reponse"] },
    { type: "scramble", q: "À REMPLACER : Mot mélangé", answer: "ETOILE" },
  ],
  22: [
    { type: "choice", q: "À REMPLACER : Question 1 du 22 déc.", options: ["A", "B", "C", "D"], answer: 0 },
    { type: "text", q: "À REMPLACER : Question 2 du 22 déc.", answers: ["reponse"] },
    { type: "scramble", q: "À REMPLACER : Mot mélangé", answer: "TRAINEAU" },
  ],
  23: [
    { type: "choice", q: "À REMPLACER : Question 1 du 23 déc.", options: ["A", "B", "C", "D"], answer: 0 },
    { type: "text", q: "À REMPLACER : Question 2 du 23 déc.", answers: ["reponse"] },
    { type: "scramble", q: "À REMPLACER : Mot mélangé", answer: "BUCHE" },
  ],
  24: [
    { type: "choice", q: "À REMPLACER : Question 1 du 24 déc.", options: ["A", "B", "C", "D"], answer: 0 },
    { type: "text", q: "À REMPLACER : Question 2 du 24 déc.", answers: ["reponse"] },
    { type: "scramble", q: "À REMPLACER : Mot mélangé", answer: "REVEILLON" },
  ],
  25: [
    { type: "choice", q: "À REMPLACER : Question 1 du 25 déc.", options: ["A", "B", "C", "D"], answer: 0 },
    { type: "text", q: "À REMPLACER : Question 2 du 25 déc.", answers: ["reponse"] },
    { type: "scramble", q: "À REMPLACER : Mot mélangé", answer: "GUIRLANDE" },
  ],
};
