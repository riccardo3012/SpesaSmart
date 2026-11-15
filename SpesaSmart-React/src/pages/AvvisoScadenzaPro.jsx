import { useState, useEffect } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import { idUtenteCorrente } from "../utils/usePersistedState";

/**
 * Avviso che l'abbonamento sta per scadere.
 *
 * Compare quando mancano 30 o 7 giorni. Una volta chiuso non torna più
 * per quella soglia: ricordarlo a ogni apertura dell'app sarebbe
 * fastidioso e otterrebbe l'effetto opposto.
 *
 * L'utente riceve anche un'email agli stessi intervalli, quindi il
 * pop-up è un promemoria, non l'unico canale.
 */
export default function AvvisoScadenzaPro({ utente, onRinnova }) {
  const { t } = useLingua();
  const [visibile, setVisibile] = useState(false);
  const [soglia, setSoglia] = useState(null);

  useBloccoScroll(visibile);

  useEffect(() => {
    if (!utente || !utente.proAttivo) return;

    const giorni = utente.giorniAllaScadenzaPro;
    if (giorni < 0) return;              // abbonamento senza scadenza

    // Soglia raggiunta: 7 giorni ha la precedenza su 30
    const sogliaAttuale = giorni <= 7 ? 7 : giorni <= 30 ? 30 : null;
    if (sogliaAttuale === null) return;

    // Già mostrato per questa soglia? La chiave è legata all'utente,
    // così due account sullo stesso dispositivo non si influenzano.
    const chiave = `ss_avviso_pro__u${idUtenteCorrente()}`;
    let giaVisto = null;
    try { giaVisto = localStorage.getItem(chiave); } catch {}

    if (giaVisto !== String(sogliaAttuale)) {
      setSoglia(sogliaAttuale);
      setVisibile(true);
    }
  }, [utente]);

  const chiudi = () => {
    try {
      localStorage.setItem(`ss_avviso_pro__u${idUtenteCorrente()}`, String(soglia));
    } catch {}
    setVisibile(false);
  };

  if (!visibile || !utente) return null;

  const giorni = utente.giorniAllaScadenzaPro;
  const urgente = soglia === 7;

  return (
    <div className="conferma-backdrop" onClick={chiudi}>
      <div
        className={`conferma-modal avviso-pro ${urgente ? "urgente" : ""}`}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t("pro_scadenza_titolo")}
      >
        <div className="conferma-icon" aria-hidden="true">{urgente ? "⏳" : "📅"}</div>

        <h3 className="conferma-titolo">{t("pro_scadenza_titolo")}</h3>

        <p className="conferma-testo">
          {giorni <= 1
            ? t("pro_scade_domani")
            : `${t("pro_scade_tra")} ${giorni} ${t("giorni")}.`}
        </p>

        <div className="avviso-pro-cosa">
          <div className="avviso-pro-titolo">{t("pro_cosa_perdi")}</div>
          <ul className="avviso-pro-lista">
            <li>{t("pro_perdi_piano")}</li>
            <li>{t("pro_perdi_ads")}</li>
          </ul>
          <p className="avviso-pro-rassicura">{t("pro_dati_restano")}</p>
        </div>

        <div className="conferma-azioni" style={{ marginTop: 16 }}>
          <button className="conferma-btn-annulla" onClick={chiudi}>
            {t("pro_ricordamelo")}
          </button>
          <button
            className="conferma-btn-conferma"
            style={{ background: "var(--green)" }}
            onClick={() => { chiudi(); onRinnova?.(); }}
          >
            {t("pro_rinnova")}
          </button>
        </div>
      </div>
    </div>
  );
}
