/**
 * Sincronizzazione dei dati personali tra i dispositivi (vedi /api/sync).
 *
 * Il telefono resta la memoria principale: l'app funziona anche offline e
 * il server conserva una copia. Per ogni chiave si ricorda, sul dispositivo:
 *   - versione: l'ultima versione del server che conosciamo
 *   - base:     il valore che il server aveva a quella versione
 *
 * Con la base si capisce CHI ha cambiato cosa: se una voce è uguale alla
 * base l'ha modificata solo l'altro dispositivo, se è diversa l'abbiamo
 * modificata noi. Così le modifiche di due dispositivi si uniscono invece
 * di sovrascriversi, e le voci tolte non ricompaiono.
 */
import { apiSyncLeggi, apiSyncSalva } from "./api";

const RITARDO_INVIO_MS = 1500;
const VALIDITA_LETTURA_MS = 3000;
const TENTATIVI_MASSIMI = 3;

// L'unione delle modifiche sta in unione.js (senza dipendenze, provata con npm test).
import { uguali, unisci } from "./unione.js";
export { uguali, unisci };

// ── Stato di sincronizzazione sul dispositivo ──────────────────

const chiaveMeta = (uid) => `ss_sync__u${uid}`;

export function leggiMeta(uid, chiave) {
  try {
    const tutto = JSON.parse(localStorage.getItem(chiaveMeta(uid)) || "{}");
    return tutto[chiave] ?? null;
  } catch {
    return null;
  }
}

function scriviMeta(uid, chiave, meta) {
  try {
    const tutto = JSON.parse(localStorage.getItem(chiaveMeta(uid)) || "{}");
    tutto[chiave] = meta;
    localStorage.setItem(chiaveMeta(uid), JSON.stringify(tutto));
  } catch {}
}

export function cancellaMeta(uid) {
  try { localStorage.removeItem(chiaveMeta(uid)); } catch {}
}

// ── Lettura (una sola richiesta anche se più chiavi la chiedono) ─

// Tutto ciò che resta in memoria (copia scaricata, richiesta in corso, coda
// degli invii) è legato all'utente: chi accede dopo sullo stesso dispositivo
// non deve mai ricevere o inviare i dati di chi c'era prima.

/** Id dell'utente collegato, oppure "ospite". */
export function uidCorrente() {
  try {
    const u = JSON.parse(localStorage.getItem("spesasmart_utente") || "null");
    return u && u.id ? String(u.id) : "ospite";
  } catch {
    return "ospite";
  }
}

const UTENTE_CAMBIATO = "utente cambiato";
const letture = new Map(); // uid → { quando, dati, inCorso }

function scaricaTutto(uid) {
  if (uidCorrente() !== uid) return Promise.reject(new Error(UTENTE_CAMBIATO));
  const c = letture.get(uid) ?? { quando: 0, dati: null, inCorso: null };
  letture.set(uid, c);
  if (Date.now() - c.quando < VALIDITA_LETTURA_MS) return Promise.resolve(c.dati);
  if (!c.inCorso) {
    c.inCorso = apiSyncLeggi()
      .then((dati) => {
        // Risposta arrivata dopo un cambio di account: la si scarta.
        if (uidCorrente() !== uid) throw new Error(UTENTE_CAMBIATO);
        c.quando = Date.now();
        c.dati = dati || {};
        return c.dati;
      })
      .finally(() => { c.inCorso = null; });
  }
  return c.inCorso;
}

const invalidaLettura = (uid) => { const c = letture.get(uid); if (c) c.quando = 0; };

// Un invio alla volta per chiave: il secondo parte dalla versione del primo.
const coda = {};
const inCoda = (uid, chiave, lavoro) => {
  const k = `${uid}:${chiave}`;
  const prossimo = (coda[k] || Promise.resolve()).then(lavoro, lavoro);
  coda[k] = prossimo.catch(() => {});
  return prossimo;
};

/**
 * Invia il valore locale. Se un altro dispositivo ha salvato nel frattempo
 * (409), unisce le modifiche, aggiorna il dispositivo e riprova.
 *
 * @param leggiLocale funzione che restituisce il valore locale attuale
 * @param applica     funzione che sostituisce il valore locale
 */
export function invia({ uid, chiave, leggiLocale, applica }) {
  return inCoda(uid, chiave, async () => {
    for (let tentativo = 0; tentativo < TENTATIVI_MASSIMI; tentativo++) {
      // Se nel frattempo è cambiato l'account, i dati di questo utente non
      // vanno più inviati (partirebbero con le credenziali dell'altro).
      if (uidCorrente() !== uid) return;
      const meta = leggiMeta(uid, chiave);
      const valore = leggiLocale();
      if (meta && uguali(valore, meta.base)) return; // niente di nuovo da inviare
      try {
        const r = await apiSyncSalva(chiave, valore, meta ? meta.versione : null);
        scriviMeta(uid, chiave, { versione: r.versione, base: r.valore });
        invalidaLettura(uid);
        return;
      } catch (e) {
        if (e.status !== 409) return; // offline o errore: si riprova al prossimo allineamento
        let copia = e.dati && "versione" in e.dati ? e.dati : null;
        if (!copia) {
          invalidaLettura(uid);
          try { copia = (await scaricaTutto(uid))[chiave]; } catch { return; }
          if (!copia) continue;
        }
        const unito = unisci(meta ? meta.base : null, leggiLocale(), copia.valore);
        scriviMeta(uid, chiave, { versione: copia.versione, base: copia.valore });
        applica(unito);
      }
    }
  });
}

/**
 * Allinea il dispositivo con il server: scarica, unisce le modifiche
 * fatte altrove e, se qui c'è qualcosa di nuovo, lo invia.
 */
export async function allinea({ uid, chiave, leggiLocale, applica, valoreIniziale }) {
  let dati;
  try {
    dati = await scaricaTutto(uid);
  } catch {
    return; // offline: si riproverà
  }
  const copia = dati[chiave];
  const meta = leggiMeta(uid, chiave);

  if (copia) {
    if (!meta || meta.versione !== copia.versione) {
      const unito = unisci(meta ? meta.base : null, leggiLocale(), copia.valore);
      scriviMeta(uid, chiave, { versione: copia.versione, base: copia.valore });
      if (!uguali(unito, leggiLocale())) applica(unito);
    }
  } else if (uguali(leggiLocale(), valoreIniziale)) {
    return; // niente sul server e niente qui
  }
  // Modifiche locali non ancora inviate (fatte offline o prima di accedere)
  const aggiornato = leggiMeta(uid, chiave);
  if (!aggiornato || !uguali(leggiLocale(), aggiornato.base)) {
    await invia({ uid, chiave, leggiLocale, applica });
  }
}

export { RITARDO_INVIO_MS };
