import { useState, useEffect, useRef } from "react";
import { CATEGORIE } from "./data/categorie";
import { iniziali, statoScadenza } from "./utils/helpers";
import { useLingua, LINGUE } from "./utils/i18n.jsx";
import { getUtenteSalvato, adattaUtente } from "./utils/api";
import { giorniAllaScadenza } from "./utils/date";
import { usePersistedState } from "./utils/usePersistedState";
import { useBloccoScroll } from "./utils/useBloccoScroll";
import { useTrappolaFocus } from "./utils/useTrappolaFocus";
import { useTrappolaDialoghi } from "./utils/useTrappolaDialoghi";
import Onboarding from "./pages/Onboarding";
import RicercaGlobale from "./pages/RicercaGlobale";
import Home from "./pages/Home";
import CategoriaDettaglio from "./pages/CategoriaDettaglio";
import DettaglioProdotto from "./pages/DettaglioProdotto";
import ListaSpesa from "./pages/ListaSpesa";
import SpesaInCorso from "./pages/SpesaInCorso";
import CarteFedelta from "./pages/CarteFedelta";
import PianoSpesa from "./pages/PianoSpesa";
import BandieraCss from "./pages/BandieraCss";
import Gruppi from "./pages/Gruppi";
import { ReimpostaPassword } from "./pages/RecuperoPassword";
import VerificaEmail from "./pages/VerificaEmail";
import Dispositivi from "./pages/Dispositivi";
import AvvisoScadenzaPro from "./pages/AvvisoScadenzaPro";
import AvvisoServerLento from "./pages/AvvisoServerLento";
import RichiedePro from "./pages/RichiedePro";
import StoriaSpesa from "./pages/StoriaSpesa";
import PreferitiPage from "./pages/PreferitiPage";
import NotificheScadenze from "./pages/NotificheScadenze";
import SpesaPersonale from "./pages/SpesaPersonale";
import CosaCucino from "./pages/CosaCucino";
import { registra } from "./utils/ricette/consumi";
import Auth from "./pages/Auth";
import "./App.css";

export default function App() {
  const { t, lingua, setLingua } = useLingua();
  // Salvato sul dispositivo: senza questo la presentazione iniziale
  // ricomparirebbe a ogni ricaricamento della pagina, anche a chi
  // l'ha già completata.
  const [onboardingFatto, setOnboardingFatto] = usePersistedState("ss_onboarding_fatto", false);

  const [page, setPage] = useState("home");
  const [cat, setCat] = useState(null);
  const [prodotto, setProdotto] = useState(null);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [linguaAperta, setLinguaAperta] = useState(false);
  const [menuProfilo, setMenuProfilo] = useState(false);

  // Riferimenti ai pannelli laterali: servono a portarci dentro il focus
  // quando si aprono. Senza, il focus resta sul pulsante che li ha aperti
  // e lo screen reader continua a leggere quello invece del pannello.
  const pannelloMenu = useRef(null);
  const pannelloProfilo = useRef(null);
  const areaContenuto = useRef(null);

  // Pulsanti che aprono i pannelli: alla chiusura il focus deve
  // tornare lì, altrimenti si perde e la lettura riparte dall'inizio
  // della pagina.
  const bottoneMenu = useRef(null);
  const bottoneProfilo = useRef(null);

  /**
   * A ogni cambio di schermata porta il focus sul titolo della nuova
   * pagina. È il modo in cui un'app a pagina singola comunica allo
   * screen reader "sei arrivato altrove": senza, il focus resta nel
   * vuoto e la lettura riparte dall'intestazione del sito.
   *
   * Non si esegue al primo caricamento, dove l'utente non ha ancora
   * compiuto nessuna navigazione.
   */
  const primaSchermata = useRef(true);
  useEffect(() => {
    if (primaSchermata.current) { primaSchermata.current = false; return; }

    const timer = setTimeout(() => {
      const titolo = areaContenuto.current?.querySelector("h1, h2, [data-titolo-pagina]");
      if (!titolo) return;
      // tabIndex -1 rende l'elemento raggiungibile dal codice senza
      // inserirlo nel giro dei Tab
      titolo.setAttribute("tabindex", "-1");
      titolo.focus();
    }, 80);
    return () => clearTimeout(timer);
  }, [page]);

  useEffect(() => {
    if (!menu) return;
    // Il primo elemento su cui ha senso posizionarsi è il pulsante di
    // chiusura: da lì si scorre naturalmente in tutto il pannello.
    const primo = pannelloMenu.current?.querySelector("button");
    primo?.focus();
  }, [menu]);

  // Il focus resta dentro il pannello aperto invece di uscire sul
  // contenuto sottostante, che in quel momento è coperto.
  const chiudiMenu = () => {
    setMenu(false);
    bottoneMenu.current?.focus();
  };
  const chiudiProfilo = () => {
    setMenuProfilo(false);
    bottoneProfilo.current?.focus();
  };

  // Vale per tutte le finestre di conferma dell'applicazione: il focus
  // resta dentro quella aperta invece di uscire sul contenuto coperto.
  useTrappolaDialoghi();

  useTrappolaFocus(pannelloMenu, menu, chiudiMenu);
  useTrappolaFocus(pannelloProfilo, menuProfilo, chiudiProfilo);

  useEffect(() => {
    if (!menuProfilo) return;
    const primo = pannelloProfilo.current?.querySelector("button");
    primo?.focus();
  }, [menuProfilo]);
  const [vaiAPrivacy, setVaiAPrivacy] = useState(false);

  // Blocca lo scorrimento della pagina quando è aperto un pannello
  useBloccoScroll(menu || menuProfilo || search || !onboardingFatto);
  // Se l'utente arriva dal link dell'email (?reset=...), mostriamo
  // direttamente la schermata per impostare la nuova password.
  const [tokenReset, setTokenReset] = useState(() => {
    try { return new URLSearchParams(window.location.search).get("reset"); }
    catch { return null; }
  });

  // Collegamento di conferma indirizzo, arrivato per email
  const [tokenVerifica, setTokenVerifica] = useState(() => {
    try { return new URLSearchParams(window.location.search).get("verifica"); }
    catch { return null; }
  });

  const [lista, setLista] = usePersistedState("ss_lista", [], { sincronizza: "lista" });
  const [storia, setStoria] = usePersistedState("ss_storia", [], { sincronizza: "storia" });
  const [preferiti, setPreferiti] = usePersistedState("ss_preferiti", [], { sincronizza: "preferiti" });
  const [frigoProd, setFrigoProd] = usePersistedState("ss_frigo", [], { sincronizza: "frigo" });
  // Registro di ciò che esce dal frigo (cucinato, consumato, buttato): vedi utils/ricette/consumi.js
  const [consumi, setConsumi] = usePersistedState("ss_consumi", [], { sincronizza: "consumi" });
  // Piano pasti e previsioni di spesa stanno qui e non nelle loro pagine:
  // così si sincronizzano sempre, anche subito dopo il login dalla Home.
  const [pianoPasti, setPianoPasti] = usePersistedState("ss_piano_pasti", {}, { sincronizza: "piano_pasti" });
  const [previsioni, setPrevisioni] = usePersistedState("ss_piano_previsioni", {}, { sincronizza: "piano_previsioni" });
  // A ogni cambio di pagina si riallineano i dati con il server (una sola
  // lettura per tutti, vedi sincronizzazione.js): aprendo "Cosa cucino?"
  // si vede il piano appena modificato su un altro dispositivo.
  useEffect(() => {
    try { window.dispatchEvent(new CustomEvent("spesasmart:allinea")); } catch {}
  }, [page]);
  const registraConsumo = voce => setConsumi(prev => registra(prev, voce));
  const [utente, setUtente] = useState(() => {
    // All'avvio ripristina l'utente se la sessione salvata è ancora valida.
    // La conversione passa dalla funzione condivisa: prima era copiata qui
    // a mano e col tempo aveva smesso di combaciare con quella di Auth.jsx.
    return adattaUtente(getUtenteSalvato());
  });
  const [liked, setLiked] = usePersistedState("ss_liked", [], { sincronizza: "liked" });
  // Spesa in corso: id dei prodotti già presi, oppure null se non c'è una
  // spesa avviata. Salvata sul dispositivo così uscire dalla schermata (o
  // chiudere l'app) non fa perdere i progressi, e la Home può mostrarli.
  const [presiSpesa, setPresiSpesa] = usePersistedState("ss_spesa_presi", null, { sincronizza: "spesa_presi" });
  // Gruppo da aprire subito quando si arriva dalla card della Home
  const [gruppoDaAprire, setGruppoDaAprire] = useState(null);

  // Sul telefono la barra in basso si nasconde mentre si scrive: alcuni
  // browser la spingono sopra la tastiera, dove coprirebbe il campo.
  const [staScrivendo, setStaScrivendo] = useState(false);
  useEffect(() => {
    const campo = el => el && (el.tagName === "TEXTAREA" || el.tagName === "SELECT" ||
      (el.tagName === "INPUT" && !["checkbox", "radio", "button", "submit", "range", "file"].includes(el.type)));
    const dentro = e => setStaScrivendo(campo(e.target));
    const fuori = () => setTimeout(() => setStaScrivendo(campo(document.activeElement)), 0);
    document.addEventListener("focusin", dentro);
    document.addEventListener("focusout", fuori);
    return () => { document.removeEventListener("focusin", dentro); document.removeEventListener("focusout", fuori); };
  }, []);
  const spesaAttiva = presiSpesa !== null && lista.length > 0;
  const numPresi = spesaAttiva ? presiSpesa.filter(id => lista.some(p => p.id === id)).length : 0;
  const iniziaSpesa = () => {
    if (lista.length === 0) return;
    if (presiSpesa === null) setPresiSpesa([]);
    naviga("spesa-corso");
  };

  /**
   * Quando il server rifiuta la sessione (account disattivato, password
   * cambiata altrove, token scaduto), l'app deve accorgersene subito
   * invece di continuare a mostrare l'utente come connesso.
   */
  useEffect(() => {
    const sessioneScaduta = () => {
      setUtente(null);
      naviga("auth");
    };

    // Login, logout o modifica del profilo avvenuti in un'altra scheda:
    // senza questo, la scheda continuerebbe a mostrare i dati vecchi
    // (o l'utente sbagliato) fino a un ricaricamento manuale.
    const utenteCambiato = () => {
      setUtente(adattaUtente(getUtenteSalvato()));
    };

    window.addEventListener("spesasmart:sessione-scaduta", sessioneScaduta);
    window.addEventListener("spesasmart:utente-cambiato", utenteCambiato);
    return () => {
      window.removeEventListener("spesasmart:sessione-scaduta", sessioneScaduta);
      window.removeEventListener("spesasmart:utente-cambiato", utenteCambiato);
    };
  }, []);

  /**
   * Cambia pagina e chiude il pannello laterale.
   *
   * Si toglie anche il focus dal pulsante premuto: chiudendo il pannello
   * il focus resterebbe su un elemento nascosto, e riaprendo il menu quella
   * voce apparirebbe contornata di verde come se fosse quella corrente,
   * anche trovandosi in tutt'altra sezione.
   */
  const naviga = p => {
    setPage(p);
    setMenu(false);
    setMenuProfilo(false);
    // Non serve togliere il focus qui: l'effetto sul cambio pagina lo
    // sposta sul titolo della nuova schermata, che è più utile di
    // lasciarlo nel vuoto.
  };
  // "Cosa cucino?" aperto dall'invito della Home parte con il filtro
  // "Con ciò che scade" attivo; da ogni altro punto, senza filtri.
  const [cucinaUrgenti, setCucinaUrgenti] = useState(false);
  const vaiCucina = ({ conUrgenti = false } = {}) => { setCucinaUrgenti(conUrgenti); naviga("cucina"); };
  const navigaCat = c => {
    setCat(c); setPage("cat"); setMenu(false);
    // Il focus lo sposta l'effetto sul cambio pagina
  };
  const navigaProd = p => {
    const categoria = CATEGORIE.find(c => c.id === p.categoriaId) || CATEGORIE.find(c => c.prodotti.some(x => x.id === p.id));
    if (categoria) setCat(categoria);
    setProdotto(p);
    setPage("prod");
  };

  const aggiungiLista = p => setLista(prev => prev.find(x => x.id === p.id) ? prev : [...prev, { ...p, quantita: 1 }]);
  const rimuoviLista = id => setLista(prev => prev.filter(x => x.id !== id));
  // Collegamento frigo → lista: aggiunge un alimento del frigo alla lista della spesa
  const aggiungiDaFrigo = ({ nome, emoji }) => {
    setLista(prev => prev.some(p => p.nome.toLowerCase() === nome.toLowerCase())
      ? prev
      : [...prev, { id: "frigo-" + Date.now(), nome, emoji: emoji || "🛒", libero: true }]);
  };
  const gestisciLike = (c, l) => setLiked(prev => l ? (prev.find(x => x.id === c.id) ? prev : [...prev, c]) : prev.filter(x => x.id !== c.id));
  const togglePreferito = p => setPreferiti(prev => prev.find(x => x.id === p.id) ? prev.filter(x => x.id !== p.id) : [...prev, p]);
  const storicizzaLista = (items, presiIds = null, costo = null) => setStoria(prev => [{
    ts: Date.now(),
    items: items.map(it => ({ ...it, preso: presiIds ? presiIds.includes(it.id) : true })),
    totale: items.length,
    presi: presiIds ? presiIds.length : items.length,
    costo: costo,
  }, ...prev]);

  const scadutiUrgenti = frigoProd.filter(p => {
    const g = giorniAllaScadenza(p.scadenza);
    return g !== null && g <= 2;
  }).length;

  const ini = utente ? iniziali(utente.nome) : null;

  // Menu raggruppato per aree tematiche.
  // "Scadenze" è ora un badge dentro il frigo, "Prezzi" vive nella lista.
  const gruppiMenu = [
    {
      titolo: t("area_spesa"),
      voci: [
        // "doppione": su telefono queste sono già nella barra in basso
        { icon: "🏠", label: t("home"), page: "home", doppione: true },
        { icon: "📋", label: t("lista_spesa"), page: "lista", doppione: true },
        { icon: "📜", label: t("storia_spesa"), page: "storia" },
      ],
    },
    {
      titolo: t("area_casa"),
      voci: [
        { icon: "🧊", label: t("il_mio_frigo"), page: "sp", badge: scadutiUrgenti, doppione: true },
        { icon: "❤️", label: t("preferiti"), page: "preferiti" },
      ],
    },
    {
      titolo: t("area_soldi"),
      voci: [
        { icon: "📅", label: t("piano_spesa"), page: "piano" },
        { icon: "💳", label: t("carte_fedelta"), page: "carte" },
      ],
    },
  ];

  // Conferma dell'indirizzo email: schermata isolata come per il reset
  if (tokenVerifica) {
    return (
      <div style={{ fontFamily: "Nunito,sans-serif", minHeight: "100vh", background: "#f7f9f5" }}>
        <VerificaEmail
          token={tokenVerifica}
          onFatto={() => {
            setTokenVerifica(null);
            try { window.history.replaceState({}, "", window.location.pathname); } catch {}
            naviga("home");
          }}
        />
      </div>
    );
  }

  // Se si arriva dal link dell'email, si mostra soltanto quella schermata
  if (tokenReset) {
    return (
      <div style={{ fontFamily: "Nunito,sans-serif", minHeight: "100vh", background: "#f7f9f5" }}>
        <ReimpostaPassword
          token={tokenReset}
          onFatto={() => {
            setTokenReset(null);
            try { window.history.replaceState({}, "", window.location.pathname); } catch {}
            naviga("auth");
          }}
        />
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "Nunito,sans-serif", minHeight: "100vh", background: "#f7f9f5" }}>

      {/* Permette a chi naviga da tastiera di saltare la barra in alto */}
      <a href="#contenuto-principale" className="salta-al-contenuto">
        {t("salta_al_contenuto")}
      </a>

      {!onboardingFatto && <Onboarding onComplete={() => setOnboardingFatto(true)} />}

      {search && (
        <RicercaGlobale
          preferiti={preferiti} togglePreferito={togglePreferito}
          onProdottoClick={navigaProd} listaSpesa={lista} onAggiungi={aggiungiLista} onRimuovi={rimuoviLista}
          onClose={() => setSearch(false)}
        />
      )}

      <header className="topbar">
        <button
          className="hamburger-btn"
          ref={bottoneMenu}
          onClick={() => setMenu(m => !m)}
          aria-label={t("menu_principale")}
          aria-expanded={menu}
        >
          <span className={`hline ${menu ? "open" : ""}`} /><span className={`hline ${menu ? "open" : ""}`} /><span className={`hline ${menu ? "open" : ""}`} />
        </button>
        <div className="topbar-center" onClick={() => naviga("home")}>
          <span className="logo-icon" aria-hidden="true">🛒</span><span className="logo-text">SpesaSmart</span>
        </div>
        <div className="topbar-right">
          <button className="topbar-search-btn" onClick={() => setSearch(true)} aria-label={t("cerca_alimento")}>
            <span aria-hidden="true">🔍</span>
          </button>
          <button
            className="topbar-user-btn"
            ref={bottoneProfilo}
            onClick={() => setMenuProfilo(true)}
            aria-label={t("area_personale")}
            aria-expanded={menuProfilo}
          >
            {utente ? (utente.avatar ? <img src={utente.avatar} alt="" className="topbar-avatar-img" /> : <span className="topbar-avatar-initials">{ini}</span>) : <span className="topbar-login-icon" aria-hidden="true">👤</span>}
          </button>
        </div>
      </header>

      <div className={`overlay ${menu ? "visible" : ""}`} onClick={() => setMenu(false)} aria-hidden="true" />
      <aside
        id="menu-laterale"
        ref={pannelloMenu}
        className={`sidebar ${menu ? "aperto" : ""}`}
        aria-label={t("menu_principale")}
        {...(!menu ? { inert: "" } : {})}
      >
        <div className="sidebar-header"><span className="sidebar-brand"><span aria-hidden="true">🛒</span> SpesaSmart</span><button type="button" className="close-btn" onClick={chiudiMenu} aria-label={t("chiudi")}>
          <span aria-hidden="true">✕</span>
        </button></div>
        <button className={`sidebar-account-block ${utente ? "logged" : ""}`} onClick={() => naviga("auth")}>
          <div className="sab-avatar">{utente ? (utente.avatar ? <img src={utente.avatar} alt="" className="sab-avatar-img" /> : <span className="sab-avatar-initials">{ini}</span>) : <span className="sab-avatar-icon" aria-hidden="true">👤</span>}</div>
          <div className="sab-text"><span className="sab-name">{utente ? utente.nome : t("accedi_registrati")}</span><span className="sab-sub">{utente ? utente.email : t("tocca_accedere")}</span></div>
          <span className="sab-arrow">›</span>
        </button>
        <div className="sidebar-divider" />
        <nav className="sidebar-nav">
          {gruppiMenu.map((gruppo, gi) => (
            <div className="sidebar-gruppo" key={gi}>
              {gruppo.titolo && <h2 className="sidebar-gruppo-titolo">{gruppo.titolo}</h2>}
              {gruppo.voci.map(v => (
                <button key={v.page} className={`sidebar-item ${page === v.page ? "active" : ""} ${v.doppione ? "solo-desktop" : ""}`} onClick={() => { if (v.page === "onboarding-page") { setOnboardingFatto(false); setMenu(false); } else naviga(v.page); }}>
                  <span className="s-icon" aria-hidden="true">{v.icon}</span>
                  <span className="s-label">{v.label}</span>
                  {v.badge > 0 && <span className="s-badge s-badge-red">{v.badge}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">{t("spesa_facile")}</div>
      </aside>

      {/* ═══ SIDEBAR DESTRA — area personale ═══ */}
      <div className={`overlay ${menuProfilo ? "visible" : ""}`} onClick={() => setMenuProfilo(false)} aria-hidden="true" />
      <aside
        id="menu-profilo"
        ref={pannelloProfilo}
        className={`sidebar-profilo ${menuProfilo ? "aperto" : ""}`}
        aria-label={t("area_personale")}
        {...(!menuProfilo ? { inert: "" } : {})}
      >
        <div className="sidebar-header">
          <button type="button" className="close-btn" onClick={chiudiProfilo} aria-label={t("chiudi")}>
            <span aria-hidden="true">✕</span>
          </button>
          <span className="sidebar-brand">{t("area_personale")}</span>
        </div>

        {/* Blocco account */}
        <button
          className={`sp-account ${utente ? "logged" : ""}`}
          onClick={() => { setMenuProfilo(false); naviga("auth"); }}
        >
          <div className="sp-account-avatar">
            {utente
              ? (utente.avatar
                  ? <img src={utente.avatar} alt="" className="sp-account-img" />
                  : <span className="sp-account-ini">{ini}</span>)
              : <span className="sp-account-icona" aria-hidden="true">👤</span>}
          </div>
          <div className="sp-account-testo">
            <span className="sp-account-nome">{utente ? utente.nome : t("accedi_registrati")}</span>
            <span className="sp-account-sub">{utente ? utente.email : t("tocca_accedere")}</span>
          </div>
          <span className="sp-account-freccia">›</span>
        </button>

        <div className="sidebar-divider" />

        {/* Voci dell'area personale */}
        <nav className="sidebar-nav">
          <button
            className={`sidebar-item ${page === "gruppi" ? "active" : ""}`}
            onClick={() => { setMenuProfilo(false); setGruppoDaAprire(null); naviga("gruppi"); }}
          >
            <span className="s-icon" aria-hidden="true">👥</span>
            <span className="s-label">{t("gruppi")}</span>
          </button>

          {utente && (
            <button
              className="sidebar-item"
              onClick={() => { setMenuProfilo(false); setVaiAPrivacy(true); naviga("auth"); }}
            >
              <span className="s-icon" aria-hidden="true">🔐</span>
              <span className="s-label">{t("gdpr_titolo")}</span>
            </button>
          )}

          {utente && (
            <button
              className={`sidebar-item ${page === "dispositivi" ? "active" : ""}`}
              onClick={() => { setMenuProfilo(false); naviga("dispositivi"); }}
            >
              <span className="s-icon" aria-hidden="true">📱</span>
              <span className="s-label">{t("dispositivi_titolo")}</span>
            </button>
          )}

          <button
            className="sidebar-item"
            onClick={() => { setMenuProfilo(false); setOnboardingFatto(false); }}
          >
            <span className="s-icon" aria-hidden="true">🎓</span>
            <span className="s-label">{t("come_usare")}</span>
          </button>
        </nav>

        <div className="sidebar-divider" />

        {/* Selettore lingua */}
        <div className="sidebar-lingua">
          <div className="sidebar-lingua-label"><span aria-hidden="true">🌍</span> {t("lingua")}</div>
          <div className="lingua-dropdown">
            <button className="lingua-dropdown-trigger" onClick={() => setLinguaAperta(a => !a)}>
              <BandieraCss lingua={LINGUE.find(l => l.code === lingua)} size={20} />
              <span className="lingua-nome-corrente">{LINGUE.find(l => l.code === lingua)?.label}</span>
              <span className={`lingua-freccia ${linguaAperta ? "aperta" : ""}`} aria-hidden="true">▾</span>
            </button>
            {linguaAperta && (
              <div className="lingua-dropdown-menu">
                {LINGUE.map(l => (
                  <button
                    key={l.code}
                    className={`lingua-dropdown-item ${lingua === l.code ? "active" : ""}`}
                    onClick={() => { setLingua(l.code); setLinguaAperta(false); }}
                  >
                    <BandieraCss lingua={l} size={20} />
                    <span>{l.label}</span>
                    {lingua === l.code && <span className="lingua-check" aria-hidden="true">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="sidebar-footer">{t("spesa_facile")}</div>
      </aside>

      <main className="app-main" id="contenuto-principale" ref={areaContenuto}>
        {page === "home" && (
          <Home
            utente={utente} lista={lista} storia={storia} frigoProdotti={frigoProd}
            preferiti={preferiti} togglePreferito={togglePreferito}
            spesaAttiva={spesaAttiva} numPresi={numPresi}
            onAggiungi={aggiungiLista} onAggiungiLibero={aggiungiDaFrigo} onIniziaSpesa={iniziaSpesa}
            onCategoriaClick={navigaCat} onProdottoClick={navigaProd}
            onVaiLista={() => naviga("lista")} onVaiScadenze={() => naviga("notifiche")} onVaiFrigo={() => naviga("sp")} onVaiCucina={vaiCucina} consumi={consumi}
            onApriGruppo={id => { setGruppoDaAprire(id); naviga("gruppi"); }}
            onVaiGruppi={() => { setGruppoDaAprire(null); naviga("gruppi"); }}
          />
        )}
        {page === "cat" && cat && <CategoriaDettaglio categoria={cat} onBack={() => naviga("home")} onAggiungi={aggiungiLista} onRimuovi={rimuoviLista} onProdottoClick={navigaProd} listaSpesa={lista} preferiti={preferiti} togglePreferito={togglePreferito} />}
        {page === "prod" && prodotto && cat && <DettaglioProdotto prodotto={prodotto} categoria={cat} onBack={() => setPage("cat")} onAggiungi={aggiungiLista} onRimuovi={rimuoviLista} listaSpesa={lista} utente={utente} onLikeCommento={gestisciLike} preferiti={preferiti} togglePreferito={togglePreferito} />}
        {page === "sp" && <SpesaPersonale onBack={() => naviga("home")} frigoProdotti={frigoProd} setFrigoProdotti={setFrigoProd} onAggiungiALista={aggiungiDaFrigo} listaSpesa={lista} onVaiCucina={() => vaiCucina()} onRegistra={registraConsumo} />}
        {page === "cucina" && <CosaCucino conUrgenti={cucinaUrgenti} piano={pianoPasti} setPiano={setPianoPasti} onBack={() => naviga("home")} onVaiFrigo={() => naviga("sp")} frigo={frigoProd} setFrigo={setFrigoProd} lista={lista} onAggiungiLista={aggiungiLista} onAggiungiLibero={aggiungiDaFrigo} onRegistra={registraConsumo} />}
        {page === "lista" && <ListaSpesa lista={lista} setLista={setLista} onIniziaSpesa={iniziaSpesa} onBack={() => naviga("home")} onVaiStoria={() => naviga("storia")} utente={utente} />}
        {page === "spesa-corso" && <SpesaInCorso lista={lista} presi={presiSpesa ?? []} setPresi={agg => setPresiSpesa(prev => typeof agg === "function" ? agg(prev ?? []) : agg)} onFine={(presi, costo) => { storicizzaLista(lista, presi, costo); setLista([]); setPresiSpesa(null); naviga("storia"); }} onAnnulla={() => { setPresiSpesa(null); naviga("lista"); }} />}
        {page === "storia" && <StoriaSpesa storia={storia} setStoria={setStoria} onBack={() => naviga("home")} onVaiLista={() => naviga("lista")} onVaiScadenze={() => naviga("notifiche")} />}
        {page === "preferiti" && <PreferitiPage preferiti={preferiti} togglePreferito={togglePreferito} onAggiungi={aggiungiLista} onRimuovi={rimuoviLista} listaSpesa={lista} onProdottoClick={navigaProd} onBack={() => naviga("home")} />}
        {page === "notifiche" && <NotificheScadenze frigoProdotti={frigoProd} onBack={() => naviga("home")} />}
        {page === "auth" && <Auth utente={utente} setUtente={setUtente} commentiPiaciuti={liked} preferiti={preferiti} onBack={() => naviga("home")} vaiAPrivacy={vaiAPrivacy} onPrivacyMostrata={() => setVaiAPrivacy(false)} />}
        {page === "carte" && <CarteFedelta utente={utente} onBack={() => naviga("home")} />}
        {page === "piano" && (
          // Il Piano Spesa è riservato agli abbonati: si verifica
          // l'abbonamento reale, non il solo ruolo
          utente?.proAttivo
            ? <PianoSpesa storia={storia} previsioni={previsioni} setPrevisioni={setPrevisioni} onBack={() => naviga("home")} />
            : <RichiedePro onBack={() => naviga("home")} onVaiProfilo={() => naviga("auth")} />
        )}
        {page === "gruppi" && <Gruppi key={gruppoDaAprire ?? "elenco"} utente={utente} gruppoIniziale={gruppoDaAprire} onBack={() => naviga("home")} />}
        {page === "dispositivi" && <Dispositivi onBack={() => naviga("home")} />}
      </main>

      {/* ═══ BARRA IN BASSO — solo su telefono (vedi App.css) ═══
          Le sezioni usate di continuo; il resto resta nei menu laterali.
          Nascosta durante la spesa in corso, che ha i suoi comandi, e
          mentre si scrive. */}
      {page !== "spesa-corso" && !staScrivendo && (
        <nav className="bottom-nav" aria-label={t("nav_label")}>
          {[
            { id: "home",   icona: "🏠", label: t("nav_home"),   pagine: ["home", "cat", "prod"], vai: () => naviga("home") },
            { id: "lista",  icona: "📋", label: t("nav_lista"),  pagine: ["lista", "spesa-corso"], vai: () => naviga("lista"), badge: lista.length },
            { id: "frigo",  icona: "🧊", label: t("nav_frigo"),  pagine: ["sp", "cucina", "notifiche"], vai: () => naviga("sp"), badge: scadutiUrgenti, allerta: true },
            { id: "gruppi", icona: "👥", label: t("nav_gruppi"), pagine: ["gruppi"], vai: () => { setGruppoDaAprire(null); naviga("gruppi"); } },
          ].map(v => {
            const attiva = v.pagine.includes(page);
            return (
              <button
                key={v.id}
                className={`bottom-nav-voce ${attiva ? "attiva" : ""}`}
                onClick={v.vai}
                aria-current={attiva ? "page" : undefined}
                aria-label={v.badge > 0 ? `${v.label}, ${v.badge}` : v.label}
              >
                <span className="bottom-nav-icona" aria-hidden="true">
                  {v.icona}
                  {v.badge > 0 && <span className={`bottom-nav-badge ${v.allerta ? "allerta" : ""}`}>{v.badge > 99 ? "99+" : v.badge}</span>}
                </span>
                <span className="bottom-nav-testo" aria-hidden="true">{v.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <AvvisoServerLento />
    </div>
  );
}
