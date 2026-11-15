import { statoScadenza, testoScadenza } from "../utils/helpers";
import { useLingua } from "../utils/i18n.jsx";

/**
 * Elenco degli alimenti del frigo che stanno per scadere.
 *
 * Sono avvisi interni all'applicazione: compaiono aprendo questa
 * schermata, non arrivano come notifiche sul dispositivo.
 */
export default function NotificheScadenze({ frigoProdotti, onBack }) {
  const { t } = useLingua();

  const alerts = frigoProdotti
    .map(p => ({ ...p, stato: statoScadenza(p.scadenza) }))
    .filter(p => p.stato)
    .sort((a, b) => a.stato.giorni - b.stato.giorni);

  /**
   * Classe di urgenza.
   * Si basa sul tipo restituito da statoScadenza, non sul testo: quello
   * cambia con la lingua, e confrontarlo avrebbe funzionato solo in
   * italiano.
   */
  const classeUrgenza = (stato) => {
    if (stato.tipo === "scaduto") return "urgente";
    if (stato.tipo === "oggi" || stato.tipo === "imminente") return "attenzione";
    return "ok";
  };

  return (
    <div className="notif-page">
      <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("torna_home")}</button>

      <h1><span aria-hidden="true">🔔</span> {t("scadenze_titolo")}</h1>
      <p className="notif-sub">{t("scadenze_sottotitolo")}</p>

      {alerts.length === 0 ? (
        <div className="notif-empty">
          <div style={{ fontSize: 52, marginBottom: 12 }} aria-hidden="true">✅</div>
          <p>{t("scadenze_tutto_ok")}<br />{t("scadenze_nessuna")}</p>
        </div>
      ) : (
        <ul className="notif-lista">
          {alerts.map(p => (
            <li key={p.id} className={`notif-item ${classeUrgenza(p.stato)}`}>
              <span className="notif-icon" aria-hidden="true">{p.emoji ?? "🫙"}</span>
              <div className="notif-corpo">
                <div className="notif-titolo">{p.nome}</div>
                <div className="notif-testo">
                  {p.quantita ? `${t("quantita")}: ${p.quantita}` : ""}
                  {p.tipo ? ` · ${p.tipo}` : ""}
                </div>
                <span
                  className="notif-badge"
                  style={{ color: p.stato.color, background: p.stato.bg }}
                >
                  {testoScadenza(p.stato, t)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/*
        Precisazione voluta: questi avvisi si vedono solo aprendo l'app.
        Senza, l'utente potrebbe contare su una notifica che non arriverà.
      */}
      <p className="notif-nota"><span aria-hidden="true">💡</span> {t("scadenze_nota_interne")}</p>
    </div>
  );
}
