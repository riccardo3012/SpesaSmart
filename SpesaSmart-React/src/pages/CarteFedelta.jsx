import { useState, useEffect, useRef } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import { apiGetCarte, apiAggiungiCarta, apiEliminaCarta } from "../utils/api";
import ScannerCarta from "./ScannerCarta";
import { scansioneDisponibile, contestoSicuro } from "../utils/useScannerBarcode";
import { ridimensionaImmagine } from "../utils/immagini";

// Colori disponibili per personalizzare la carta
const COLORI = ["#2d9653", "#3a7bd5", "#e84040", "#f39c12", "#8e44ad", "#16a085", "#e67e22", "#2c3e50"];

export default function CarteFedelta({ utente, onBack }) {
  const { t } = useLingua();
  const [carte, setCarte] = useState([]);

  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [form, setForm] = useState(false);
  const [daEliminare, setDaEliminare] = useState(null);

  // Blocca lo scorrimento della pagina quando un pannello è aperto
  useBloccoScroll(daEliminare);

  // Campi del form
  const [nome, setNome] = useState("");
  const [codice, setCodice] = useState("");
  const [immagine, setImmagine] = useState(null);
  const [colore, setColore] = useState(COLORI[0]);
  const [salvando, setSalvando] = useState(false);
  const fileRef = useRef();
  const fotocameraRef = useRef();
  const [scannerAperto, setScannerAperto] = useState(false);

  /**
   * Riceve il codice letto dalla fotocamera (o digitato a mano).
   * Se riconosce la catena dal prefisso, precompila anche il negozio.
   */
  const onCodiceLetto = ({ codice, catena }) => {
    setCodice(codice);
    if (catena && !nome.trim()) setNome(catena);
    setErrore("");
  };

  // Carica le carte all'apertura
  useEffect(() => {
    if (!utente) { setCaricamento(false); return; }
    caricaCarte();
  }, [utente]);

  const caricaCarte = async () => {
    setCaricamento(true); setErrore("");
    try {
      const lista = await apiGetCarte();
      setCarte(lista);
    } catch (e) {
      setErrore(e.message);
    } finally {
      setCaricamento(false);
    }
  };

  const onFoto = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) return setErrore(t("carta_solo_immagini"));
    if (f.size > 15 * 1024 * 1024) return setErrore(t("carta_troppo_grande"));

    try {
      // La foto della tessera serve a riconoscerla a colpo d'occhio e a
      // leggerne il codice: 800 pixel bastano e riducono il peso da
      // qualche megabyte a poche decine di kilobyte.
      const ridotta = await ridimensionaImmagine(f, 800, 0.8);
      setImmagine(ridotta);
      setErrore("");
    } catch (err) {
      setErrore(err.message);
    }
  };

  const resetForm = () => {
    setNome(""); setCodice(""); setImmagine(null); setColore(COLORI[0]); setForm(false);
  };

  const salva = async () => {
    setErrore("");
    if (!nome.trim()) return setErrore(t("carta_nome_obbligatorio"));
    setSalvando(true);
    try {
      const nuova = await apiAggiungiCarta({ nome: nome.trim(), codice: codice.trim(), immagine, colore });
      setCarte(prev => [nuova, ...prev]);
      resetForm();
    } catch (e) {
      setErrore(e.message);
    } finally {
      setSalvando(false);
    }
  };

  const elimina = async () => {
    if (!daEliminare) return;
    try {
      await apiEliminaCarta(daEliminare.id);
      setCarte(prev => prev.filter(c => c.id !== daEliminare.id));
    } catch (e) {
      setErrore(e.message);
    } finally {
      setDaEliminare(null);
    }
  };

  // Se non loggato, invita ad accedere
  if (!utente) {
    return (
      <div className="carte-page">
        <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
        <h1><span aria-hidden="true">💳</span> {t("carte_fedelta")}</h1>
        <div className="carte-login-invito">
          <span className="carte-login-emoji" aria-hidden="true">🔒</span>
          <p>{t("carte_accedi")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="carte-page">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <h1><span aria-hidden="true">💳</span> {t("carte_fedelta")}</h1>
      <p className="carte-sub">{t("carte_sottotitolo")}</p>

      {errore && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {errore}</div>}

      {!form && (
        <button className="carte-add-btn" onClick={() => { setForm(true); setErrore(""); }}>
          + {t("carte_aggiungi")}
        </button>
      )}

      {/* Form aggiunta carta */}
      {form && (
        <div className="carte-form">
          <h3 className="carte-form-title"><span aria-hidden="true">➕</span> {t("carte_nuova")}</h3>

          <label className="carte-label">{t("carte_negozio")} *</label>
          <input className="auth-input" type="text" placeholder="Es. Esselunga, Coop…" value={nome} onChange={e => setNome(e.target.value)} maxLength={120} />

          <label className="carte-label">{t("carte_codice")}</label>
          <input className="auth-input" type="text" placeholder={t("carte_codice_ph")} value={codice} onChange={e => setCodice(e.target.value)} maxLength={200} />

          {/* Due modi per aggiungere: FOTO (attivo) e SCAN (predisposto) */}
          <label className="carte-label">{t("carte_immagine")}</label>
          <div className="carte-metodi">
            <button className="carte-metodo-btn" onClick={() => fotocameraRef.current?.click()}><span aria-hidden="true">📷</span> {t("carte_scatta_foto")}
            </button>
            <button className="carte-metodo-btn" onClick={() => fileRef.current?.click()}><span aria-hidden="true">🖼️</span> {t("carte_scegli_foto")}
            </button>
            <button
              className="carte-metodo-btn carte-metodo-scan"
              onClick={() => setScannerAperto(true)}
              title={t("carte_scansiona")}
            ><span aria-hidden="true">📸</span> {t("carte_scansiona")}
              {!(scansioneDisponibile() && contestoSicuro()) && (
                <span className="carte-badge-presto">{t("scan_limitato")}</span>
              )}
            </button>
            {/* capture="environment" apre direttamente la fotocamera posteriore */}
            <input ref={fotocameraRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={onFoto} />
            {/* senza capture si apre la galleria delle immagini */}
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onFoto} />
          </div>

          {immagine && (
            <div className="carte-preview">
              <img src={immagine} alt="" className="carte-preview-img" />
              <button className="carte-preview-remove" aria-label={t("carte_rimuovi_foto")} onClick={() => { setImmagine(null); if (fileRef.current) fileRef.current.value = ""; }}><span aria-hidden="true">✕</span> {t("carte_rimuovi_foto")}</button>
            </div>
          )}

          <label className="carte-label">{t("carte_colore")}</label>
          <div className="carte-colori">
            {COLORI.map(c => (
              <button key={c} className={`carte-colore ${colore === c ? "attivo" : ""}`} style={{ background: c }} onClick={() => setColore(c)} />
            ))}
          </div>

          <div className="carte-form-azioni">
            <button className="carte-salva-btn" onClick={salva} disabled={salvando}>{salvando ? <span className="auth-spinner" /> : <><span aria-hidden="true">✅</span> {t("salva")}</>}</button>
            <button className="carte-annulla-btn" onClick={resetForm}>{t("annulla")}</button>
          </div>
        </div>
      )}

      {/* Lista carte */}
      {caricamento ? (
        <div className="carte-caricamento"><span className="auth-spinner" /> {t("caricamento")}</div>
      ) : carte.length === 0 && !form ? (
        <div className="carte-vuoto">
          <span className="carte-vuoto-emoji" aria-hidden="true">💳</span>
          <p>{t("carte_vuoto")}</p>
        </div>
      ) : (
        <div className="carte-lista">
          {carte.map(c => (
            <div key={c.id} className="carta-item" style={{ "--carta-colore": c.colore || "#2d9653" }}>
              <button className="carta-elimina" onClick={() => setDaEliminare(c)} aria-label={`${t("elimina")}: ${c.nome}`}>
                <span aria-hidden="true">✕</span>
              </button>
              <div className="carta-corpo">
                <div className="carta-chip" />
                <div className="carta-nome">{c.nome}</div>
                {c.codice && <div className="carta-codice">{c.codice}</div>}
                {c.immagine && <img src={c.immagine} alt="" className="carta-mini-foto" />}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Scansione del codice a barre della tessera */}
      <ScannerCarta
        aperto={scannerAperto}
        onChiudi={() => setScannerAperto(false)}
        onCodice={onCodiceLetto}
      />

      {/* Conferma eliminazione */}
      {daEliminare && (
        <div className="conferma-backdrop" onClick={() => setDaEliminare(null)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">💳</div>
            <h3 className="conferma-titolo">{t("carte_elimina_titolo")}</h3>
            <p className="conferma-testo">"{daEliminare.nome}" {t("carte_elimina_testo")}</p>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setDaEliminare(null)}>{t("annulla")}</button>
              <button className="conferma-btn-conferma" onClick={elimina}>{t("conferma_elimina")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
