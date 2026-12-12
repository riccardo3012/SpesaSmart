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
 * @param opzioni.richiesti   id di alimenti: solo ricette che ne usano almeno uno
 */
export function proponi(frigo, opzioni = {}) {
  const { oggi = new Date(), ricette = RICETTE, richiesti = null } = opzioni;
  const voluti = richiesti?.length ? new Set(richiesti.map(String)) : null;
  return filtra(ricette, opzioni)
    .map(r => valuta(r, frigo, { oggi }))
    .filter(p => p.principaliPresenti > 0)
    .filter(p => !voluti || p.usa.some(a => voluti.has(String(a.id))))
    .sort(confronta);
}

/**
 * Gli id degli alimenti che scadono entro 2 giorni (oggi compreso, scaduti
 * esclusi): quelli che "Cosa cucino?" e la Home invitano a usare per primi.
 */
export function idUrgenti(frigo = [], oggi = new Date()) {
  return frigo
    .filter(a => { const g = giorniAllaScadenza(a?.scadenza, oggi); return g != null && g >= 0 && g <= 2; })
    .map(a => a.id);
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

// ── Piano settimanale ───────────────────────────────────────────
//
// Il piano è fatto di "pasti": un giorno e un momento (pranzo o cena).
// Ogni pasto ha una chiave: la data da sola per le funzioni che lavorano
// per giorni (pianifica), oppure "data|pasto" (es. "2026-12-14|cena").
//
// Regola prudente: ogni alimento del frigo può essere "prenotato" da un
// solo pasto del piano. Non conoscendo le quantità, due mozzarelle non
// vengono promesse a lunedì e martedì.
// Per il giorno G un alimento che sarà scaduto in G non è disponibile, e
// l'urgenza si calcola rispetto a G (valuta() riceve G come "oggi").
// Nel piano si propongono solo piatti da pasto, non dolci o colazioni.

const PORTATE_ESCLUSE_DAL_PIANO = new Set(["dolce", "colazione"]);
const ORDINE_PASTI = { pranzo: 0, cena: 1 };

/** "YYYY-MM-DD" → mezzanotte locale di quel giorno. */
export function dataDaIso(iso) {
  const [a, m, g] = String(iso).split("-").map(Number);
  return new Date(a, m - 1, g);
}

/** Data locale → "YYYY-MM-DD". */
export function isoDaData(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** I `n` giorni a partire da `oggi`, come "YYYY-MM-DD". */
export function prossimiGiorni(n = 7, oggi = new Date()) {
  const base = mezzanotte(oggi);
  return Array.from({ length: n }, (_, i) => isoDaData(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)));
}

const chiaveDi = (x) => x.chiave ?? x.data;
const ordinePasti = (x, y) => x.data.localeCompare(y.data) || ((ORDINE_PASTI[x.pasto] ?? 1) - (ORDINE_PASTI[y.pasto] ?? 1));

/** Proposte valide per un pasto, escludendo alimenti già prenotati e ricette già usate. */
function proposteDelPasto(frigo, data, prenotati, usate, opzioni) {
  const { ricette = RICETTE } = opzioni;
  const liberi = frigo.filter(a => !prenotati.has(a.id));
  return filtra(ricette, opzioni)
    .filter(r => !usate.has(r.id) && !PORTATE_ESCLUSE_DAL_PIANO.has(r.portata))
    .map(r => valuta(r, liberi, { oggi: dataDaIso(data) }))
    .filter(p => p.principaliPresenti > 0)
    .sort(confronta);
}

const prenota = (prenotati, proposta) => proposta?.usa.forEach(a => prenotati.add(a.id));

/**
 * Valuta i pasti già decisi (es. salvati nel piano) applicando le
 * prenotazioni: prima quelli fissati, poi gli altri in ordine di tempo.
 *
 * @param assegnazioni [{ chiave?, data, pasto?, ricettaId, fissato }]  (pasti non ancora fatti)
 * @returns {{ valutazioni: Map<chiave, proposta|null>, prenotati: Set<idAlimento> }}
 *   null se la ricetta non esiste più nel ricettario
 */
export function valutaPiano(frigo, assegnazioni, { ricette = RICETTE } = {}) {
  const perId = new Map(ricette.map(r => [r.id, r]));
  const ordinate = [...assegnazioni].sort((x, y) => (Number(!!y.fissato) - Number(!!x.fissato)) || ordinePasti(x, y));
  const prenotati = new Set();
  const valutazioni = new Map();
  for (const a of ordinate) {
    const ricetta = perId.get(a.ricettaId);
    if (!ricetta) { valutazioni.set(chiaveDi(a), null); continue; }
    const p = valuta(ricetta, frigo.filter(x => !prenotati.has(x.id)), { oggi: dataDaIso(a.data) });
    prenota(prenotati, p);
    valutazioni.set(chiaveDi(a), p);
  }
  return { valutazioni, prenotati };
}

/**
 * Piano greedy, pasto per pasto (in ordine di tempo).
 *
 * @param pasti             [{ chiave, data, pasto }] da pianificare
 * @param opzioni.fissati   { chiave: ricettaId } scelti dall'utente: si
 *                          rispettano e prenotano i loro alimenti per primi
 * @param opzioni.esclusi   ricette da non usare (es. già cucinate questa settimana)
 * @returns { chiave: proposta | null }  null = niente di sensato da proporre
 */
export function pianificaPasti(frigo, pasti, opzioni = {}) {
  const { fissati = {}, esclusi = [] } = opzioni;
  const assegnati = pasti.filter(p => fissati[p.chiave]).map(p => ({ ...p, ricettaId: fissati[p.chiave], fissato: true }));
  const { valutazioni, prenotati } = valutaPiano(frigo, assegnati, opzioni);
  const usate = new Set([...esclusi, ...assegnati.map(a => a.ricettaId)]);

  const piano = {};
  for (const p of [...pasti].sort(ordinePasti)) {
    if (fissati[p.chiave]) { piano[p.chiave] = valutazioni.get(p.chiave); continue; }
    const scelta = proposteDelPasto(frigo, p.data, prenotati, usate, { ...opzioni, esclusi: [] })[0] ?? null;
    if (scelta) { prenota(prenotati, scelta); usate.add(scelta.ricetta.id); }
    piano[p.chiave] = scelta;
  }
  return piano;
}

/**
 * Come pianificaPasti, un pasto al giorno: `giorni` sono date "YYYY-MM-DD",
 * `fissati` e il risultato sono indicizzati per data.
 */
export function pianifica(frigo, giorni, opzioni = {}) {
  return pianificaPasti(frigo, giorni.map(d => ({ chiave: d, data: d, pasto: "cena" })), opzioni);
}

/**
 * "Cambia": la proposta successiva per un pasto del piano, tenendo conto
 * degli alimenti prenotati dagli altri pasti e senza ripetere ricette.
 *
 * @param assegnazioni [{ chiave?, data, pasto?, ricettaId, fissato, fatto }] tutto il piano
 * @param chiave       il pasto da cambiare (la data, se il piano è per giorni)
 * @returns la nuova proposta, o null se non c'è un'alternativa
 */
export function cambia(frigo, assegnazioni, chiave, opzioni = {}) {
  const questo = assegnazioni.find(a => chiaveDi(a) === chiave);
  const altre = assegnazioni.filter(a => chiaveDi(a) !== chiave);
  const { prenotati } = valutaPiano(frigo, altre.filter(a => !a.fatto), opzioni);
  const usate = new Set(altre.map(a => a.ricettaId));
  const data = questo?.data ?? chiave;
  const candidate = proposteDelPasto(frigo, data, prenotati, usate, opzioni);
  const i = candidate.findIndex(p => p.ricetta.id === questo?.ricettaId);
  const prossima = candidate[(i + 1) % Math.max(candidate.length, 1)];
  return prossima && prossima.ricetta.id !== questo?.ricettaId ? prossima : null;
}
