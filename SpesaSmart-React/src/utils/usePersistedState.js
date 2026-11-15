import { useState, useEffect } from "react";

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
 */
export function usePersistedState(chiave, valoreIniziale) {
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

  // Se cambia l'utente connesso, ricarica i dati che gli appartengono
  useEffect(() => {
    const controlla = () => {
      const attuale = idUtenteCorrente();
      if (attuale !== utenteId) {
        setUtenteId(attuale);
        setValore(leggi(attuale));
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
    "ss_liked", "ss_piano_previsioni", "ss_colore_banner", "ss_citta",
  ];
  chiavi.forEach(k => {
    try { localStorage.removeItem(`${k}__u${uid}`); } catch {}
  });
}
