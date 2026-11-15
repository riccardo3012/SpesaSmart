import { useState } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import PulsanteVocale from "./PulsanteVocale";
import { usePersistedState } from "../utils/usePersistedState";
import {
  puoUsareSpesaSmart, attivaSblocco, minutiSbloccoRimanenti,
  PopupSpiegazione, PopupPro, RigaPrezzi,
} from "./SpesaSmartPrezzi";

export default function ListaSpesa({ lista, setLista, onIniziaSpesa, onBack, onVaiStoria, utente }) {
  const { t } = useLingua();
  const [confermaSvuota, setConfermaSvuota] = useState(false);

  const [daRimuovere, setDaRimuovere] = useState(null);
  // Aggiunta libera: scrivi un prodotto che non è nel catalogo
  const [testoLibero, setTestoLibero] = useState("");
  const [confermaDoppione, setConfermaDoppione] = useState(null);

  // ── Spesa Smart (prezzi condivisi) ──
  const [ssAttivo, setSsAttivo] = useState(false);
  const [citta, setCitta] = usePersistedState("ss_citta", "");
  const [popup, setPopup] = useState(null); // "spiegazione" | "pro" | "citta"
  const [cittaTemp, setCittaTemp] = useState("");

  // Blocca lo scorrimento della pagina quando un pannello è aperto
  useBloccoScroll(confermaSvuota || daRimuovere || confermaDoppione || popup);

  // Aggiunge un prodotto scritto a mano (non dal catalogo)
  const aggiungiLibero = (forza = false) => {
    const nome = testoLibero.trim();
    if (!nome) return;
    // Controllo doppioni esatto, ignorando maiuscole
    const esiste = lista.some(p => p.nome.trim().toLowerCase() === nome.toLowerCase());
    if (esiste && !forza) { setConfermaDoppione(nome); return; }
    setLista(prev => [...prev, { id: "libero-" + Date.now(), nome, emoji: "🛒", libero: true }]);
    setTestoLibero("");
    setConfermaDoppione(null);
  };

  // Aggiunge in blocco i prodotti dettati a voce, saltando i doppioni
  const aggiungiDaVoce = (prodotti) => {
    setLista(prev => {
      const nuovi = prodotti
        .filter(n => !prev.some(p => p.nome.trim().toLowerCase() === n.toLowerCase()))
        .map((n, i) => ({ id: "voce-" + Date.now() + "-" + i, nome: n, emoji: "🛒", libero: true }));
      return [...prev, ...nuovi];
    });
  };

  const rimuoviSingolo = () => {
    if (!daRimuovere) return;
    setLista(prev => prev.filter(x => x.id !== daRimuovere.id));
    setDaRimuovere(null);
  };

  // Gestione dello switch: apre i pop-up nel giusto ordine
  const toggleSpesaSmart = () => {
    if (ssAttivo) { setSsAttivo(false); return; }
    setPopup("spiegazione");
  };

  // Dopo il pop-up 1: verifica il "cancello" PRO
  const dopoSpiegazione = () => {
    if (puoUsareSpesaSmart(utente)) {
      setPopup(citta ? null : "citta");
      if (citta) setSsAttivo(true);
    } else {
      setPopup("pro");
    }
  };

  // Dopo il pop-up 2: sblocca (per ora senza annuncio reale)
  const dopoAnnuncio = () => {
    attivaSblocco();
    setPopup(citta ? null : "citta");
    if (citta) setSsAttivo(true);
  };

  const salvaCitta = () => {
    const c = cittaTemp.trim();
    if (!c) return;
    setCitta(c);
    setCittaTemp("");
    setPopup(null);
    setSsAttivo(true);
  };

  const minutiRimasti = minutiSbloccoRimanenti();
  // Si usa proAttivo e non il ruolo: un abbonamento scaduto conserva il
  // ruolo UTENTE_PRO finché il controllo notturno non lo aggiorna, quindi
  // il ruolo da solo lascerebbe aperto l'accesso a chi non ha più pagato.
  const isPro = utente?.proAttivo === true;

  return (
    <div className="lista-page">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <h1><span aria-hidden="true">📋</span> {t("lista_spesa")}</h1>

      <button className="lista-storia-link" onClick={onVaiStoria}>
        <span aria-hidden="true">📜</span> {t("storia_spesa")} <span aria-hidden="true">→</span>
      </button>

      {/* ── Switch Spesa Smart ── */}
      <div className="ss-switch-box">
        <div className="ss-switch-info">
          <span className="ss-switch-titolo"><span aria-hidden="true">💰</span> {t("ss_titolo")}</span>
          <span className="ss-switch-sub">
            {ssAttivo && citta ? (
              <>
                <span aria-hidden="true">📍</span> {citta}
                {!isPro && minutiRimasti > 0 && ` · ${minutiRimasti} ${t("ss_minuti_rimasti")}`}
              </>
            ) : t("ss_switch_sub")}
          </span>
        </div>
        {/*
          role="switch" con aria-checked: lo screen reader annuncia
          "interruttore, attivato/disattivato" invece di un generico
          "pulsante", che non direbbe se la funzione è accesa o spenta.
        */}
        <button
          className={`ss-switch ${ssAttivo ? "attivo" : ""}`}
          onClick={toggleSpesaSmart}
          role="switch"
          aria-checked={ssAttivo}
          aria-label={t("ss_nome_completo")}
        >
          <span className="ss-switch-pallino" aria-hidden="true" />
        </button>
      </div>

      {/* Cambia città quando attivo */}
      {ssAttivo && citta && (
        <button className="ss-cambia-citta" onClick={() => { setCittaTemp(citta); setPopup("citta"); }}><span aria-hidden="true">🏙️</span> {t("ss_cambia_citta")}
        </button>
      )}

      {/* Aggiunta rapida a mano (unifica la vecchia "Spesa da fare") */}
      <div className="lista-aggiungi-box">
        <input
          className="lista-aggiungi-input"
          type="text"
          maxLength={100}
          placeholder={t("lista_aggiungi_ph")}
          aria-label={t("lista_aggiungi_ph")}
          value={testoLibero}
          onChange={e => setTestoLibero(e.target.value)}
          onKeyDown={e => e.key === "Enter" && aggiungiLibero()}
        />
        <button className="lista-aggiungi-btn" onClick={() => aggiungiLibero()} aria-label={t("aggiungi")}>
          <span aria-hidden="true">+</span>
        </button>
        <PulsanteVocale onConferma={aggiungiDaVoce} titolo={t("voce_detta_lista")} />
      </div>

      {lista.length === 0 ? <p className="empty-msg">{t("lista_vuota")}<br />{t("aggiungi_categorie")}</p> : (
        <>
          <ul className="lista-items">
            {lista.map(p => (
              <li className="lista-item lista-item--con-prezzi" key={p.id}>
                <div className="lista-item-riga">
                  <span className="lista-item-emoji">{p.emoji}</span>
                  <span className="lista-item-nome">{p.nome}</span>
                  <button className="lista-item-remove" onClick={() => setDaRimuovere(p)} aria-label={`${t("elimina")} ${p.nome}`}>
                    <span aria-hidden="true">✕</span>
                  </button>
                </div>
                {/* Riga prezzi sotto il prodotto, se Spesa Smart è attivo */}
                {ssAttivo && citta && (
                  <RigaPrezzi prodottoId={p.id} prodottoNome={p.nome} citta={citta} />
                )}
              </li>
            ))}
          </ul>
          {/* Azioni in fondo: prima si compila la lista, poi si parte */}
          <button className="sp-completa-btn" onClick={onIniziaSpesa}>
            <span aria-hidden="true">🛒</span> {t("inizia_la_spesa")}
          </button>
          <button className="lista-clear-btn" onClick={() => setConfermaSvuota(true)}>{t("svuota_lista")}</button>
        </>
      )}

      {/* ── Pop-up Spesa Smart ── */}
      {popup === "spiegazione" && (
        <PopupSpiegazione onProsegui={dopoSpiegazione} onAnnulla={() => setPopup(null)} />
      )}
      {popup === "pro" && (
        <PopupPro onSblocca={dopoAnnuncio} onAnnulla={() => setPopup(null)} />
      )}
      {popup === "citta" && (
        <div className="conferma-backdrop" onClick={() => setPopup(null)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🏙️</div>
            <h3 className="conferma-titolo">{t("ss_citta_titolo")}</h3>
            <p className="conferma-testo">{t("ss_citta_testo")}</p>
            <input className="auth-input" type="text" maxLength={80} placeholder="Es. Milano"
                   value={cittaTemp} onChange={e => setCittaTemp(e.target.value)}
                   onKeyDown={e => e.key === "Enter" && salvaCitta()} autoFocus />
            <div className="conferma-azioni" style={{ marginTop: 16 }}>
              <button className="conferma-btn-annulla" onClick={() => setPopup(null)}>{t("annulla")}</button>
              <button className="conferma-btn-conferma" style={{ background: "var(--green)" }} onClick={salvaCitta}>
                {t("salva")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conferma rimozione singola */}
      {daRimuovere && (
        <div className="conferma-backdrop" onClick={() => setDaRimuovere(null)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🗑️</div>
            <h3 className="conferma-titolo">{t("conferma_rimuovi_titolo")}</h3>
            <p className="conferma-testo">"{daRimuovere.nome}" {t("conferma_rimuovi_testo")}</p>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setDaRimuovere(null)}>{t("annulla")}</button>
              <button className="conferma-btn-conferma" onClick={rimuoviSingolo}>{t("conferma_elimina")}</button>
            </div>
          </div>
        </div>
      )}

      {/* Conferma svuota lista */}
      {confermaSvuota && (
        <div className="conferma-backdrop" onClick={() => setConfermaSvuota(false)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🗑️</div>
            <h3 className="conferma-titolo">{t("conferma_svuota_titolo")}</h3>
            <p className="conferma-testo">{t("conferma_svuota_testo")}</p>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setConfermaSvuota(false)}>{t("annulla")}</button>
              <button className="conferma-btn-conferma" onClick={() => { setLista([]); setConfermaSvuota(false); }}>{t("conferma_elimina")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
