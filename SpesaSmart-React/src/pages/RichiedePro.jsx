import { useLingua } from "../utils/i18n.jsx";

/**
 * Schermata mostrata quando si apre una sezione riservata agli
 * abbonati senza avere un abbonamento attivo.
 *
 * Il tono è volutamente non punitivo: chi arriva qui probabilmente
 * ha già usato la funzione in passato, e il messaggio importante è
 * che i suoi dati sono ancora tutti lì.
 */
export default function RichiedePro({ onBack, onVaiProfilo }) {
  const { t } = useLingua();

  return (
    <div className="page">
      <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("indietro")}</button>

      <div className="richiede-pro">
        <span className="richiede-pro-icona" aria-hidden="true">📅</span>

        <h1 className="richiede-pro-titolo">{t("pro_richiesto_titolo")}</h1>
        <p className="richiede-pro-testo">{t("pro_richiesto_testo")}</p>

        <div className="richiede-pro-dati">
          <span aria-hidden="true">💾</span> {t("pro_dati_restano")}
        </div>

        <div className="richiede-pro-vantaggi">
          <div className="richiede-pro-vantaggi-titolo">{t("pro_cosa_include")}</div>
          <ul>
            <li>{t("pro_vantaggio_piano")}</li>
            <li>{t("pro_vantaggio_ads")}</li>
            <li>{t("pro_vantaggio_prezzi")}</li>
          </ul>
        </div>

        <div className="richiede-pro-prezzo">
          <span className="richiede-pro-cifra">3,99 €</span>
          <span className="richiede-pro-periodo">{t("pro_allanno")}</span>
        </div>

        <button className="richiede-pro-btn" onClick={onVaiProfilo}>
          {t("pro_attiva")}
        </button>
      </div>
    </div>
  );
}
