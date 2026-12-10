import { useState, useEffect, useRef } from "react";
import { allinea, invia, leggiMeta, uguali, unisci, cancellaMeta, RITARDO_INVIO_MS } from "./sincronizzazione";

/**
 * Restituisce l'identificativo dell'utente attualmente connesso,
 * oppure "ospite" se nessuno ha effettuato l'accesso.
 *
 * Serve a tenere separati i dati di persone diverse che usano
 * lo stesso dispositivo: senza questo, chi accede dopo vedrebbe
 * la lista e il frigo di chi c'era prima.
 */
export function idUtenteCorrente() {
  try {
    const raw = localStorage.getItem("spesasmart_utente");
    if (!raw) return "ospite";
    const u = JSON.parse(raw);
    return u && u.id ? String(u.id) : "ospite";
  } catch {
    return "ospite";
  }
}

/** Costruisce la chiave completa, distinta per utente. */
function chiaveCompleta(chiave) {
  return `${chiave}__u${idUtenteCorrente()}`;
}

/**
 * Come useState, ma salva il valore nel browser separatamente
 * per ogni utente. I dati sopravvivono al ricaricamento della
 * pagina e non si mescolano tra account diversi.
 *
 * Con { sincronizza: "nome" } e un utente collegato, il valore viene
 * anche sincronizzato tra i suoi dispositivi (utils/sincronizzazione.js).
 * Al primo accesso, quanto inserito senza account passa all'account.
 */
export function usePersistedState(chiave, valoreIniziale, { sincronizza = null } = {}) {
  const [utenteId, setUtenteId] = useState(idUtenteCorrente);

  const leggi = (uid) => {
    try {
      const salvato = localStorage.getItem(`${chiave}__u${uid}`);
      return salvato !== null ? JSON.parse(salvato) : valoreIniziale;
    } catch {
      return valoreIniziale;
    }
  };

  const [valore, setValore] = useState(() => leggi(utenteId));

  // Valore più recente, leggibile subito anche da codice asincrono
  // (la sincronizzazione) senza aspettare il prossimo render.
  const valoreRef = useRef(valore);
  valoreRef.current = valore;

  // Se cambia l'utente connesso, ricarica i dati che gli appartengono
  useEffect(() => {
    const controlla = () => {
      const attuale = idUtenteCorrente();
      if (attuale !== utenteId) {
        let nuovo = leggi(attuale);
        // Primo accesso da ospite: quanto inserito senza account passa
        // all'account (unito a quello che c'è già), e l'ospite si svuota.
        if (sincronizza && utenteId === "ospite" && attuale !== "ospite") {
          const ospite = leggi("ospite");
          if (!uguali(ospite, valoreIniziale)) {
            nuovo = unisci(null, nuovo, ospite);
            try {
              localStorage.setItem(`${chiave}__u${attuale}`, JSON.stringify(nuovo));
              localStorage.removeItem(`${chiave}__uospite`);
            } catch {}
          }
        }
        setUtenteId(attuale);
        setValore(nuovo);
      }
    };
    // Reagisce subito a login, logout e cancellazione account,
    // senza aspettare il controllo periodico
    window.addEventListener("focus", controlla);
    window.addEventListener("spesasmart:utente-cambiato", controlla);
    window.addEventListener("spesasmart:sessione-scaduta", controlla);
    const timer = setInterval(controlla, 2000);
    return () => {
      window.removeEventListener("focus", controlla);
      window.removeEventListener("spesasmart:utente-cambiato", controlla);
      window.removeEventListener("spesasmart:sessione-scaduta", controlla);
      clearInterval(timer);
    };
  }, [utenteId, chiave]);

  // Salva a ogni modifica, sotto la chiave dell'utente corrente.
  //
  // Nota: si rilegge l'utente al momento del salvataggio invece di usare
  // quello memorizzato. Tra il cambio di account e l'aggiornamento dello
  // stato interno passa un istante, e senza questo controllo i dati di
  // una persona finirebbero salvati sotto la chiave di un'altra.
  useEffect(() => {
    const attuale = idUtenteCorrente();
    if (attuale !== utenteId) {
      // L'utente è cambiato ma lo stato non si è ancora allineato:
      // meglio non scrivere nulla che scrivere nel posto sbagliato.
      return;
    }
    try {
      localStorage.setItem(`${chiave}__u${attuale}`, JSON.stringify(valore));
    } catch {
      // spazio esaurito o archiviazione non disponibile: ignoriamo
    }
  }, [chiave, valore, utenteId]);

  // ── Sincronizzazione (solo con utente collegato) ─────────────

  // Scarica e unisce all'avvio, al cambio di utente, quando l'app torna
  // in primo piano e quando torna la rete.
  useEffect(() => {
    if (!sincronizza || utenteId === "ospite") return;
    let attivo = true;
    const uid = utenteId;
    const applica = (v) => {
      if (!attivo || idUtenteCorrente() !== uid) return;
      valoreRef.current = v;
      setValore(v);
    };
    const allineaOra = () => {
      if (document.visibilityState === "hidden") return;
      allinea({ uid, chiave: sincronizza, leggiLocale: () => valoreRef.current, applica, valoreIniziale });
    };
    allineaOra();
    window.addEventListener("focus", allineaOra);
    window.addEventListener("online", allineaOra);
    document.addEventListener("visibilitychange", allineaOra);
    return () => {
      attivo = false;
      window.removeEventListener("focus", allineaOra);
      window.removeEventListener("online", allineaOra);
      document.removeEventListener("visibilitychange", allineaOra);
    };
  }, [utenteId, sincronizza]);

  // Dopo una modifica fatta qui, la invia (con un breve ritardo, così più
  // tocchi di fila partono insieme).
  useEffect(() => {
    if (!sincronizza || utenteId === "ospite" || idUtenteCorrente() !== utenteId) return;
    const meta = leggiMeta(utenteId, sincronizza);
    if (meta ? uguali(valore, meta.base) : uguali(valore, valoreIniziale)) return;
    const uid = utenteId;
    const timer = setTimeout(() => {
      invia({
        uid,
        chiave: sincronizza,
        leggiLocale: () => valoreRef.current,
        applica: (v) => {
          if (idUtenteCorrente() !== uid) return;
          valoreRef.current = v;
          setValore(v);
        },
      });
    }, RITARDO_INVIO_MS);
    return () => clearTimeout(timer);
  }, [valore, utenteId, sincronizza]);

  return [valore, setValore];
}

/**
 * Cancella tutti i dati personali salvati sul dispositivo.
 * Da chiamare quando si elimina l'account.
 */
export function cancellaDatiLocali(utenteId = null) {
  const uid = utenteId || idUtenteCorrente();
  const chiavi = [
    "ss_lista", "ss_casa", "ss_storia", "ss_preferiti", "ss_frigo", "ss_spesa_presi",
    "ss_liked", "ss_piano_previsioni", "ss_consumi", "ss_piano_pasti", "ss_piano_pranzo", "ss_colore_banner", "ss_citta",
  ];
  chiavi.forEach(k => {
    try { localStorage.removeItem(`${k}__u${uid}`); } catch {}
  });
  cancellaMeta(uid);
}
