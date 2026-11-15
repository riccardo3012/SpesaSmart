// Logica dei suggerimenti della Home: ricerca nel catalogo per l'aggiunta
// rapida, prodotti comprati spesso e prodotti di stagione.
// Sono funzioni pure, senza React: si possono provare da sole.

import { TUTTI_I_PRODOTTI } from "../data/categorie.js";
import { SCHEDE_PRODOTTO } from "../data/schede.js";

/** Minuscolo e senza accenti: "Caffè" e "caffe" devono combaciare. */
export function normalizza(testo) {
  return String(testo ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Nome normalizzato calcolato una volta sola; i prodotti restituiti sono
// gli oggetti originali del catalogo, senza campi aggiunti.
const CATALOGO = TUTTI_I_PRODOTTI.map(p => ({ p, n: normalizza(p.nome) }));

/**
 * Prodotti del catalogo che corrispondono a quanto scritto.
 * Prima quelli il cui nome inizia con il testo, poi quelli in cui il testo
 * è l'inizio di una parola ("latte" trova anche "Latte senza lattosio",
 * "pomo" trova "Pomodori" e "Pomodori pelati").
 */
export function cercaNelCatalogo(testo, max = 6) {
  const q = normalizza(testo);
  if (!q) return [];
  const inizia = [], parola = [];
  for (const c of CATALOGO) {
    if (c.n.startsWith(q)) inizia.push(c);
    else if (c.n.split(" ").some(w => w.startsWith(q))) parola.push(c);
  }
  // A parità di inizio vince il nome più corto: "lat" propone Latte prima di Lattuga
  inizia.sort((a, b) => a.n.length - b.n.length);
  return [...inizia, ...parola].slice(0, max).map(c => c.p);
}

/** Il prodotto del catalogo con esattamente quel nome, se esiste. */
export function trovaEsatto(testo) {
  const q = normalizza(testo);
  return q ? CATALOGO.find(c => c.n === q)?.p ?? null : null;
}

/** Vero se la lista contiene già il prodotto (stesso id o stesso nome). */
export function giaInLista(lista, prodotto) {
  const n = normalizza(prodotto.nome);
  return lista.some(x => x.id === prodotto.id || normalizza(x.nome) === n);
}

/**
 * Prodotti presi in almeno `minimo` spese passate, dal più frequente.
 * Si contano solo gli articoli effettivamente presi.
 */
export function compratiSpesso(storia, { minimo = 2, max = 8 } = {}) {
  const conteggi = new Map();
  for (const spesa of storia ?? []) {
    const visti = new Set(); // una spesa conta una volta sola per prodotto
    for (const it of spesa.items ?? []) {
      if (it.preso === false || !it.nome) continue;
      const chiave = normalizza(it.nome);
      if (visti.has(chiave)) continue;
      visti.add(chiave);
      const c = conteggi.get(chiave);
      if (c) c.volte++;
      else {
        // Se il prodotto esiste nel catalogo si usa quello, così l'aggiunta
        // dalla Home crea la stessa voce dell'aggiunta dal catalogo
        const cat = trovaEsatto(it.nome);
        conteggi.set(chiave, { prodotto: cat ?? { id: it.id, nome: it.nome, emoji: it.emoji || "🛒", libero: true }, volte: 1 });
      }
    }
  }
  return [...conteggi.values()]
    .filter(c => c.volte >= minimo)
    .sort((a, b) => b.volte - a.volte)
    .slice(0, max)
    .map(c => c.prodotto);
}

/**
 * Prodotti di stagione nel mese indicato (1-12).
 * Esclusi quelli disponibili tutto l'anno, che non dicono nulla di utile,
 * e quelli con stagionalità indicativa, su cui non diamo un verdetto.
 */
export function diStagione(mese, max = 10) {
  return TUTTI_I_PRODOTTI.filter(p => {
    const s = SCHEDE_PRODOTTO[p.id];
    return s && !s.indicativa && s.mesi.length < 12 && s.mesi.includes(mese);
  }).slice(0, max);
}
