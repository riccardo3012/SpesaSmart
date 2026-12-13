import { useState, useEffect } from "react";
import { dataLocale } from "../utils/date";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import {
  apiGetGruppi, apiCreaGruppo, apiEntraGruppo, apiDettaglioGruppo, apiEsciGruppo,
  apiGetListaGruppo, apiAggiungiVoceGruppo, apiTogglePresoGruppo, apiEliminaVoceGruppo,
  apiGetFrigoGruppo, apiAggiungiAlFrigoGruppo, apiSegnalaFinito, apiRimuoviDalFrigoGruppo,
  apiGetAttivita, apiSegnaNotificheViste,
} from "../utils/api";
import { formattaOrario } from "../utils/helpers";

export default function Gruppi({ utente, onBack, gruppoIniziale = null }) {
  const { t } = useLingua();
  const [gruppi, setGruppi] = useState([]);

  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  // id del gruppo aperto; dalla Home si arriva direttamente su quello scelto
  const [gruppoAperto, setGruppoAperto] = useState(gruppoIniziale);

  // Form creazione / ingresso
  const [modoForm, setModoForm] = useState(null); // "crea" | "entra" | null
  const [nomeNuovo, setNomeNuovo] = useState("");
  const [codiceInput, setCodiceInput] = useState("");
  const [inCorso, setInCorso] = useState(false);

  useEffect(() => {
    if (!utente) { setCaricamento(false); return; }
    carica();
  }, [utente]);

  const carica = async () => {
    setCaricamento(true); setErrore("");
    try {
      setGruppi(await apiGetGruppi());
    } catch (e) {
      setErrore(e.message);
    } finally {
      setCaricamento(false);
    }
  };

  const crea = async () => {
    if (!nomeNuovo.trim()) return setErrore(t("gruppi_nome_obbligatorio"));
    setInCorso(true); setErrore("");
    try {
      const g = await apiCreaGruppo(nomeNuovo.trim());
      setGruppi(prev => [g, ...prev]);
      setNomeNuovo(""); setModoForm(null);
    } catch (e) {
      setErrore(e.message);
    } finally {
      setInCorso(false);
    }
  };

  const entra = async () => {
    if (!codiceInput.trim()) return setErrore(t("gruppi_codice_obbligatorio"));
    setInCorso(true); setErrore("");
    try {
      const g = await apiEntraGruppo(codiceInput.trim().toUpperCase());
      setGruppi(prev => [g, ...prev]);
      setCodiceInput(""); setModoForm(null);
    } catch (e) {
      setErrore(e.message);
    } finally {
      setInCorso(false);
    }
  };

  // Non loggato
  if (!utente) {
    return (
      <div className="gruppi-page">
        <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
        <h1><span aria-hidden="true">👥</span> {t("gruppi")}</h1>
        <div className="gruppi-login-invito">
          <span className="gruppi-login-emoji" aria-hidden="true">🔒</span>
          <p>{t("gruppi_accedi")}</p>
        </div>
      </div>
    );
  }

  // Dettaglio di un gruppo aperto
  if (gruppoAperto) {
    return (
      <DettaglioGruppo
        gruppoId={gruppoAperto}
        utente={utente}
        onBack={() => { setGruppoAperto(null); carica(); }}
      />
    );
  }

  return (
    <div className="gruppi-page">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <h1><span aria-hidden="true">👥</span> {t("gruppi")}</h1>
      <p className="gruppi-sub">{t("gruppi_sottotitolo")}</p>

      {errore && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {errore}</div>}

      {/* Bottoni azione */}
      {!modoForm && (
        <div className="gruppi-azioni">
          <button className="gruppi-btn-crea" onClick={() => { setModoForm("crea"); setErrore(""); }}><span aria-hidden="true">➕</span> {t("gruppi_crea")}
          </button>
          <button className="gruppi-btn-entra" onClick={() => { setModoForm("entra"); setErrore(""); }}><span aria-hidden="true">🔑</span> {t("gruppi_entra")}
          </button>
        </div>
      )}

      {/* Form creazione */}
      {modoForm === "crea" && (
        <div className="gruppi-form">
          <h3 className="gruppi-form-title"><span aria-hidden="true">➕</span> {t("gruppi_nuovo")}</h3>
          <label className="gruppi-label">{t("gruppi_nome")}</label>
          <input className="auth-input" type="text" maxLength={100} placeholder={t("gruppi_nome_ph")}
                 value={nomeNuovo} onChange={e => setNomeNuovo(e.target.value)}
                 onKeyDown={e => e.key === "Enter" && crea()} autoFocus />
          <div className="gruppi-form-azioni">
            <button className="gruppi-salva" onClick={crea} disabled={inCorso}>
              {inCorso ? <span className="auth-spinner" /> : <><span aria-hidden="true">✅</span> {t("gruppi_crea")}</>}
            </button>
            <button className="gruppi-annulla" onClick={() => { setModoForm(null); setNomeNuovo(""); }}>{t("annulla")}</button>
          </div>
        </div>
      )}

      {/* Form ingresso con codice */}
      {modoForm === "entra" && (
        <div className="gruppi-form">
          <h3 className="gruppi-form-title"><span aria-hidden="true">🔑</span> {t("gruppi_entra_titolo")}</h3>
          <label className="gruppi-label">{t("gruppi_codice")}</label>
          <input className="auth-input gruppi-codice-input" type="text" maxLength={20}
                 placeholder="XXXX-XXXX" value={codiceInput}
                 onChange={e => setCodiceInput(e.target.value.toUpperCase())}
                 onKeyDown={e => e.key === "Enter" && entra()} autoFocus />
          <span className="gruppi-hint">{t("gruppi_codice_hint")}</span>
          <div className="gruppi-form-azioni">
            <button className="gruppi-salva" onClick={entra} disabled={inCorso}>
              {inCorso ? <span className="auth-spinner" /> : <><span aria-hidden="true">✅</span> {t("gruppi_entra")}</>}
            </button>
            <button className="gruppi-annulla" onClick={() => { setModoForm(null); setCodiceInput(""); }}>{t("annulla")}</button>
          </div>
        </div>
      )}

      {/* Lista gruppi */}
      {caricamento ? (
        <div className="gruppi-caricamento"><span className="auth-spinner" /> {t("caricamento")}</div>
      ) : gruppi.length === 0 && !modoForm ? (
        <div className="gruppi-vuoto">
          <span className="gruppi-vuoto-emoji" aria-hidden="true">👥</span>
          <p>{t("gruppi_vuoto")}</p>
        </div>
      ) : (
        <div className="gruppi-lista">
          {gruppi.map(g => (
            <button key={g.id} className="gruppo-card" onClick={() => setGruppoAperto(g.id)}>
              <div className="gruppo-card-icona" aria-hidden="true">👥</div>
              <div className="gruppo-card-info">
                <span className="gruppo-card-nome">{g.nome}</span>
                <span className="gruppo-card-membri">{g.numeroMembri} {g.numeroMembri === 1 ? t("membro") : t("membri")}</span>
              </div>
              {g.novita > 0 && <span className="gruppo-card-novita">{g.novita}</span>}
              <span className="gruppo-card-freccia">›</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  DETTAGLIO GRUPPO — membri + lista condivisa
// ═══════════════════════════════════════════════════════════════
function DettaglioGruppo({ gruppoId, utente, onBack }) {
  const { t } = useLingua();
  const [gruppo, setGruppo] = useState(null);
  const [lista, setLista] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [nuovoProdotto, setNuovoProdotto] = useState("");
  const [quantita, setQuantita] = useState("");
  const [codiceCopiato, setCodiceCopiato] = useState(false);
  const [confermaEsci, setConfermaEsci] = useState(false);
  const [daRimuovere, setDaRimuovere] = useState(null);
  const [tab, setTab] = useState("lista"); // "lista" | "frigo" | "notifiche" | "membri"

  // Blocca lo scorrimento della pagina quando un pannello è aperto
  useBloccoScroll(daRimuovere || confermaEsci);
  const [frigo, setFrigo] = useState([]);
  const [attivita, setAttivita] = useState([]);
  const [nuovoFrigo, setNuovoFrigo] = useState("");
  const [scadenzaFrigo, setScadenzaFrigo] = useState("");

  useEffect(() => { carica(); }, [gruppoId]);

  const carica = async () => {
    setCaricamento(true); setErrore("");
    try {
      const [g, l, f, a] = await Promise.all([
        apiDettaglioGruppo(gruppoId),
        apiGetListaGruppo(gruppoId),
        apiGetFrigoGruppo(gruppoId),
        apiGetAttivita(gruppoId),
      ]);
      setGruppo(g); setLista(l); setFrigo(f); setAttivita(a);
    } catch (e) {
      setErrore(e.message);
    } finally {
      setCaricamento(false);
    }
  };

  const aggiungi = async () => {
    const nome = nuovoProdotto.trim();
    if (!nome) return;
    try {
      const v = await apiAggiungiVoceGruppo(gruppoId, { nome, emoji: "🛒", quantita: quantita.trim() });
      setLista(prev => [...prev, v]);
      setNuovoProdotto(""); setQuantita("");
    } catch (e) {
      setErrore(e.message);
    }
  };

  const toggle = async (voceId) => {
    try {
      const v = await apiTogglePresoGruppo(gruppoId, voceId);
      setLista(prev => prev.map(x => x.id === voceId ? v : x));
    } catch (e) {
      setErrore(e.message);
    }
  };

  const rimuovi = async () => {
    if (!daRimuovere) return;
    try {
      await apiEliminaVoceGruppo(gruppoId, daRimuovere.id);
      setLista(prev => prev.filter(x => x.id !== daRimuovere.id));
    } catch (e) {
      setErrore(e.message);
    } finally {
      setDaRimuovere(null);
    }
  };

  // ── Frigo condiviso ──
  const aggiungiFrigo = async () => {
    const nome = nuovoFrigo.trim();
    if (!nome) return;
    try {
      const v = await apiAggiungiAlFrigoGruppo(gruppoId, {
        nome, emoji: "🍽️", ripiano: 0, scadenza: scadenzaFrigo || null,
      });
      setFrigo(prev => [...prev, v]);
      setNuovoFrigo(""); setScadenzaFrigo("");
    } catch (e) { setErrore(e.message); }
  };

  const segnalaFinito = async (voceId) => {
    try {
      const v = await apiSegnalaFinito(gruppoId, voceId);
      setFrigo(prev => prev.map(x => x.id === voceId ? v : x));
      // Se è finito, proponi di aggiungerlo alla lista
      if (v.finito && !lista.some(l => l.nome.toLowerCase() === v.nome.toLowerCase())) {
        const nuova = await apiAggiungiVoceGruppo(gruppoId, { nome: v.nome, emoji: v.emoji, quantita: "" });
        setLista(prev => [...prev, nuova]);
      }
      setAttivita(await apiGetAttivita(gruppoId));
    } catch (e) { setErrore(e.message); }
  };

  const rimuoviDalFrigo = async (voceId) => {
    try {
      await apiRimuoviDalFrigoGruppo(gruppoId, voceId);
      setFrigo(prev => prev.filter(x => x.id !== voceId));
    } catch (e) { setErrore(e.message); }
  };

  // ── Notifiche ──
  const apriNotifiche = async () => {
    setTab("notifiche");
    try { await apiSegnaNotificheViste(gruppoId); } catch {}
  };

  const esci = async () => {
    try {
      await apiEsciGruppo(gruppoId);
      onBack();
    } catch (e) {
      setErrore(e.message);
      setConfermaEsci(false);
    }
  };

  const copiaCodice = () => {
    if (!gruppo) return;
    navigator.clipboard?.writeText(gruppo.codiceInvito).then(() => {
      setCodiceCopiato(true);
      setTimeout(() => setCodiceCopiato(false), 2000);
    }).catch(() => {});
  };

  if (caricamento) {
    return (
      <div className="gruppi-page">
        <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("gruppi")}</button>
        <div className="gruppi-caricamento"><span className="auth-spinner" /> {t("caricamento")}</div>
      </div>
    );
  }

  if (!gruppo) {
    return (
      <div className="gruppi-page">
        <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("gruppi")}</button>
        {errore && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {errore}</div>}
      </div>
    );
  }

  const presi = lista.filter(v => v.preso).length;

  return (
    <div className="gruppi-page">
      <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("gruppi")}</button>

      <div className="gruppo-header">
        <h1 className="gruppo-titolo"><span aria-hidden="true">👥</span> {gruppo.nome}</h1>
        <span className="gruppo-membri-count">{gruppo.numeroMembri} {gruppo.numeroMembri === 1 ? t("membro") : t("membri")}</span>
      </div>

      {/* Codice invito da condividere */}
      <div className="gruppo-codice-box">
        <div className="gruppo-codice-label"><span aria-hidden="true">🔑</span> {t("gruppi_codice_condividi")}</div>
        <div className="gruppo-codice-riga">
          <span className="gruppo-codice-valore">{gruppo.codiceInvito}</span>
          <button className="gruppo-codice-copia" onClick={copiaCodice}>
            <span aria-hidden="true">{codiceCopiato ? "✅" : "📋"}</span> {codiceCopiato ? t("copiato") : t("copia")}
          </button>
        </div>
      </div>

      {errore && <div className="auth-errore"><span aria-hidden="true">⚠️</span> {errore}</div>}

      {/* Tab lista / membri */}
      <div className="gruppo-tabs gruppo-tabs--4">
        <button className={`gruppo-tab ${tab === "lista" ? "active" : ""}`} onClick={() => setTab("lista")}><span aria-hidden="true">🛒</span> {lista.length > 0 ? `${presi}/${lista.length}` : t("lista_spesa")}
        </button>
        <button className={`gruppo-tab ${tab === "frigo" ? "active" : ""}`} onClick={() => setTab("frigo")}><span aria-hidden="true">🧊</span> {t("frigo_gruppo")}
        </button>
        <button className={`gruppo-tab ${tab === "notifiche" ? "active" : ""}`} onClick={apriNotifiche}><span aria-hidden="true">🔔</span> {t("notifiche")}
        </button>
        <button className={`gruppo-tab ${tab === "membri" ? "active" : ""}`} onClick={() => setTab("membri")}><span aria-hidden="true">👤</span> {t("membri")}
        </button>
      </div>

      {tab === "lista" ? (
        <>
          {/* Aggiungi prodotto */}
          <div className="gruppo-aggiungi">
            <input className="gruppo-input-nome" type="text" maxLength={150}
                   placeholder={t("gruppi_prodotto_ph")} value={nuovoProdotto}
                   onChange={e => setNuovoProdotto(e.target.value)}
                   onKeyDown={e => e.key === "Enter" && aggiungi()} />
            <input className="gruppo-input-qta" type="text" maxLength={50}
                   placeholder={t("gruppi_qta_ph")} value={quantita}
                   onChange={e => setQuantita(e.target.value)}
                   onKeyDown={e => e.key === "Enter" && aggiungi()} />
            <button className="gruppo-add-btn" onClick={aggiungi} aria-label={t("aggiungi")}>
              <span aria-hidden="true">+</span>
            </button>
          </div>

          {/* Lista condivisa */}
          {lista.length === 0 ? (
            <div className="gruppi-vuoto">
              <span className="gruppi-vuoto-emoji" aria-hidden="true">🛒</span>
              <p>{t("gruppi_lista_vuota")}</p>
            </div>
          ) : (
            <ul className="gruppo-lista">
              {lista.map(v => (
                <li key={v.id} className={`gruppo-voce ${v.preso ? "presa" : ""}`}>
                  <button
                    className="gruppo-voce-check"
                    onClick={() => toggle(v.id)}
                    role="checkbox"
                    aria-checked={v.preso}
                    aria-label={`${v.nome}${v.preso ? ", " + t("gia_preso") : ""}`}
                  >
                    <span aria-hidden="true">{v.preso ? "✅" : "⬜"}</span>
                  </button>
                  <div className="gruppo-voce-info" onClick={() => toggle(v.id)}>
                    <span className="gruppo-voce-nome">{v.nome}</span>
                    <span className="gruppo-voce-meta">
                      {v.quantita && <span className="gruppo-voce-qta">{v.quantita} · </span>}
                      {t("aggiunto_da")} {v.aggiuntoDaId === utente.id ? t("te") : v.aggiuntoDaNome}
                    </span>
                  </div>
                  <button className="gruppo-voce-remove" onClick={() => setDaRimuovere(v)} aria-label={`${t("elimina")}: ${v.nome}`}>
                      <span aria-hidden="true">✕</span>
                    </button>
                </li>
              ))}
            </ul>
          )}

          <button className="gruppo-aggiorna" onClick={carica}><span aria-hidden="true">🔄</span> {t("aggiorna")}</button>
          <p className="gruppo-nota-sync">{t("gruppi_nota_sync")}</p>
        </>
      ) : tab === "frigo" ? (
        <>
          {/* Aggiungi al frigo condiviso */}
          <div className="gruppo-aggiungi">
            <input className="gruppo-input-nome" type="text" maxLength={150}
                   placeholder={t("frigo_aggiungi_ph")} value={nuovoFrigo}
                   onChange={e => setNuovoFrigo(e.target.value)}
                   onKeyDown={e => e.key === "Enter" && aggiungiFrigo()} />
            <input className="gruppo-input-data" type="date" value={scadenzaFrigo}
                   onChange={e => setScadenzaFrigo(e.target.value)} title={t("frigo_scadenza")} />
            <button className="gruppo-add-btn" onClick={aggiungiFrigo} aria-label={t("aggiungi")}>
              <span aria-hidden="true">+</span>
            </button>
          </div>

          {frigo.length === 0 ? (
            <div className="gruppi-vuoto">
              <span className="gruppi-vuoto-emoji" aria-hidden="true">🧊</span>
              <p>{t("frigo_gruppo_vuoto")}</p>
            </div>
          ) : (
            <ul className="gruppo-frigo-lista">
              {frigo.map(v => (
                <li key={v.id} className={`gruppo-frigo-voce ${v.finito ? "finito" : ""}`}>
                  <span className="gruppo-frigo-emoji">{v.emoji}</span>
                  <div className="gruppo-frigo-info">
                    <span className="gruppo-frigo-nome">{v.nome}</span>
                    <span className="gruppo-frigo-meta">
                      {v.scadenza && <span><span aria-hidden="true">📅</span> {(dataLocale(v.scadenza) ?? new Date(v.scadenza)).toLocaleDateString("it-IT")} · </span>}
                      {v.aggiuntoDaId === utente.id ? t("te") : v.aggiuntoDaNome}
                    </span>
                  </div>
                  <button
                    className={`gruppo-frigo-finito ${v.finito ? "attivo" : ""}`}
                    onClick={() => segnalaFinito(v.id)}
                    title={t("segnala_finito")}
                  >
                    <span aria-hidden="true">{v.finito ? "🔴" : "⚪"}</span>
                  </button>
                  <button className="gruppo-voce-remove" onClick={() => rimuoviDalFrigo(v.id)} aria-label={`${t("elimina")}: ${v.nome}`}>
                    <span aria-hidden="true">✕</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="gruppo-nota-sync"><span aria-hidden="true">💡</span> {t("frigo_finito_hint")}</p>
        </>
      ) : tab === "notifiche" ? (
        <>
          {attivita.length === 0 ? (
            <div className="gruppi-vuoto">
              <span className="gruppi-vuoto-emoji" aria-hidden="true">🔔</span>
              <p>{t("nessuna_attivita")}</p>
            </div>
          ) : (
            <ul className="gruppo-attivita-lista">
              {attivita.map(a => {
                const icone = {
                  LISTA_AGGIUNTA: "➕", LISTA_PRESA: "✅", LISTA_RIMOSSA: "➖",
                  FRIGO_AGGIUNTO: "🧊", FRIGO_RIMOSSO: "🗑️", FRIGO_FINITO: "🔴",
                  MEMBRO_ENTRATO: "👋", MEMBRO_USCITO: "🚪",
                };
                const chi = a.autoreId === utente.id ? t("te") : a.autoreNome;
                return (
                  <li key={a.id} className="gruppo-attivita">
                    <span className="gruppo-attivita-icona" aria-hidden="true">{icone[a.tipo] || "•"}</span>
                    <div className="gruppo-attivita-testo">
                      <span><strong>{chi}</strong> {t("att_" + a.tipo.toLowerCase())}{a.prodotto ? ` ${a.prodotto}` : ""}</span>
                      <span className="gruppo-attivita-quando">{formattaOrario(a.quando)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <button className="gruppo-aggiorna" onClick={carica}><span aria-hidden="true">🔄</span> {t("aggiorna")}</button>
        </>
      ) : (
        <>
          <ul className="gruppo-membri-lista">
            {(gruppo.membri || []).map(m => (
              <li key={m.id} className="gruppo-membro">
                <span className="gruppo-membro-avatar">{m.nome.charAt(0).toUpperCase()}</span>
                <div className="gruppo-membro-info">
                  <span className="gruppo-membro-nome">
                    {m.nome} {m.id === utente.id && <span className="gruppo-membro-tu">({t("te")})</span>}
                  </span>
                  <span className="gruppo-membro-email">{m.email}</span>
                </div>
                {m.creatore && <span className="gruppo-membro-badge"><span aria-hidden="true">👑</span> {t("creatore")}</span>}
              </li>
            ))}
          </ul>

          <button className="gruppo-esci-btn" onClick={() => setConfermaEsci(true)}><span aria-hidden="true">🚪</span> {t("gruppi_esci")}
          </button>
        </>
      )}

      {/* Conferma rimozione prodotto */}
      {daRimuovere && (
        <div className="conferma-backdrop" onClick={() => setDaRimuovere(null)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🗑️</div>
            <h3 className="conferma-titolo">{t("conferma_rimuovi_titolo")}</h3>
            <p className="conferma-testo">"{daRimuovere.nome}" {t("conferma_rimuovi_testo")}</p>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setDaRimuovere(null)}>{t("annulla")}</button>
              <button className="conferma-btn-conferma" onClick={rimuovi}>{t("conferma_elimina")}</button>
            </div>
          </div>
        </div>
      )}

      {/* Conferma uscita dal gruppo */}
      {confermaEsci && (
        <div className="conferma-backdrop" onClick={() => setConfermaEsci(false)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🚪</div>
            <h3 className="conferma-titolo">{t("gruppi_esci_titolo")}</h3>
            <p className="conferma-testo">{t("gruppi_esci_testo")}</p>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setConfermaEsci(false)}>{t("annulla")}</button>
              <button className="conferma-btn-conferma" onClick={esci}>{t("gruppi_esci")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
