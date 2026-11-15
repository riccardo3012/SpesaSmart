import { useState, useEffect } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { validaEmail } from "../utils/helpers";
import { requisitiPassword, passwordValida } from "../utils/validazione";
import { apiPasswordDimenticata, apiVerificaTokenReset, apiReimpostaPassword } from "../utils/api";

// ═══════════════════════════════════════════════════════════════
//  SCHERMATA 1 — Chiedi il link di recupero
// ═══════════════════════════════════════════════════════════════
export function PasswordDimenticata({ onIndietro }) {
  const { t } = useLingua();
  const [email, setEmail] = useState("");
  const [inviato, setInviato] = useState(false);
  const [errore, setErrore] = useState("");
  const [inCorso, setInCorso] = useState(false);

  const invia = async () => {
    setErrore("");
    if (!validaEmail(email)) return setErrore(t("err_email"));
    setInCorso(true);
    try {
      await apiPasswordDimenticata(email.trim());
      setInviato(true);
    } catch (e) {
      setErrore(e.message);
    } finally {
      setInCorso(false);
    }
  };

  // Schermata di conferma dopo l'invio
  if (inviato) {
    return (
      <div className="auth-wrap">
        <div className="auth-card recupero-conferma">
          <div className="recupero-icona" aria-hidden="true">📬</div>
          <h1 className="auth-title">{t("recupero_inviato_titolo")}</h1>
          <p className="auth-sub">{t("recupero_inviato_testo")}</p>
          <div className="recupero-nota">
            <p>{t("recupero_nota_spam")}</p>
            <p>{t("recupero_nota_scadenza")}</p>
          </div>
          <button className="auth-btn auth-btn-primary" onClick={onIndietro}>
            {t("torna_login")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-logo" aria-hidden="true">🔑</div>
        <h1 className="auth-title">{t("recupero_titolo")}</h1>
        <p className="auth-sub">{t("recupero_sottotitolo")}</p>

        {errore && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {errore}</div>}

        <div className="auth-field">
          <label className="auth-label">{t("email")}</label>
          <input
            className="auth-input"
            type="email"
            placeholder="nome@email.it"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => e.key === "Enter" && invia()}
            autoComplete="email"
            autoFocus
          />
        </div>

        <button className="auth-btn auth-btn-primary" onClick={invia} disabled={inCorso}>
          {inCorso ? <span className="auth-spinner" /> : t("recupero_invia")}
        </button>

        <div className="auth-divider"><span>{t("oppure")}</span></div>

        <button className="auth-btn auth-btn-outline" onClick={onIndietro}>
          {t("torna_login")}
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  SCHERMATA 2 — Imposta la nuova password (dal link dell'email)
// ═══════════════════════════════════════════════════════════════
export function ReimpostaPassword({ token, onFatto }) {
  const { t } = useLingua();
  const [verifica, setVerifica] = useState("attesa"); // attesa | valido | scaduto
  const [pw, setPw] = useState("");
  const [conf, setConf] = useState("");
  const [show, setShow] = useState(false);
  const [errore, setErrore] = useState("");
  const [inCorso, setInCorso] = useState(false);
  const [fatto, setFatto] = useState(false);

  const req = requisitiPassword(pw);

  // Controlla subito se il link è ancora buono
  useEffect(() => {
    let annullato = false;
    apiVerificaTokenReset(token)
      .then(r => { if (!annullato) setVerifica(r.valido ? "valido" : "scaduto"); })
      .catch(() => { if (!annullato) setVerifica("scaduto"); });
    return () => { annullato = true; };
  }, [token]);

  const salva = async () => {
    setErrore("");
    if (!passwordValida(pw)) return setErrore(t("err_pw_requisiti"));
    if (pw !== conf) return setErrore(t("err_pw_diverse"));
    setInCorso(true);
    try {
      await apiReimpostaPassword({ token, nuovaPassword: pw, confermaPassword: conf });
      setFatto(true);
    } catch (e) {
      setErrore(e.message);
    } finally {
      setInCorso(false);
    }
  };

  const ReqItem = ({ ok, label }) => (
    <div className="pw-req-item" style={{ color: ok ? "var(--green-dark)" : "var(--text-muted)" }}>
      <span aria-hidden="true">{ok ? "✅" : "⚪"}</span>
      <span>{label}</span>
      {/* Il simbolo è visivo: lo stato va detto anche a parole */}
      <span className="solo-lettori">{ok ? t("requisito_ok") : t("requisito_ko")}</span>
    </div>
  );

  // Sto ancora verificando il link
  if (verifica === "attesa") {
    return (
      <div className="auth-wrap">
        <div className="auth-card recupero-conferma">
          <span className="auth-spinner" />
          <p className="auth-sub" style={{ marginTop: 14 }}>{t("recupero_verifica")}</p>
        </div>
      </div>
    );
  }

  // Link scaduto o già usato
  if (verifica === "scaduto") {
    return (
      <div className="auth-wrap">
        <div className="auth-card recupero-conferma">
          <div className="recupero-icona" aria-hidden="true">⏰</div>
          <h1 className="auth-title">{t("recupero_scaduto_titolo")}</h1>
          <p className="auth-sub">{t("recupero_scaduto_testo")}</p>
          <button className="auth-btn auth-btn-primary" onClick={onFatto}>
            {t("torna_login")}
          </button>
        </div>
      </div>
    );
  }

  // Password cambiata con successo
  if (fatto) {
    return (
      <div className="auth-wrap">
        <div className="auth-card recupero-conferma">
          <div className="recupero-icona" aria-hidden="true">✅</div>
          <h1 className="auth-title">{t("recupero_fatto_titolo")}</h1>
          <p className="auth-sub">{t("recupero_fatto_testo")}</p>
          <button className="auth-btn auth-btn-primary" onClick={onFatto}>
            {t("vai_al_login")}
          </button>
        </div>
      </div>
    );
  }

  // Modulo per la nuova password
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-logo" aria-hidden="true">🔐</div>
        <h1 className="auth-title">{t("recupero_nuova_titolo")}</h1>
        <p className="auth-sub">{t("recupero_nuova_sottotitolo")}</p>

        {errore && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {errore}</div>}

        <div className="auth-field">
          <label className="auth-label">{t("recupero_nuova_password")}</label>
          <div className="auth-pwd-wrap">
            <input
              className="auth-input"
              type={show ? "text" : "password"}
              placeholder="••••••••"
              value={pw}
              onChange={e => setPw(e.target.value)}
              autoFocus
            />
            <button className="auth-eye" onClick={() => setShow(p => !p)} type="button">
              <span aria-hidden="true"><span aria-hidden="true">{show ? "🙈" : "👁️"}</span></span>
            </button>
          </div>
        </div>

        {pw.length > 0 && (
          <div className="pw-req-box">
            <div className="pw-req-titolo">{t("pw_req_titolo")}</div>
            <ReqItem ok={req.lunghezza} label={t("pw_lunghezza")} />
            <ReqItem ok={req.maiuscola} label={t("pw_maiuscola")} />
            <ReqItem ok={req.minuscola} label={t("pw_minuscola")} />
            <ReqItem ok={req.numero}    label={t("pw_numero")} />
          </div>
        )}

        <div className="auth-field">
          <label className="auth-label">{t("conferma")}</label>
          <input
            className="auth-input"
            type="password"
            placeholder="••••••••"
            value={conf}
            onChange={e => setConf(e.target.value)}
            onKeyDown={e => e.key === "Enter" && salva()}
          />
        </div>

        <button className="auth-btn auth-btn-primary" onClick={salva} disabled={inCorso}>
          {inCorso ? <span className="auth-spinner" /> : t("recupero_salva")}
        </button>
      </div>
    </div>
  );
}
