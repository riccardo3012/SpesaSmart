import { useState, useEffect } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { apiGetPrezzi } from "../utils/api";
import { idUtenteCorrente } from "../utils/usePersistedState";

// Durata dello sblocco temporaneo dopo aver "visto l'annuncio"
const DURATA_SBLOCCO_MS = 10 * 60 * 1000; // 10 minuti

/**
 * La chiave è legata all'utente connesso.
 *
 * Con una chiave unica, due persone che usano lo stesso browser si
 * sarebbero passate lo sblocco a vicenda: chi accede dopo avrebbe
 * trovato attivo lo sblocco guadagnato da qualcun altro.
 */
function chiaveSblocco() {
  return `ss_spesasmart_sblocco__u${idUtenteCorrente()}`;
}

// ── Gestione del "cancello" di accesso ────────────────────────

/** Scadenza dello sblocco temporaneo salvata nel browser. */
export function sbloccoAttivo() {
  try {
    const fino = Number(localStorage.getItem(chiaveSblocco()));
    return fino && Date.now() < fino;
  } catch { return false; }
}

export function minutiSbloccoRimanenti() {
  try {
    const fino = Number(localStorage.getItem(chiaveSblocco()));
    if (!fino) return 0;
    return Math.max(0, Math.ceil((fino - Date.now()) / 60000));
  } catch { return 0; }
}

export function attivaSblocco() {
  try {
    localStorage.setItem(chiaveSblocco(), String(Date.now() + DURATA_SBLOCCO_MS));
  } catch {}
}

/**
 * Verifica se l'utente può usare Spesa Smart adesso.
 * - PRO o ADMIN → sempre
 * - sblocco temporaneo attivo → sì, finché dura
 * - altrimenti → no
 */
export function puoUsareSpesaSmart(utente) {
  // L'abbonamento reale, non il ruolo: vedi nota in ListaSpesa.
  if (utente?.proAttivo === true) return true;
  return sbloccoAttivo();
}

// ═══════════════════════════════════════════════════════════════
//  POP-UP 1 — spiegazione della funzione
// ═══════════════════════════════════════════════════════════════
export function PopupSpiegazione({ onProsegui, onAnnulla }) {
  const { t } = useLingua();
  return (
    <div className="conferma-backdrop" onClick={onAnnulla}>
      <div className="conferma-modal ss-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="conferma-icon" aria-hidden="true">💰</div>
        <h3 className="conferma-titolo">{t("ss_titolo")}</h3>
        <p className="conferma-testo">{t("ss_spiegazione")}</p>
        <ul className="ss-punti">
          <li><span aria-hidden="true">📍</span> {t("ss_punto1")}</li>
          <li><span aria-hidden="true">📊</span> {t("ss_punto2")}</li>
          <li><span aria-hidden="true">🛡️</span> {t("ss_punto3")}</li>
        </ul>
        <div className="conferma-azioni">
          <button className="conferma-btn-annulla" onClick={onAnnulla}>{t("annulla")}</button>
          <button className="conferma-btn-conferma" style={{ background: "var(--green)" }} onClick={onProsegui}>
            {t("ss_prosegui")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  POP-UP 2 — funzione PRO / sblocco con annuncio
// ═══════════════════════════════════════════════════════════════
export function PopupPro({ onSblocca, onAnnulla }) {
  const { t } = useLingua();
  return (
    <div className="conferma-backdrop" onClick={onAnnulla}>
      <div className="conferma-modal ss-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="conferma-icon" aria-hidden="true">⭐</div>
        <h3 className="conferma-titolo">{t("ss_pro_titolo")}</h3>
        <p className="conferma-testo">{t("ss_pro_testo")}</p>
        <div className="ss-pro-box">
          <span className="ss-pro-badge">PRO</span>
          <span className="ss-pro-oppure">{t("oppure")}</span>
        </div>
        <button className="ss-annuncio-btn" onClick={onSblocca}><span aria-hidden="true">📺</span> {t("ss_visualizza_annuncio")}
        </button>
        <p className="ss-annuncio-nota">{t("ss_sblocco_durata")}</p>
        <button className="conferma-btn-annulla ss-btn-full" onClick={onAnnulla}>{t("annulla")}</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  RIGA PREZZI sotto un prodotto della lista
// ═══════════════════════════════════════════════════════════════
export function RigaPrezzi({ prodottoId, prodottoNome, citta }) {
  const { t } = useLingua();
  const [prezzi, setPrezzi] = useState(null);
  const [caricamento, setCaricamento] = useState(true);

  useEffect(() => {
    let annullato = false;
    setCaricamento(true);
    apiGetPrezzi(prodottoId, citta)
      .then(dati => { if (!annullato) setPrezzi(dati); })
      .catch(() => { if (!annullato) setPrezzi([]); })
      .finally(() => { if (!annullato) setCaricamento(false); });
    return () => { annullato = true; };
  }, [prodottoId, citta]);

  if (caricamento) {
    return <div className="ss-riga ss-riga--caricamento"><span aria-hidden="true">⏳</span> {t("ss_ricerca_prezzi")}</div>;
  }

  if (!prezzi || prezzi.length === 0) {
    return <div className="ss-riga ss-riga--vuota"><span aria-hidden="true">📍</span> {citta} · {t("ss_nessun_prezzo")}</div>;
  }

  // Mostra i primi 2 supermercati (già ordinati dal più economico)
  return (
    <div className="ss-riga">
      {/* La chiave include l'unità: lo stesso supermercato compare una
          volta per ogni unità di misura (kg, pezzo, litro), quindi il
          solo identificativo non basterebbe a distinguere le righe. */}
      {prezzi.slice(0, 2).map(p => (
        <div className="ss-prezzo" key={`${p.supermercatoId}-${p.unita || "na"}`}>
          <span className="ss-prezzo-super"><span aria-hidden="true">🏪</span> {p.supermercatoEtichetta}</span>
          <span className="ss-prezzo-valori">
            <span className="ss-prezzo-medio">{t("ss_media")} {p.prezzoMedio?.toFixed(2)}€/{p.unita}</span>
            <span className="ss-prezzo-ultimo">{t("ss_ultimo")} {p.prezzoUltimo?.toFixed(2)}€</span>
          </span>
        </div>
      ))}
    </div>
  );
}
