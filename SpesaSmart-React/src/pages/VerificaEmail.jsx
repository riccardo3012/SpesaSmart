import { useState, useEffect } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { apiVerificaEmail, aggiornaProfiloLocale, getToken } from "../utils/api";

/**
 * Schermata che compare aprendo il collegamento ricevuto per email.
 *
 * Non richiede di essere connessi: chi apre l'email potrebbe farlo da
 * un dispositivo diverso da quello usato per registrarsi.
 */
export default function VerificaEmail({ token, onFatto }) {
  const { t } = useLingua();
  const [stato, setStato] = useState("attesa"); // attesa | riuscita | fallita
  const [messaggio, setMessaggio] = useState("");

  useEffect(() => {
    let annullato = false;

    apiVerificaEmail(token)
      .then(async (r) => {
        if (annullato) return;
        setStato("riuscita");
        setMessaggio(r?.messaggio || t("verifica_ok_testo"));

        // Se l'utente è connesso su questo dispositivo, il profilo salvato
        // contiene ancora emailVerificata = false: senza questo aggiornamento
        // continuerebbe a vedere l'avviso "conferma la tua email" fino al
        // prossimo accesso.
        try {
          if (getToken()) await aggiornaProfiloLocale();
        } catch {
          // Se non riesce, l'utente vedrà il dato aggiornato al prossimo accesso
        }
      })
      .catch((e) => {
        if (annullato) return;
        setStato("fallita");
        setMessaggio(e.message || t("verifica_ko_testo"));
      });

    return () => { annullato = true; };
  }, [token]);

  return (
    <div className="auth-wrap">
      <div className="auth-card recupero-conferma">

        {stato === "attesa" && (
          <>
            <span className="auth-spinner" />
            <p className="auth-sub" style={{ marginTop: 14 }}>{t("verifica_in_corso")}</p>
          </>
        )}

        {stato === "riuscita" && (
          <>
            <div className="recupero-icona" aria-hidden="true">✅</div>
            <h1 className="auth-title">{t("verifica_ok_titolo")}</h1>
            <p className="auth-sub">{messaggio}</p>
            <button className="auth-btn auth-btn-primary" onClick={onFatto}>
              {t("verifica_inizia")}
            </button>
          </>
        )}

        {stato === "fallita" && (
          <>
            <div className="recupero-icona" aria-hidden="true">⏰</div>
            <h1 className="auth-title">{t("verifica_ko_titolo")}</h1>
            <p className="auth-sub">{messaggio}</p>
            <div className="recupero-nota">
              <p>{t("verifica_ko_aiuto")}</p>
            </div>
            <button className="auth-btn auth-btn-primary" onClick={onFatto}>
              {t("verifica_continua")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
