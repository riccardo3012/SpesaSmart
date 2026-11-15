import { useState, useRef, useEffect } from "react";
import { validaEmail, iniziali } from "../utils/helpers";
import { contieneParolacce, requisitiPassword, passwordValida } from "../utils/validazione";
import { useLingua } from "../utils/i18n.jsx";
import { PasswordDimenticata } from "./RecuperoPassword";
import { cancellaDatiLocali } from "../utils/usePersistedState";
import { ridimensionaImmagine } from "../utils/immagini";
import { apiLogin, apiRegistra, apiLogout, apiAggiornaProfilo, apiEsportaDati, apiCancellaAccount, cancellaSessione, apiRinviaVerifica, adattaUtente } from "../utils/api";

export default function Auth({ utente, setUtente, commentiPiaciuti = [], preferiti = [], onBack, vaiAPrivacy, onPrivacyMostrata }) {
  const [vista, setVista] = useState("login");
  const v = utente ? "profilo" : vista;
  if (v === "profilo") return <Profilo utente={utente} setUtente={setUtente} commentiPiaciuti={commentiPiaciuti} preferiti={preferiti} onBack={onBack} vaiAPrivacy={vaiAPrivacy} onPrivacyMostrata={onPrivacyMostrata} />;
  if (v === "registra") return <Registra onRegistrato={u => setUtente(u)} onVaiLogin={() => setVista("login")} onBack={onBack} />;
  if (v === "recupero") return <PasswordDimenticata onIndietro={() => setVista("login")} />;
  return <Login onLoggato={u => setUtente(u)} onVaiRegistra={() => setVista("registra")} onVaiRecupero={() => setVista("recupero")} onBack={onBack} />;
}

// Adatta l'utente del backend al formato usato dal frontend
function Login({ onLoggato, onVaiRegistra, onVaiRecupero, onBack }) {
  const { t } = useLingua();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [load, setLoad] = useState(false);
  const [show, setShow] = useState(false);

  const accedi = async () => {
    setErr("");
    if (!validaEmail(email)) return setErr(t("err_email"));
    if (pw.length < 1) return setErr(t("err_pw_requisiti"));
    setLoad(true);
    try {
      const u = await apiLogin({ email: email.trim(), password: pw });
      onLoggato(adattaUtente(u));
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoad(false);
    }
  };

  return (
    <div className="auth-wrap">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <div className="auth-card">
        <div className="auth-logo" aria-hidden="true">🛒</div><h1 className="auth-title">{t("bentornato")}</h1><p className="auth-sub">{t("accedi_account")}</p>
        {err && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {err}</div>}
        <div className="auth-field"><label className="auth-label">{t("email")}</label><input className="auth-input" type="email" placeholder="nome@email.it" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></div>
        <div className="auth-field"><label className="auth-label">{t("password")}</label><div className="auth-pwd-wrap"><input className="auth-input" type={show ? "text" : "password"} placeholder="••••••••" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === "Enter" && accedi()} /><button className="auth-eye" onClick={() => setShow(p => !p)} type="button"><span aria-hidden="true">{show ? "🙈" : "👁️"}</span></button></div></div>
        <button className="auth-btn auth-btn-primary" onClick={accedi} disabled={load}>{load ? <span className="auth-spinner" /> : t("accedi")}</button>
        <button className="auth-link-recupero" onClick={onVaiRecupero}>{t("password_dimenticata")}</button>
        <div className="auth-divider"><span>{t("oppure")}</span></div>
        <button className="auth-btn auth-btn-outline" onClick={onVaiRegistra}>{t("crea_nuovo")}</button>
      </div>
      <p className="auth-note">{t("dati_sicuri")}</p>
    </div>
  );
}

function Registra({ onRegistrato, onVaiLogin, onBack }) {
  const { t } = useLingua();
  const [nome, setNome] = useState("");
  const [cognome, setCognome] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [conf, setConf] = useState("");
  const [err, setErr] = useState("");
  const [load, setLoad] = useState(false);
  const [show, setShow] = useState(false);

  const req = requisitiPassword(pw);

  const reg = async () => {
    setErr("");
    if (!nome.trim()) return setErr(t("err_nome"));
    if (!cognome.trim()) return setErr(t("err_cognome"));
    if (contieneParolacce(nome) || contieneParolacce(cognome) || contieneParolacce(email)) return setErr(t("err_parolacce"));
    if (!validaEmail(email)) return setErr(t("err_email"));
    if (!passwordValida(pw)) return setErr(t("err_pw_requisiti"));
    if (pw !== conf) return setErr(t("err_pw_diverse"));
    setLoad(true);
    try {
      const u = await apiRegistra({
        nome: nome.trim(),
        cognome: cognome.trim(),
        email: email.trim(),
        password: pw,
        confermaPassword: conf,
      });
      onRegistrato(adattaUtente(u));
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoad(false);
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

  return (
    <div className="auth-wrap">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <div className="auth-card">
        <div className="auth-logo" aria-hidden="true">👋</div><h1 className="auth-title">{t("crea_account")}</h1><p className="auth-sub">{t("registrati_gratis")}</p>
        {err && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {err}</div>}
        <div className="auth-field"><label className="auth-label">{t("nome")}</label><input className="auth-input" type="text" placeholder="Es. Mario" value={nome} onChange={e => setNome(e.target.value)} /></div>
        <div className="auth-field"><label className="auth-label">{t("cognome")}</label><input className="auth-input" type="text" placeholder="Es. Rossi" value={cognome} onChange={e => setCognome(e.target.value)} /></div>
        <div className="auth-field"><label className="auth-label">{t("email")}</label><input className="auth-input" type="email" placeholder="nome@email.it" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div className="auth-field"><label className="auth-label">{t("password")}</label><div className="auth-pwd-wrap"><input className="auth-input" type={show ? "text" : "password"} placeholder="••••••••" value={pw} onChange={e => setPw(e.target.value)} /><button className="auth-eye" onClick={() => setShow(p => !p)} type="button"><span aria-hidden="true">{show ? "🙈" : "👁️"}</span></button></div></div>

        {pw.length > 0 && (
          <div className="pw-req-box">
            <div className="pw-req-titolo">{t("pw_req_titolo")}</div>
            <ReqItem ok={req.lunghezza} label={t("pw_lunghezza")} />
            <ReqItem ok={req.maiuscola} label={t("pw_maiuscola")} />
            <ReqItem ok={req.minuscola} label={t("pw_minuscola")} />
            <ReqItem ok={req.numero}    label={t("pw_numero")} />
          </div>
        )}

        <div className="auth-field"><label className="auth-label">{t("conferma")}</label><input className="auth-input" type="password" placeholder="••••••••" value={conf} onChange={e => setConf(e.target.value)} onKeyDown={e => e.key === "Enter" && reg()} /></div>
        <button className="auth-btn auth-btn-primary" onClick={reg} disabled={load}>{load ? <span className="auth-spinner" /> : t("registrati")}</button>
        <div className="auth-divider"><span>{t("gia_account")}</span></div>
        <button className="auth-btn auth-btn-outline" onClick={onVaiLogin}>{t("accedi")}</button>
      </div>
    </div>
  );
}

function Profilo({ utente, setUtente, commentiPiaciuti = [], preferiti = [], onBack, vaiAPrivacy, onPrivacyMostrata }) {
  const { t } = useLingua();
  const [nome, setNome] = useState(utente.nomeSingolo ?? utente.nome ?? "");
  const [cognome, setCognome] = useState(utente.cognome ?? "");
  const [email, setEmail] = useState(utente.email ?? "");
  const [tel, setTel] = useState(utente.telefono ?? "");
  const [data, setData] = useState(utente.dataNascita ?? "");
  const [avatar, setAvatar] = useState(utente.avatar ?? null);
  const [salvato, setSalvato] = useState(false);
  const [load, setLoad] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef();
  const privacyRef = useRef();

  // Se si arriva dal collegamento "Privacy e dati personali",
  // porta direttamente a quella sezione invece di lasciare
  // l'utente in cima alla pagina del profilo.
  useEffect(() => {
    if (vaiAPrivacy && privacyRef.current) {
      privacyRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      onPrivacyMostrata?.();
    }
  }, [vaiAPrivacy]);

  // GDPR: esportazione ed eliminazione account
  const [esportando, setEsportando] = useState(false);
  const [rinviando, setRinviando] = useState(false);
  const [rinviato, setRinviato] = useState(false);

  const rinviaVerifica = async () => {
    setRinviando(true); setErr("");
    try {
      await apiRinviaVerifica();
      setRinviato(true);
    } catch (e) {
      setErr(e.message);
    } finally {
      setRinviando(false);
    }
  };
  const [mostraCancella, setMostraCancella] = useState(false);
  const [pwdCancella, setPwdCancella] = useState("");
  const [cancellando, setCancellando] = useState(false);

  const esportaDati = async () => {
    setEsportando(true); setErr("");
    try {
      const dati = await apiEsportaDati();
      // Crea un file JSON e avvia il download
      const blob = new Blob([JSON.stringify(dati, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `spesasmart-miei-dati-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(e.message);
    } finally {
      setEsportando(false);
    }
  };

  const cancellaAccount = async () => {
    if (!pwdCancella) return setErr(t("gdpr_password_richiesta"));
    setCancellando(true); setErr("");
    try {
      await apiCancellaAccount(pwdCancella);
      // L'account non esiste più: vanno rimossi anche il token e i dati
      // della sessione, altrimenti il browser resterebbe con credenziali
      // valide per un utente cancellato.
      cancellaDatiLocali();
      cancellaSessione();
      setUtente(null);
      onBack();
    } catch (e) {
      setErr(e.message);
      setCancellando(false);
    }
  };

  const onFile = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!f.type.startsWith("image/")) return setErr(t("err_solo_immagini"));

    // Limite generoso solo per scartare subito i file assurdi: l'immagine
    // viene comunque ridimensionata, quindi la dimensione di partenza
    // conta poco. Prima il frontend accettava fino a 5 MB e il server ne
    // rifiutava già 2, con l'utente che vedeva fallire il salvataggio
    // dopo aver scelto la foto.
    if (f.size > 15 * 1024 * 1024) return setErr(t("err_immagine_enorme"));

    try {
      // Riduce a 400 pixel di lato: più che sufficienti per una foto
      // profilo, e il risultato pesa poche decine di kilobyte invece
      // di alcuni megabyte.
      const ridotta = await ridimensionaImmagine(f, 400, 0.82);
      setAvatar(ridotta);
      setErr("");
    } catch (errore) {
      setErr(errore.message);
    }
  };

  const salva = async () => {
    setErr(""); setSalvato(false);
    if (!nome.trim()) return setErr(t("err_nome"));
    if (contieneParolacce(nome) || contieneParolacce(cognome)) return setErr(t("err_parolacce"));
    if (!validaEmail(email)) return setErr(t("err_email"));
    setLoad(true);
    try {
      const u = await apiAggiornaProfilo({
        nome: nome.trim(),
        cognome: cognome.trim(),
        telefono: tel,
        dataNascita: data || null,
        avatarUrl: avatar,
      });
      setUtente(prev => ({
        ...prev,
        nome: u.nomeCompleto || `${u.nome} ${u.cognome}`.trim(),
        nomeSingolo: u.nome,
        cognome: u.cognome,
        email: u.email,
        telefono: u.telefono || "",
        dataNascita: u.dataNascita || "",
        avatar: u.avatarUrl || avatar,
      }));
      setSalvato(true);
      setTimeout(() => setSalvato(false), 3000);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoad(false);
    }
  };

  const logout = async () => {
    await apiLogout();
    setUtente(null);
    onBack();
  };

  const ini = iniziali(nome);

  return (
    <div className="auth-wrap profilo-wrap">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <div className="profilo-hero">
        <div className="avatar-container">
          {avatar ? <img src={avatar} alt="" className="avatar-img" /> : <div className="avatar-placeholder">{ini}</div>}
          <button className="avatar-edit-btn" onClick={() => fileRef.current?.click()} aria-label={t("carte_scatta_foto")}>
              <span aria-hidden="true">📷</span>
            </button>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onFile} />
        </div>
        <div><p className="profilo-nome-display">{utente.nome}</p><p className="profilo-email-display">{utente.email}</p></div>
        {avatar && <button className="avatar-remove-btn" onClick={() => { setAvatar(null); if (fileRef.current) fileRef.current.value = ""; }}>{t("rimuovi_foto")}</button>}
      </div>

      <div className="profilo-card">
        <h2 className="profilo-section-title">{t("le_tue_info")}</h2>
        {err && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {err}</div>}
        {salvato && <div className="auth-successo">{t("profilo_aggiornato")}</div>}
        <div className="auth-field"><label className="auth-label">{t("nome")}</label><input className="auth-input" type="text" value={nome} onChange={e => setNome(e.target.value)} /></div>
        <div className="auth-field"><label className="auth-label">{t("cognome")}</label><input className="auth-input" type="text" value={cognome} onChange={e => setCognome(e.target.value)} /></div>
        <div className="auth-field"><label className="auth-label">{t("email")}</label><input className="auth-input" type="email" value={email} onChange={e => setEmail(e.target.value)} readOnly style={{ opacity: 0.7 }} /></div>
        <div className="auth-field"><label className="auth-label">{t("telefono")}</label><input className="auth-input" type="tel" placeholder="+39 333 123 4567" value={tel} onChange={e => setTel(e.target.value)} /></div>
        <div className="auth-field"><label className="auth-label">{t("data_nascita")}</label><input className="auth-input" type="date" value={data} onChange={e => setData(e.target.value)} /></div>
        <button className="auth-btn auth-btn-primary" onClick={salva} disabled={load}>{load ? <span className="auth-spinner" /> : t("salva_modifiche")}</button>
      </div>

      {preferiti.length > 0 && (
        <div className="profilo-card">
          <h2 className="profilo-section-title"><span aria-hidden="true">❤️</span> {t("preferiti")} ({preferiti.length})</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {preferiti.map(p => <span key={p.id} style={{ background: "var(--green-light)", border: "2px solid var(--green-mid)", borderRadius: "20px", padding: "4px 10px", fontSize: "13px", fontWeight: 700 }}>{p.emoji} {p.nome}</span>)}
          </div>
        </div>
      )}

      {/* Stato di conferma dell'indirizzo email */}
      {utente && !utente.emailVerificata && (
        <div className="profilo-card verifica-avviso">
          <div className="verifica-avviso-testa">
            <span className="verifica-avviso-icona" aria-hidden="true">✉️</span>
            <div>
              <h2 className="profilo-section-title" style={{ marginBottom: 4 }}>
                {t("verifica_conferma_titolo")}
              </h2>
              <p className="verifica-avviso-testo">{t("verifica_conferma_testo")}</p>
            </div>
          </div>

          {rinviato ? (
            <div className="verifica-inviato"><span aria-hidden="true">✅</span> {t("verifica_rinviato")}</div>
          ) : (
            <button className="verifica-btn" onClick={rinviaVerifica} disabled={rinviando}>
              {rinviando ? <span className="auth-spinner" /> : <><span aria-hidden="true">📨</span> {t("verifica_rinvia")}</>}
            </button>
          )}
        </div>
      )}

      {utente && utente.emailVerificata && (
        <div className="profilo-verificato">
          <span aria-hidden="true">✅</span> {t("verifica_confermata")}
        </div>
      )}

      {/* Privacy e dati personali (GDPR) */}
      <div className="profilo-card" ref={privacyRef}>
        <h2 className="profilo-section-title"><span aria-hidden="true">🔐</span> {t("gdpr_titolo")}</h2>
        <p className="gdpr-desc">{t("gdpr_desc")}</p>

        <button className="gdpr-btn-esporta" onClick={esportaDati} disabled={esportando}>
          {esportando ? <span className="auth-spinner" /> : <><span aria-hidden="true">📥</span> {t("gdpr_scarica")}</>}
        </button>
        <span className="gdpr-hint">{t("gdpr_scarica_hint")}</span>

        <div className="gdpr-separatore" />

        {!mostraCancella ? (
          <button className="gdpr-btn-cancella" onClick={() => { setMostraCancella(true); setErr(""); }}><span aria-hidden="true">🗑️</span> {t("gdpr_elimina_account")}
          </button>
        ) : (
          <div className="gdpr-cancella-box">
            <p className="gdpr-avviso"><span aria-hidden="true">⚠️</span> {t("gdpr_avviso")}</p>
            <ul className="gdpr-lista-effetti">
              <li>{t("gdpr_effetto1")}</li>
              <li>{t("gdpr_effetto2")}</li>
              <li>{t("gdpr_effetto3")}</li>
            </ul>
            <label className="auth-label">{t("gdpr_conferma_password")}</label>
            <input className="auth-input" type="password" value={pwdCancella}
                   onChange={e => setPwdCancella(e.target.value)}
                   placeholder="••••••••" autoComplete="current-password" />
            <div className="gdpr-cancella-azioni">
              <button className="conferma-btn-annulla" onClick={() => { setMostraCancella(false); setPwdCancella(""); }}>
                {t("annulla")}
              </button>
              <button className="conferma-btn-conferma" onClick={cancellaAccount} disabled={cancellando}>
                {cancellando ? <span className="auth-spinner" /> : t("gdpr_elimina_definitivo")}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="profilo-card profilo-danger-zone">
        <h2 className="profilo-section-title">{t("account")}</h2>
        <button className="auth-btn auth-btn-logout" onClick={logout}><span aria-hidden="true">🚪</span> {t("esci")}</button>
      </div>
    </div>
  );
}
