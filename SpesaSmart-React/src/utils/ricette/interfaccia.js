// Funzioni di supporto per le pagine di "Cosa cucino?" (senza React).
import { TUTTI_I_PRODOTTI } from "../../data/categorie.js";
import { testoScadenza } from "../helpers.js";
import { giaInLista } from "../suggerimenti.js";
import { giorniAllaScadenza } from "./abbinamento.js";

const PRODOTTO = new Map(TUTTI_I_PRODOTTI.map(p => [p.id, p]));

/** Emoji dell'ingrediente: quella del prodotto del catalogo, se c'è. */
export const emojiIngrediente = (ing) => PRODOTTO.get(ing.codice)?.emoji ?? "🛒";

/** Voce da cercare o aggiungere nella lista per un ingrediente. */
const voceLista = (ing) => (ing.codice && PRODOTTO.get(ing.codice)) || { id: null, nome: ing.nome };

/** Vero se l'ingrediente è già nella lista della spesa. */
export const inLista = (lista, ing) => giaInLista(lista, voceLista(ing));

/** Testo "Scade domani" ecc. per un alimento, o "" se non scade entro 5 giorni. */
export function avvisoScadenza(alimento, t) {
  const g = giorniAllaScadenza(alimento.scadenza);
  if (g === null || g < 0 || g > 5) return "";
  return testoScadenza({ tipo: g === 0 ? "oggi" : "imminente", giorni: g }, t);
}

/**
 * Aggiunge alla lista gli ingredienti indicati, senza doppioni.
 * Con il codice si aggiunge il prodotto del catalogo, altrimenti una voce libera.
 * @returns quanti sono stati aggiunti davvero
 */
export function aggiungiIngredientiALista(ingredienti, lista, onAggiungiLista, onAggiungiLibero) {
  let aggiunti = 0;
  const giaMessi = [...lista];
  for (const ing of ingredienti) {
    const voce = voceLista(ing);
    if (giaInLista(giaMessi, voce)) continue;
    if (voce.id) onAggiungiLista(voce);
    else onAggiungiLibero({ nome: ing.nome, emoji: "🛒" });
    giaMessi.push(voce);
    aggiunti++;
  }
  return aggiunti;
}
