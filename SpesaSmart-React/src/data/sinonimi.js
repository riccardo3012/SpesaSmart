// Nomi comuni scritti a mano nel frigo → codice del prodotto in categorie.js.
// Servono per riconoscere "zucchina" come "zucchine" nelle ricette.
//
// Regole, per non proporre piatti che non si possono fare:
//  - chiavi in minuscolo e senza accenti (come le produce normalizza());
//  - il confronto è ESATTO: "zucchina" sì, "zucchina grande" no;
//  - niente nomi ambigui (es. "funghi": champignon o porcini?).
export const SINONIMI = {
  uovo: "uova",
  zucchina: "zucchine",
  pomodoro: "pomodori",
  patata: "patate",
  cipolla: "cipolle",
  carota: "carote",
  limone: "limoni",
  peperone: "peperoni",
  melanzana: "melanzane",
  mela: "mele",
  banana: "banane",
  arancia: "arance",
};
