import { traduci } from "./i18n.jsx";
import { portaDatiOspite } from "./datiOspite.js";

// ═══════════════════════════════════════════════════════════════
// SERVIZIO API — comunicazione con il backend Spring Boot
// ═══════════════════════════════════════════════════════════════

/**
 * Indirizzo del backend.
 *
 * In sviluppo resta "/api": Vite inoltra le richieste al server locale
 * sulla porta 8080 (vedi vite.config.js), così non servono indirizzi
 * scritti nel codice.
 *
 * Online quel meccanismo non esiste — il frontend sta su un servizio e
 * il backend su un altro — quindi l'indirizzo completo arriva da una
 * variabile impostata al momento della pubblicazione.
 *
 * L'indirizzo viene ripulito da barre finali e da un eventuale "/api"
 * già presente: sono i due modi in cui è facile sbagliare a compilare
 * la variabile, e produrrebbero richieste verso ".../api/api/...".
 */
const BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.trim().replace(/[/]+$/, "").replace(/[/]api$/, "")}/api`
  : "/api";

// Chiavi per il salvataggio nel browser
const KEY_TOKEN   = "spesasmart_token";
const KEY_REFRESH = "spesasmart_refresh";
const KEY_SCAD_REFRESH = "spesasmart_refresh_scadenza";
const KEY_SCADENZA = "spesasmart_scadenza";
const KEY_UTENTE  = "spesasmart_utente";

// ─────────────────────────────────────────────────────────────
// Gestione token nel localStorage
// ─────────────────────────────────────────────────────────────

/** Salva token, refresh token, scadenza e dati utente dopo login/registrazione. */
export function salvaSessione(authResponse) {
  const { accessToken, refreshToken, expiresIn, refreshExpiresIn, utente } = authResponse;
  const scadenza = Date.now() + expiresIn * 1000; // expiresIn è in secondi
  const eraOspite = !localStorage.getItem(KEY_UTENTE);
  localStorage.setItem(KEY_TOKEN, accessToken);
  localStorage.setItem(KEY_REFRESH, refreshToken);
  // Quando finisce davvero la sessione: senza questo dato l'app
  // mostrerebbe l'utente connesso fino alla prima chiamata fallita.
  if (refreshExpiresIn) {
    localStorage.setItem(KEY_SCAD_REFRESH, String(Date.now() + refreshExpiresIn * 1000));
  }
  localStorage.setItem(KEY_SCADENZA, String(scadenza));
  localStorage.setItem(KEY_UTENTE, JSON.stringify(utente));
  // Primo accesso da ospite: tutto quanto inserito senza account passa
  // all'account, prima che le schermate rileggano i dati.
  if (eraOspite && utente && utente.id) portaDatiOspite(String(utente.id));
  // Avvisa i dati locali che l'utente è cambiato, così ricaricano
  // subito quelli giusti invece di attendere il controllo periodico
  try { window.dispatchEvent(new CustomEvent("spesasmart:utente-cambiato")); } catch {}
}

/** Cancella tutta la sessione (logout). */
export function cancellaSessione() {
  localStorage.removeItem(KEY_TOKEN);
  localStorage.removeItem(KEY_REFRESH);
  localStorage.removeItem(KEY_SCAD_REFRESH);
  localStorage.removeItem(KEY_SCADENZA);
  localStorage.removeItem(KEY_UTENTE);
  // Due eventi con significati diversi: il primo dice che la sessione
  // non c'è più (l'app torna al login), il secondo che i dati personali
  // vanno ricaricati per l'utente corrente, che ora è l'ospite.
  try {
    window.dispatchEvent(new CustomEvent("spesasmart:sessione-scaduta"));
    window.dispatchEvent(new CustomEvent("spesasmart:utente-cambiato"));
  } catch {}
}

/**
 * Tiene allineate le schede aperte.
 *
 * L'evento "storage" viene emesso dal browser nelle ALTRE schede quando
 * una di esse modifica il localStorage. Serve perché un logout, una
 * cancellazione account o una sessione scaduta in una scheda non lascino
 * le altre convinte di essere ancora connesse.
 */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    // Reagisce solo alle chiavi della sessione, non a lista o frigo
    if (e.key !== KEY_TOKEN && e.key !== KEY_UTENTE) return;

    // Valore rimosso in un'altra scheda: la sessione è finita ovunque
    if (e.newValue === null) {
      window.dispatchEvent(new CustomEvent("spesasmart:sessione-scaduta"));
    } else {
      // Login o rinnovo avvenuto altrove: ricarica i dati dell'utente
      window.dispatchEvent(new CustomEvent("spesasmart:utente-cambiato"));
    }
  });
}

// Tornata la rete: se il token è scaduto mentre si era offline, lo si
// rinnova subito (la sincronizzazione riparte comunque da sola).
if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    if (tokenGrezzo() && tokenScaduto() && getRefreshToken()) tokenValido().catch(() => {});
  });
}

/**
 * Converte l'utente ricevuto dal server nella forma usata dall'interfaccia.
 *
 * Esiste una sola versione di questa funzione perché prima ce n'erano due
 * (una in Auth.jsx, una copiata a mano in App.jsx) e divergevano: entrambe
 * dimenticavano emailVerificata, quindi chi aveva già confermato l'indirizzo
 * continuava a vedere l'avviso "conferma la tua email".
 */
export function adattaUtente(u) {
  if (!u) return null;
  return {
    id: u.id,
    nome: u.nomeCompleto || `${u.nome || ""} ${u.cognome || ""}`.trim(),
    nomeSingolo: u.nome,
    cognome: u.cognome,
    email: u.email,
    telefono: u.telefono || "",
    dataNascita: u.dataNascita || "",
    avatar: u.avatarUrl || null,
    ruolo: u.ruolo,
    emailVerificata: u.emailVerificata === true,
    proAttivo: u.proAttivo === true,
    giorniAllaScadenzaPro: typeof u.giorniAllaScadenzaPro === "number"
      ? u.giorniAllaScadenzaPro : -1,
  };
}

/** Il token salvato, se presente (indipendentemente dalla scadenza). */
function tokenGrezzo() {
  return localStorage.getItem(KEY_TOKEN);
}

/** True se il token è scaduto o mancante. */
function tokenScaduto() {
  const scadenza = Number(localStorage.getItem(KEY_SCADENZA));
  return !scadenza || Date.now() >= scadenza;
}

/**
 * Ritorna il token se presente e ancora valido, altrimenti null.
 *
 * A differenza di prima, qui NON si cancella la sessione se il token
 * è scaduto: il rinnovo automatico (vedi tokenValido più sotto) ha
 * la possibilità di ottenerne uno nuovo usando il refresh token prima
 * che l'utente venga considerato disconnesso.
 */
export function getToken() {
  const token = tokenGrezzo();
  if (!token || tokenScaduto()) return null;
  return token;
}

/** Il refresh token salvato, se presente. */
function getRefreshToken() {
  // Un refresh token scaduto non serve a nulla: si evita di provarci
  const scadenza = Number(localStorage.getItem(KEY_SCAD_REFRESH));
  if (scadenza && Date.now() >= scadenza) return null;
  return localStorage.getItem(KEY_REFRESH);
}

/**
 * Rinnovo non riuscito per un problema di rete o del server, non perché
 * la sessione non è più valida: chi lo riceve NON deve cancellare la
 * sessione (si perderebbero dalla vista frigo e lista dell'account).
 */
function erroreTemporaneo() {
  const e = new Error(traduci("err_server_irraggiungibile"));
  e.temporaneo = true;
  return e;
}

// Evita rinnovi paralleli DENTRO la stessa scheda: se dieci richieste
// partono nello stesso istante con il token scaduto, tutte aspettano
// LO STESSO tentativo di rinnovo, non uno ciascuna.
let rinnovoInCorso = null;

// ─────────────────────────────────────────────────────────────
// Avviso di attesa
//
// Sul piano gratuito di Render il backend si spegne dopo 15 minuti
// senza richieste e la prima richiesta successiva può impiegare fino a
// un minuto. Se una chiamata supera qualche secondo si emette l'evento
// "spesasmart:server-lento" (detail.attivo = true/false): l'app mostra
// un avviso, così chi usa il telefono non pensa che sia bloccata.
// ─────────────────────────────────────────────────────────────
const SOGLIA_ATTESA_MS = 4000;
let chiamateLente = 0;

function segnalaAttesa(attivo) {
  try {
    window.dispatchEvent(new CustomEvent("spesasmart:server-lento", { detail: { attivo } }));
  } catch {}
}

async function fetchConAvvisoAttesa(url, opzioni) {
  let lenta = false;
  const timer = setTimeout(() => {
    lenta = true;
    if (chiamateLente++ === 0) segnalaAttesa(true);
  }, SOGLIA_ATTESA_MS);
  try {
    return await fetch(url, opzioni);
  } finally {
    clearTimeout(timer);
    if (lenta && --chiamateLente === 0) segnalaAttesa(false);
  }
}

/**
 * Esegue il rinnovo vero e proprio.
 * Presuppone che chi chiama abbia già verificato che serva.
 */
async function eseguiRinnovo(refresh) {
  let res;
  try {
    res = await fetchConAvvisoAttesa(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: refresh }),
    });
  } catch {
    throw erroreTemporaneo(); // senza rete: la sessione non è finita
  }
  // Server che si sta avviando, sovraccarico o irraggiungibile (5xx, 408,
  // 429): non è un rifiuto della sessione, si riproverà più tardi.
  if (res.status >= 500 || res.status === 408 || res.status === 429) throw erroreTemporaneo();
  if (!res.ok) throw new Error("refresh rifiutato");
  const dati = await res.json();
  salvaSessione(dati);
  return dati.accessToken;
}

/**
 * Restituisce un token utilizzabile, rinnovandolo silenziosamente
 * con il refresh token se quello attuale è scaduto.
 *
 * COORDINAMENTO TRA SCHEDE
 * Il refresh token è utilizzabile una volta sola: il server, appena lo
 * accetta, ne emette uno nuovo e invalida il precedente. Se due schede
 * dell'app sono aperte e scoprono il token scaduto nello stesso momento,
 * la prima rinnova con successo mentre la seconda si ritrova a usare un
 * refresh token ormai consumato: riceve un errore e — con la vecchia
 * logica — cancellava la sessione appena creata dall'altra scheda,
 * producendo un logout apparentemente casuale.
 *
 * navigator.locks risolve il problema: la seconda scheda attende che la
 * prima abbia finito, poi ricontrolla e trova il token già rinnovato,
 * senza dover chiamare il server.
 *
 * Ritorna null se non c'è modo di ottenere un token valido: a quel
 * punto la sessione va considerata finita davvero.
 */
async function tokenValido() {
  const attuale = tokenGrezzo();
  if (attuale && !tokenScaduto()) return attuale;

  const refresh = getRefreshToken();
  if (!refresh) return null;

  if (rinnovoInCorso) return rinnovoInCorso;

  rinnovoInCorso = (async () => {
    try {
      // Se il browser supporta i lock condivisi, il rinnovo avviene
      // una sola volta per tutte le schede aperte.
      if (navigator.locks?.request) {
        return await navigator.locks.request("spesasmart-rinnovo-token", async () => {
          // Chi arriva qui dopo aver atteso il proprio turno potrebbe
          // trovare il lavoro già fatto da un'altra scheda.
          const forseGiaRinnovato = tokenGrezzo();
          if (forseGiaRinnovato && !tokenScaduto()) return forseGiaRinnovato;

          // Si rilegge il refresh token: quello di partenza potrebbe
          // essere stato sostituito mentre si attendeva il turno.
          const refreshAggiornato = getRefreshToken();
          if (!refreshAggiornato) return null;

          return await eseguiRinnovo(refreshAggiornato);
        });
      }

      // Browser senza supporto ai lock (Safari più datati): si procede
      // comunque, accettando il rischio del conflitto tra schede.
      return await eseguiRinnovo(refresh);

    } catch (e) {
      // Offline o server non disponibile: la sessione resta (con i dati
      // locali dell'account) e il rinnovo si riprova quando torna la rete.
      if (e?.temporaneo) throw e;
      // Prima di dichiarare finita la sessione, si controlla se nel
      // frattempo un'altra scheda l'ha rinnovata con successo: senza
      // questa verifica si cancellerebbe una sessione valida.
      const dopoIlTentativo = tokenGrezzo();
      if (dopoIlTentativo && !tokenScaduto()) return dopoIlTentativo;

      cancellaSessione();
      return null;
    } finally {
      rinnovoInCorso = null;
    }
  })();

  return rinnovoInCorso;
}

/**
 * Ritorna l'utente salvato, usato all'avvio dell'app per ripristinare
 * la sessione senza dover rifare il login.
 *
 * Qui si guarda solo se esiste un refresh token utilizzabile, non se
 * l'access token è ancora valido: quello, se scaduto, verrà rinnovato
 * in automatico alla prima chiamata reale (vedi tokenValido). Con la
 * vecchia logica, riaprire l'app dopo che il solo access token era
 * scaduto avrebbe riportato al login anche con un refresh token
 * perfettamente buono.
 */
export function getUtenteSalvato() {
  try {
    if (!getRefreshToken()) return null;

    const raw = localStorage.getItem(KEY_UTENTE);
    if (!raw) return null;

    const utente = JSON.parse(raw);

    // Il contenuto potrebbe essere stato modificato a mano, troncato da
    // un salvataggio interrotto, o salvato da una versione precedente
    // dell'app con una struttura diversa. Senza questo controllo, un
    // valore corrotto farebbe fallire l'avvio dell'intera applicazione.
    if (!utente || typeof utente !== "object" || !utente.id || !utente.email) {
      throw new Error("dati utente incompleti");
    }

    return utente;

  } catch {
    // Dato inutilizzabile: si riparte puliti, come utente non connesso.
    // Il refresh token resta comunque valido, quindi alla prima chiamata
    // il profilo verrà ricaricato dal server.
    try { localStorage.removeItem(KEY_UTENTE); } catch {}
    return null;
  }
}

/** Aggiorna solo i dati utente salvati (es. dopo modifica profilo). */
export function aggiornaUtenteSalvato(utente) {
  localStorage.setItem(KEY_UTENTE, JSON.stringify(utente));
}

/** Minuti rimanenti prima della scadenza del token (per eventuali avvisi). */
export function minutiRimanenti() {
  const scadenza = Number(localStorage.getItem(KEY_SCADENZA));
  if (!scadenza) return 0;
  return Math.max(0, Math.round((scadenza - Date.now()) / 60000));
}

/**
 * Testo dell'errore nella lingua dell'utente.
 *
 * Il backend manda { codice, messaggio, parametri? }: il codice è stabile
 * (es. CREDENZIALI_ERRATE) e si traduce con le chiavi errsrv_*; il
 * messaggio, in italiano, resta come riserva per i codici non tradotti.
 */
export function messaggioErrore(dati, status) {
  const codice = dati?.codice;
  const dettaglioCampo = dati?.campi ? Object.values(dati.campi)[0] : null;
  if (codice) {
    let lingua = "it";
    try { lingua = document.documentElement.lang || "it"; } catch {}
    // Dati non validi: in italiano il dettaglio del campo è più utile
    if (codice === "DATI_NON_VALIDI" && lingua === "it" && dettaglioCampo) return dettaglioCampo;
    const chiave = `errsrv_${codice}`;
    let testo = traduci(chiave);
    if (testo !== chiave) {
      for (const [nome, valore] of Object.entries(dati.parametri || {})) testo = testo.split(`{${nome}}`).join(String(valore));
      return testo;
    }
  }
  return dati?.messaggio || dettaglioCampo || `${traduci("err_generico")} (${status})`;
}

// ─────────────────────────────────────────────────────────────
// Chiamata HTTP generica con gestione errori
// ─────────────────────────────────────────────────────────────
// inSottofondo: chiamate che l'utente non ha chiesto (es. sincronizzazione):
// non fanno comparire l'avviso "il server si sta avviando".
async function richiesta(endpoint, { method = "GET", body, auth = false, inSottofondo = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    // Prova a rinnovare in automatico se il token è scaduto, invece di
    // far fallire subito la richiesta: l'utente non se ne accorge nemmeno,
    // a patto che il refresh token (valido 7 giorni) sia ancora buono.
    // Se il rinnovo non è possibile adesso (offline), la richiesta fallisce
    // come "server irraggiungibile" invece di partire senza token: un 401
    // in risposta chiuderebbe la sessione.
    const token = await tokenValido();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  let res;
  try {
    res = await (inSottofondo ? fetch : fetchConAvvisoAttesa)(`${BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    // Errore di rete: backend spento, non raggiungibile, o dispositivo offline
    throw new Error(traduci("err_server_irraggiungibile"));
  }

  // Prova a leggere il corpo JSON (può essere assente su 204)
  let dati = null;
  const testo = await res.text();
  if (testo) {
    try { dati = JSON.parse(testo); } catch { dati = null; }
  }

  if (!res.ok) {
    // 401 = il server non riconosce più questa sessione.
    // Succede quando il token è scaduto, l'account è stato disattivato
    // o la password è cambiata altrove. In tutti questi casi la sessione
    // locale è inutilizzabile: va cancellata subito, altrimenti l'app
    // continuerebbe a mostrare l'utente come connesso mentre ogni
    // operazione fallisce.
    if (res.status === 401 && auth) {
      cancellaSessione();
      // Avvisa l'applicazione, che potrà riportare l'utente al login
      try {
        window.dispatchEvent(new CustomEvent("spesasmart:sessione-scaduta"));
      } catch {}
      throw new Error(traduci("err_sessione_scaduta"));
    }

    const messaggio = messaggioErrore(dati, res.status);
    // Stato e corpo restano disponibili a chi deve distinguere i casi
    // (es. 409 della sincronizzazione, che porta la copia del server).
    const errore = new Error(messaggio);
    errore.status = res.status;
    errore.dati = dati;
    throw errore;
  }

  return dati;
}

// ─────────────────────────────────────────────────────────────
// ENDPOINT AUTENTICAZIONE
// ─────────────────────────────────────────────────────────────

/** POST /api/auth/registra */
export async function apiRegistra({ nome, cognome, email, password, confermaPassword, telefono, dataNascita }) {
  const resp = await richiesta("/auth/registra", {
    method: "POST",
    body: { nome, cognome, email, password, confermaPassword, telefono, dataNascita },
  });
  salvaSessione(resp);
  return resp.utente;
}

/** POST /api/auth/login */
export async function apiLogin({ email, password }) {
  const resp = await richiesta("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  salvaSessione(resp);
  return resp.utente;
}

/** POST /api/auth/logout */
export async function apiLogout() {
  // Il refresh token indica al server QUALE sessione chiudere: senza,
  // uscendo dal computer si verrebbe disconnessi anche dal telefono.
  const refresh = getRefreshToken();
  try {
    await richiesta("/auth/logout", {
      method: "POST",
      auth: true,
      body: refresh ? { refreshToken: refresh } : {},
    });
  } catch {
    // Anche se la chiamata fallisce, cancelliamo comunque la sessione locale
  }
  cancellaSessione();
}

/**
 * Rilegge il profilo dal server e aggiorna quello salvato sul dispositivo,
 * senza toccare i token della sessione.
 *
 * Serve dopo operazioni che cambiano i dati dell'utente lato server ma
 * non passano dal login, come la conferma dell'indirizzo email.
 */
export async function aggiornaProfiloLocale() {
  const aggiornato = await apiGetProfilo();
  try {
    localStorage.setItem(KEY_UTENTE, JSON.stringify(aggiornato));
    window.dispatchEvent(new CustomEvent("spesasmart:utente-cambiato"));
  } catch {}
  return aggiornato;
}

/** GET /api/utenti/me — profilo corrente dal backend */
export async function apiGetProfilo() {
  return richiesta("/utenti/me", { auth: true });
}

/** PUT /api/utenti/me — aggiorna profilo */
export async function apiAggiornaProfilo({ nome, cognome, telefono, dataNascita, avatarUrl }) {
  // Distingue "campo non modificato" da "campo da svuotare": il server
  // ignora i null (per non sovrascrivere ciò che non è stato toccato),
  // quindi per rimuovere davvero foto o data serve dirlo esplicitamente.
  const body = { nome, cognome, telefono };

  if (avatarUrl === null) body.rimuoviAvatar = true;
  else if (avatarUrl !== undefined) body.avatarUrl = avatarUrl;

  if (dataNascita === null || dataNascita === "") body.rimuoviDataNascita = true;
  else if (dataNascita !== undefined) body.dataNascita = dataNascita;

  const utente = await richiesta("/utenti/me", {
    method: "PUT",
    auth: true,
    body,
  });
  aggiornaUtenteSalvato(utente);
  return utente;
}

// ─────────────────────────────────────────────────────────────
// CARTE FEDELTÀ
// ─────────────────────────────────────────────────────────────

/** GET /api/carte — le carte dell'utente */
export async function apiGetCarte() {
  return richiesta("/carte", { auth: true });
}

/** POST /api/carte — aggiungi una carta */
export async function apiAggiungiCarta({ nome, codice, immagine, colore }) {
  return richiesta("/carte", {
    method: "POST",
    auth: true,
    body: { nome, codice, immagine, colore },
  });
}

/** DELETE /api/carte/{id} — elimina una carta */
export async function apiEliminaCarta(id) {
  return richiesta(`/carte/${id}`, { method: "DELETE", auth: true });
}

// ─────────────────────────────────────────────────────────────
// GRUPPI DI SPESA CONDIVISA
// ─────────────────────────────────────────────────────────────

/** GET /api/gruppi — i miei gruppi */
export async function apiGetGruppi() {
  return richiesta("/gruppi", { auth: true });
}

/** POST /api/gruppi — crea un nuovo gruppo */
export async function apiCreaGruppo(nome) {
  return richiesta("/gruppi", { method: "POST", auth: true, body: { nome } });
}

/** POST /api/gruppi/entra — entra con codice invito */
export async function apiEntraGruppo(codiceInvito) {
  return richiesta("/gruppi/entra", { method: "POST", auth: true, body: { codiceInvito } });
}

/** GET /api/gruppi/{id} — dettaglio con membri */
export async function apiDettaglioGruppo(id) {
  return richiesta(`/gruppi/${id}`, { auth: true });
}

/** DELETE /api/gruppi/{id}/esci — esci dal gruppo */
export async function apiEsciGruppo(id) {
  return richiesta(`/gruppi/${id}/esci`, { method: "DELETE", auth: true });
}

/** GET /api/gruppi/{id}/lista — lista condivisa */
export async function apiGetListaGruppo(id) {
  return richiesta(`/gruppi/${id}/lista`, { auth: true });
}

/** POST /api/gruppi/{id}/lista — aggiungi prodotto alla lista condivisa */
export async function apiAggiungiVoceGruppo(id, { nome, emoji, quantita }) {
  return richiesta(`/gruppi/${id}/lista`, { method: "POST", auth: true, body: { nome, emoji, quantita } });
}

/** PATCH /api/gruppi/{id}/lista/{voceId} — spunta/despunta */
export async function apiTogglePresoGruppo(id, voceId) {
  return richiesta(`/gruppi/${id}/lista/${voceId}`, { method: "PATCH", auth: true });
}

/** DELETE /api/gruppi/{id}/lista/{voceId} — elimina prodotto */
export async function apiEliminaVoceGruppo(id, voceId) {
  return richiesta(`/gruppi/${id}/lista/${voceId}`, { method: "DELETE", auth: true });
}

// ─────────────────────────────────────────────────────────────
// SPESA SMART — prezzi condivisi
// ─────────────────────────────────────────────────────────────

/** GET /api/prezzi/supermercati — lista catene disponibili (pubblico) */
export async function apiGetSupermercati() {
  return richiesta("/prezzi/supermercati");
}

/** GET /api/prezzi?prodottoId=..&citta=.. — prezzi aggregati (pubblico) */
export async function apiGetPrezzi(prodottoId, citta) {
  const q = new URLSearchParams({ prodottoId, citta }).toString();
  return richiesta(`/prezzi?${q}`);
}

/** POST /api/prezzi — inserisci un prezzo (autenticato) */
export async function apiInserisciPrezzo({ prodottoId, prodottoNome, supermercatoId, supermercatoNome, citta, prezzo, unita }) {
  return richiesta("/prezzi", {
    method: "POST",
    auth: true,
    body: { prodottoId, prodottoNome, supermercatoId, supermercatoNome, citta, prezzo, unita },
  });
}

// ─────────────────────────────────────────────────────────────
// GDPR — diritti sui propri dati
// ─────────────────────────────────────────────────────────────

/** GET /api/utenti/me/dati — scarica tutti i propri dati */
export async function apiEsportaDati() {
  return richiesta("/utenti/me/dati", { auth: true });
}

/** DELETE /api/utenti/me — elimina definitivamente l'account */
export async function apiCancellaAccount(password) {
  return richiesta("/utenti/me", { method: "DELETE", auth: true, body: { password } });
}

// ─────────────────────────────────────────────────────────────
// FRIGO CONDIVISO DEL GRUPPO
// ─────────────────────────────────────────────────────────────

export async function apiGetFrigoGruppo(gruppoId) {
  return richiesta(`/gruppi/${gruppoId}/frigo`, { auth: true });
}

export async function apiAggiungiAlFrigoGruppo(gruppoId, { nome, emoji, ripiano, tipo, quantita, scadenza }) {
  return richiesta(`/gruppi/${gruppoId}/frigo`, {
    method: "POST", auth: true,
    body: { nome, emoji, ripiano, tipo, quantita, scadenza },
  });
}

/**
 * Modifica un alimento del frigo di gruppo.
 * Si inviano solo i campi da cambiare: quelli omessi restano invariati.
 * Per togliere la scadenza serve rimuoviScadenza, perché non inviarla
 * significa "lasciala com'è".
 */
export async function apiAggiornaVoceFrigo(gruppoId, voceId, campi = {}) {
  return richiesta(`/gruppi/${gruppoId}/frigo/${voceId}`, {
    method: "PATCH", auth: true,
    body: campi,
  });
}

/** Segnala che un alimento è finito (o annulla la segnalazione). */
export async function apiSegnalaFinito(gruppoId, voceId) {
  return richiesta(`/gruppi/${gruppoId}/frigo/${voceId}/finito`, { method: "PATCH", auth: true });
}

export async function apiRimuoviDalFrigoGruppo(gruppoId, voceId) {
  return richiesta(`/gruppi/${gruppoId}/frigo/${voceId}`, { method: "DELETE", auth: true });
}

// ─────────────────────────────────────────────────────────────
// NOTIFICHE DEL GRUPPO
// ─────────────────────────────────────────────────────────────

export async function apiGetAttivita(gruppoId) {
  return richiesta(`/gruppi/${gruppoId}/attivita`, { auth: true });
}

export async function apiSegnaNotificheViste(gruppoId) {
  return richiesta(`/gruppi/${gruppoId}/attivita/viste`, { method: "POST", auth: true });
}

// ─────────────────────────────────────────────────────────────
// RECUPERO PASSWORD
// ─────────────────────────────────────────────────────────────

/** Chiede l'invio dell'email col link di recupero. */
export async function apiPasswordDimenticata(email) {
  return richiesta("/auth/password-dimenticata", { method: "POST", body: { email } });
}

/** Verifica che il link ricevuto sia ancora valido. */
export async function apiVerificaTokenReset(token) {
  return richiesta(`/auth/verifica-reset?token=${encodeURIComponent(token)}`);
}

/** Imposta la nuova password usando il token dell'email. */
export async function apiReimpostaPassword({ token, nuovaPassword, confermaPassword }) {
  return richiesta("/auth/reimposta-password", {
    method: "POST",
    body: { token, nuovaPassword, confermaPassword },
  });
}

// ─────────────────────────────────────────────────────────────
// VERIFICA INDIRIZZO EMAIL
// ─────────────────────────────────────────────────────────────

/** Conferma l'indirizzo usando il token ricevuto via email. */
export async function apiVerificaEmail(token) {
  return richiesta(`/auth/verifica-email?token=${encodeURIComponent(token)}`);
}

/** Chiede un nuovo collegamento di conferma. */
export async function apiRinviaVerifica() {
  return richiesta("/auth/rinvia-verifica", { method: "POST", auth: true });
}

// ─────────────────────────────────────────────────────────────
// DISPOSITIVI COLLEGATI
// ─────────────────────────────────────────────────────────────

/** Elenco dei dispositivi da cui l'account è connesso. */
export async function apiGetSessioni() {
  return richiesta("/sessioni", { auth: true });
}

/** Disconnette un singolo dispositivo. */
export async function apiDisconnettiSessione(sessioneId) {
  return richiesta(`/sessioni/${encodeURIComponent(sessioneId)}`, {
    method: "DELETE", auth: true,
  });
}

/** Disconnette tutti i dispositivi tranne quello in uso. */
export async function apiDisconnettiAltri() {
  return richiesta("/sessioni/altri", { method: "DELETE", auth: true });
}

// ─────────────────────────────────────────────────────────────
// Sincronizzazione tra dispositivi (vedi utils/sincronizzazione.js)
// ─────────────────────────────────────────────────────────────

/** GET /api/sync → { chiave: { valore, versione, aggiornatoIl } } */
export async function apiSyncLeggi() {
  return richiesta("/sync", { auth: true, inSottofondo: true });
}

/**
 * PUT /api/sync/{chiave}. In caso di conflitto lancia un errore con
 * status 409 e in .dati la copia del server ({ valore, versione }).
 */
export async function apiSyncSalva(chiave, valore, versioneBase) {
  return richiesta(`/sync/${encodeURIComponent(chiave)}`, {
    method: "PUT",
    body: { valore: valore ?? null, versioneBase: versioneBase ?? null },
    auth: true,
    inSottofondo: true,
  });
}
