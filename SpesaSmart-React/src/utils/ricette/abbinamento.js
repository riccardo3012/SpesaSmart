// Motore di "Cosa cucino?": abbina gli alimenti del frigo alle ricette.
// Funzioni pure, senza React: si provano con `npm test`.
//
// Principio: proporre un piatto che non si può fare è peggio che non
// proporlo. Per questo gli abbinamenti sono solo esatti (nessun "contiene",
// nessuna somiglianza approssimata) e gli alimenti scaduti non contano mai.
//
// Limite di questa fase: le quantità si ignorano, conta solo la presenza,
// perché nel frigo la quantità è testo libero ("2", "mezzo chilo").

import { TUTTI_I_PRODOTTI } from "../../data/categorie.js";
import { RICETTE } from "../../data/ricette.js";
import { SINONIMI } from "../../data/sinonimi.js";
import { normalizza, trovaEsatto } from "../suggerimenti.js";

// Nomi del catalogo normalizzati, dal più lungo: per la regola del prefisso
// vince il nome più specifico ("mozzarella di bufala" prima di "mozzarella").
const PER_PREFISSO = TUTTI_I_PRODOTTI
  .map(p => ({ id: p.id, n: normalizza(p.nome) }))
  .sort((a, b) => b.n.length - a.n.length);

/**
 * Codice del catalogo ricavato da un nome scritto a mano, oppure null.
 *  1. nome identico a un prodotto        "Mozzarella"            → mozzarella
 *  2. il nome inizia con il nome di un prodotto seguito da uno spazio;
 *     tra più prodotti vince il nome più lungo
 *                                        "mozzarella fresca"     → mozzarella
 *                                        "mozzarella di bufala"  → mozzarella_bufala
 *                                        "pomodori pelati"       → pelati
 *  3. sinonimo esatto (singolari)        "zucchina"              → zucchine
 */
export function codiceDaNome(nome) {
  const n = normalizza(nome);
  if (!n) return null;
  const esatto = trovaEsatto(n);
  if (esatto) return esatto.id;
  const prefisso = PER_PREFISSO.find(p => n.startsWith(p.n + " "));
  if (prefisso) return prefisso.id;
  return SINONIMI[n] ?? null;
}

/** Vero se l'alimento del frigo è il prodotto `codice` del catalogo. */
export function corrisponde(alimento, codice) {
  if (!alimento || !codice) return false;
  if (alimento.baseId === codice) return true;
  return codiceDaNome(alimento.nome) === codice;
}

/** Vero se l'alimento soddisfa l'ingrediente (con codice o con nome libero). */
function soddisfa(alimento, ingrediente) {
  if (ingrediente.codice) return corrisponde(alimento, ingrediente.codice);
  // Ingrediente scritto senza codice: solo nome identico.
  return !!ingrediente.nome && normalizza(alimento.nome) === normalizza(ingrediente.nome);
}

// ── Date ────────────────────────────────────────────────────────

/** Mezzanotte locale del giorno indicato. */
function mezzanotte(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/**
 * Giorni che mancano alla scadenza rispetto a `oggi` (negativo se è già
 * passata), oppure null se la scadenza è vuota o non valida.
 * "YYYY-MM-DD" si legge come data locale, non come mezzanotte UTC.
 */
export function giorniAllaScadenza(scadenza, oggi = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(scadenza ?? "").trim());
  if (!m) return null;
  const data = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(data.getTime())) return null;
  return Math.round((data - mezzanotte(oggi)) / 86400000);
}

/** Scaduto rispetto a `oggi`: non è mai disponibile. */
export function scaduto(alimento, oggi = new Date()) {
  const g = giorniAllaScadenza(alimento.scadenza, oggi);
  return g !== null && g < 0;
}

/** Peso per l'urgenza: scade oggi 3, entro 2 giorni 2, entro 5 giorni 1. */
export function pesoUrgenza(alimento, oggi = new Date()) {
  const g = giorniAllaScadenza(alimento.scadenza, oggi);
  if (g === null || g < 0) return 0;
  if (g === 0) return 3;
  if (g <= 2) return 2;
  if (g <= 5) return 1;
  return 0;
}

// ── Valutazione di una ricetta ──────────────────────────────────

/**
 * Confronta una ricetta con il frigo.
 * Ogni alimento soddisfa al massimo un ingrediente; se più alimenti vanno
 * bene per lo stesso ingrediente si usa quello che scade prima.
 * Gli ingredienti "dispensa" (sale, olio…) si danno per scontati: non
 * finiscono mai in `manca` e non tolgono niente dal frigo.
 *
 * @returns {{ ricetta, usa, abbinati, manca, opzionaliPresenti,
 *             principaliPresenti, completa, urgenza }}
 *   abbinati: [{ ingrediente, alimento }] per il dettaglio della ricetta
 */
export function valuta(ricetta, frigo = [], { oggi = new Date() } = {}) {
  const disponibili = frigo
    .filter(a => a && !scaduto(a, oggi))
    .map(a => ({ a, g: giorniAllaScadenza(a.scadenza, oggi) }))
    .sort((x, y) => (x.g ?? Infinity) - (y.g ?? Infinity));

  const presi = new Set();
  const abbinati = [];
  const manca = [];
  let opzionaliPresenti = 0;
  let principaliPresenti = 0;

  for (const ing of ricetta.ingredienti) {
    if (ing.ruolo === "dispensa") continue;
    const trovato = disponibili.find(({ a }) => !presi.has(a) && soddisfa(a, ing))?.a;
    if (trovato) {
      presi.add(trovato);
      abbinati.push({ ingrediente: ing, alimento: trovato });
      if (ing.ruolo === "principale") principaliPresenti++;
      else opzionaliPresenti++;
    } else if (ing.ruolo === "principale") {
      manca.push(ing);
    }
  }

  const usa = abbinati.map(x => x.alimento);
  return {
    ricetta,
    usa,
    abbinati,
    manca,
    opzionaliPresenti,
    principaliPresenti,
    completa: manca.length === 0,
    urgenza: usa.reduce((s, a) => s + pesoUrgenza(a, oggi), 0),
  };
}

/** Ordine delle proposte (vedi specifica, sezione 4.2). */
export function confronta(x, y) {
  return (Number(y.completa) - Number(x.completa))
    || (y.urgenza - x.urgenza)
    || (x.manca.length - y.manca.length)
    || (y.opzionaliPresenti - x.opzionaliPresenti)
    || (x.ricetta.tempoMin - y.ricetta.tempoMin);
}

function filtra(ricette, { esclusi = [], vegetariana = false, tempoMax = null }) {
  return ricette.filter(r =>
    !esclusi.includes(r.id)
    && (!vegetariana || r.vegetariana)
    && (tempoMax == null || r.tempoMin <= tempoMax));
}

/**
 * Proposte per stasera: le ricette con almeno un ingrediente principale
 * disponibile nel frigo, dalla più adatta.
 *
 * @param opzioni.esclusi     id di ricette da non proporre
 * @param opzioni.oggi        data di riferimento (per i test)
 * @param opzioni.vegetariana solo ricette vegetariane
 * @param opzioni.tempoMax    solo ricette entro questi minuti
 * @param opzioni.ricette     ricettario (predefinito: RICETTE)
 */
export function proponi(frigo, opzioni = {}) {
  const { oggi = new Date(), ricette = RICETTE } = opzioni;
  return filtra(ricette, opzioni)
    .map(r => valuta(r, frigo, { oggi }))
    .filter(p => p.principaliPresenti > 0)
    .sort(confronta);
}

/**
 * Le `n` ricette più veloci (rispettando i filtri), valutate sul frigo:
 * servono quando proponi() non trova niente.
 */
export function piuVeloci(frigo, opzioni = {}) {
  const { oggi = new Date(), ricette = RICETTE, n = 3 } = opzioni;
  return [...filtra(ricette, opzioni)]
    .sort((a, b) => a.tempoMin - b.tempoMin)
    .slice(0, n)
    .map(r => valuta(r, frigo, { oggi }));
}
