import { useState, useEffect } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import { apiGetSessioni, apiDisconnettiSessione, apiDisconnettiAltri } from "../utils/api";

/**
 * Elenco dei dispositivi da cui l'account risulta connesso.
 *
 * Serve a due cose: accorgersi di un accesso che non si riconosce, e
 * chiudere la sessione su un dispositivo prestato, perso o venduto.
 * Disconnettere un dispositivo ha effetto immediato: non aspetta la
 * scadenza naturale del suo token.
 */
export default function Dispositivi({ onBack }) {
  const { t } = useLingua();

  const [sessioni, setSessioni] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [daDisconnettere, setDaDisconnettere] = useState(null);
  const [confermaAltri, setConfermaAltri] = useState(false);
  const [inCorso, setInCorso] = useState(false);

  useBloccoScroll(!!daDisconnettere || confermaAltri);

  const carica = async () => {
    setCaricamento(true); setErrore("");
    try {
      setSessioni(await apiGetSessioni());
    } catch (e) {
      setErrore(e.message);
    } finally {
      setCaricamento(false);
    }
  };

  useEffect(() => { carica(); }, []);

  const disconnetti = async () => {
    if (!daDisconnettere) return;
    setInCorso(true);
    try {
      await apiDisconnettiSessione(daDisconnettere.sessioneId);
      setSessioni(prev => prev.filter(s => s.sessioneId !== daDisconnettere.sessioneId));
      setDaDisconnettere(null);
    } catch (e) {
      setErrore(e.message);
    } finally {
      setInCorso(false);
    }
  };

  const disconnettiAltri = async () => {
    setInCorso(true);
    try {
      await apiDisconnettiAltri();
      setSessioni(prev => prev.filter(s => s.corrente));
      setConfermaAltri(false);
    } catch (e) {
      setErrore(e.message);
    } finally {
      setInCorso(false);
    }
  };

  /**
   * Formatta una data ISO nel fuso orario di chi guarda.
   * Il server invia sempre in UTC: convertire qui garantisce che
   * l'orario mostrato sia quello locale dell'utente.
   */
  const quando = (isoString) => {
    if (!isoString) return "—";
    try {
      return new Date(isoString).toLocaleString(undefined, {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  /** Icona indicativa del tipo di dispositivo. */
  const iconaPer = (descrizione = "") => {
    const d = descrizione.toLowerCase();
    if (d.includes("iphone") || d.includes("android")) return "📱";
    if (d.includes("ipad")) return "📲";
    if (d.includes("mac") || d.includes("windows") || d.includes("linux")) return "💻";
    return "🖥️";
  };

  const altriCollegati = sessioni.filter(s => !s.corrente).length;

  return (
    <div className="page">
      <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("indietro")}</button>

      <h1 className="page-title">
        <span aria-hidden="true">🔐</span> {t("dispositivi_titolo")}
      </h1>
      <p className="page-sub">{t("dispositivi_sottotitolo")}</p>

      {errore && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {errore}</div>}

      {caricamento ? (
        <div className="dispositivi-attesa">
          <span className="auth-spinner" />
          <p>{t("caricamento")}</p>
        </div>
      ) : sessioni.length === 0 ? (
        <div className="gruppi-vuoto">
          <span className="gruppi-vuoto-emoji" aria-hidden="true">🔐</span>
          <p>{t("dispositivi_nessuno")}</p>
        </div>
      ) : (
        <>
          <ul className="dispositivi-lista">
            {sessioni.map(s => (
              <li key={s.sessioneId} className={`dispositivo ${s.corrente ? "corrente" : ""}`}>
                <span className="dispositivo-icona" aria-hidden="true">
                  {iconaPer(s.dispositivo)}
                </span>

                <div className="dispositivo-info">
                  <span className="dispositivo-nome">
                    {s.dispositivo || t("dispositivo_sconosciuto")}
                    {s.corrente && (
                      <span className="dispositivo-badge">{t("dispositivo_questo")}</span>
                    )}
                  </span>
                  <span className="dispositivo-meta">
                    {t("dispositivo_ultimo_uso")}: {quando(s.ultimaAttivita)}
                  </span>
                </div>

                {!s.corrente && (
                  <button
                    className="dispositivo-esci"
                    onClick={() => setDaDisconnettere(s)}
                    aria-label={`${t("dispositivo_disconnetti")}: ${s.dispositivo}`}
                  >
                    <span aria-hidden="true">✕</span>
                  </button>
                )}
              </li>
            ))}
          </ul>

          {altriCollegati > 0 && (
            <button className="dispositivi-esci-tutti" onClick={() => setConfermaAltri(true)}><span aria-hidden="true">🚪</span> {t("dispositivi_esci_altri")} ({altriCollegati})
            </button>
          )}

          <button className="gruppo-aggiorna" onClick={carica}><span aria-hidden="true">🔄</span> {t("aggiorna")}
          </button>

          <p className="dispositivi-nota"><span aria-hidden="true">💡</span> {t("dispositivi_nota")}</p>
        </>
      )}

      {/* Conferma disconnessione singola */}
      {daDisconnettere && (
        <div className="conferma-backdrop" onClick={() => setDaDisconnettere(null)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🚪</div>
            <h3 className="conferma-titolo">{t("dispositivo_disconnetti")}</h3>
            <p className="conferma-testo">
              {t("dispositivo_conferma")} <strong>{daDisconnettere.dispositivo}</strong>?
            </p>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setDaDisconnettere(null)}>
                {t("annulla")}
              </button>
              <button className="conferma-btn-conferma" onClick={disconnetti} disabled={inCorso}>
                {inCorso ? <span className="auth-spinner" /> : t("dispositivo_disconnetti")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conferma disconnessione di tutti gli altri */}
      {confermaAltri && (
        <div className="conferma-backdrop" onClick={() => setConfermaAltri(false)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🚪</div>
            <h3 className="conferma-titolo">{t("dispositivi_esci_altri")}</h3>
            <p className="conferma-testo">{t("dispositivi_esci_altri_conferma")}</p>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setConfermaAltri(false)}>
                {t("annulla")}
              </button>
              <button className="conferma-btn-conferma" onClick={disconnettiAltri} disabled={inCorso}>
                {inCorso ? <span className="auth-spinner" /> : t("conferma")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
