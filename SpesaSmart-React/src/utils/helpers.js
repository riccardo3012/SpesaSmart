import { giorniAllaScadenza } from "./date.js";

/**
 * Calcola le iniziali da un nome completo
 */
export function iniziali(nome) {
  if (!nome) return "?";
  return nome.trim().split(" ").map(p => p[0].toUpperCase()).slice(0, 2).join("");
}

/**
 * Valida formato email
 */
export function validaEmail(v) {
  // Gli spazi attorno (frequenti con l'autocompletamento del telefono)
  // non rendono l'email sbagliata: si tolgono prima di inviarla.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? "").trim());
}

/**
 * Valida lunghezza password (min 6 caratteri)
 */
export function validaPassword(v) {
  return v.length >= 6;
}

/**
 * Calcola lo stato di scadenza di un prodotto e restituisce
 * etichetta e colori per il badge
 */
export function statoScadenza(dataStr) {
  if (!dataStr) return null;
  // Data locale, come in "Cosa cucino?" (utils/date.js)
  const giorni = giorniAllaScadenza(dataStr);
  if (giorni === null) return null;

  // Si restituiscono dati, non testo già scritto: il testo dipende dalla
  // lingua scelta e va composto da chi lo mostra, usando le traduzioni.
  // Il campo "tipo" identifica la situazione, "giorni" serve alle frasi
  // che contengono un numero.
  if (giorni < 0)   return { tipo: "scaduto",   giorni, color: "#d94040", bg: "#fff0f0" };
  if (giorni === 0) return { tipo: "oggi",      giorni, color: "#c05000", bg: "#fff3e0" };
  if (giorni <= 2)  return { tipo: "imminente", giorni, color: "#c05000", bg: "#fff3e0" };
  if (giorni <= 5)  return { tipo: "vicina",    giorni, color: "#7a6000", bg: "#fffbe0" };
  return              { tipo: "lontana",   giorni, color: "#2d7a2d", bg: "#edfaed" };
}

/**
 * Traduce lo stato di scadenza nella frase da mostrare.
 * @param stato risultato di statoScadenza
 * @param t     funzione di traduzione
 */
export function testoScadenza(stato, t) {
  if (!stato) return "";
  if (stato.tipo === "scaduto") return t("scad_scaduto");
  if (stato.tipo === "oggi")    return t("scad_oggi");
  return stato.giorni === 1
    ? t("scad_domani")
    : `${t("scad_tra")} ${stato.giorni} ${t("scad_giorni")}`;
}

/**
 * Formatta un istante ISO inviato dal server (es. "2026-11-15T10:30:00Z")
 * come "15/11 11:30" nel fuso orario del dispositivo.
 * Se il valore non è una data valida lo restituisce così com'è.
 */
export function formattaOrario(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(undefined, {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}
