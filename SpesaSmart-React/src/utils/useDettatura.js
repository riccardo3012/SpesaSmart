import { useState, useRef, useCallback } from "react";

/**
 * Riconoscimento vocale per dettare la lista o il frigo.
 *
 * LIMITI DA CONOSCERE:
 * - Funziona su Chrome, Edge e Safari. Firefox non lo supporta.
 * - Richiede il permesso del microfono.
 * - Serve la connessione: il riconoscimento avviene sui server del
 *   browser, quindi offline non funziona.
 */

/** Il browser supporta il dettato? */
export function dettaturaDisponibile() {
  return typeof window !== "undefined" &&
         !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

// ── Pulizia del parlato ────────────────────────────────────────

/**
 * Parole di riempimento e tentennamenti da scartare.
 * Quando si detta a voce capita di dire "ehm", "allora", "poi anche",
 * e non ha senso ritrovarseli nella lista della spesa.
 */
const RIEMPITIVI = [
  "ehm", "ehmm", "mmm", "mh", "boh", "cioè", "praticamente",
  "allora", "dunque", "quindi", "poi", "e poi", "anche", "pure",
  "vediamo", "aspetta", "aspetti", "diciamo", "insomma", "niente",
  "ecco", "va bene", "ok", "okay", "senti", "guarda", "però",
  "mi serve", "mi servono", "serve", "servono", "voglio", "vorrei",
  "prendi", "prendo", "compra", "compro", "comprare", "aggiungi",
  "metti", "segna", "devo comprare", "bisogna comprare",
  "un po' di", "un po di", "della", "dello", "delle", "degli",
  "del", "dei", "un", "uno", "una", "il", "lo", "la", "i", "gli", "le",
];

/**
 * Trasforma quello che è stato detto in un elenco di prodotti puliti.
 *
 * Esempio: "allora ehm mi serve del latte, poi il pane e anche due mele"
 *       → ["latte", "pane", "due mele"]
 */
export function estraiProdotti(testo) {
  if (!testo) return [];

  // Alcune espressioni segnalano un ripensamento: quello che viene
  // prima va scartato. "le banane cioè no i pomodori" → "i pomodori"
  let pulito = testo.toLowerCase();
  const ripensamenti = /\b(cioè no|anzi no|anzi|no aspetta|no scusa|volevo dire)\b/;
  if (ripensamenti.test(pulito)) {
    pulito = pulito.split(ripensamenti).pop();
  }

  // Separa sulle pause naturali del parlato
  const pezzi = pulito
    .replace(/\b(e poi|poi anche|e anche|ed anche)\b/g, ",")
    .split(/[,;.]|\se\s/);

  const prodotti = [];

  for (let pezzo of pezzi) {
    let parole = pezzo.trim().split(/\s+/).filter(Boolean);

    // Toglie i riempitivi solo se stanno all'inizio:
    // "il latte" → "latte", ma "olio di oliva" resta intero
    let cambiato = true;
    while (cambiato && parole.length > 0) {
      cambiato = false;
      for (const r of RIEMPITIVI) {
        const rp = r.split(" ");
        if (parole.length > rp.length &&
            parole.slice(0, rp.length).join(" ") === r) {
          parole = parole.slice(rp.length);
          cambiato = true;
          break;
        }
      }
    }

    const nome = parole.join(" ").trim();

    // Scarta i frammenti troppo corti o che sono solo riempitivi
    if (nome.length < 2) continue;
    if (RIEMPITIVI.includes(nome)) continue;

    // Prima lettera maiuscola
    prodotti.push(nome.charAt(0).toUpperCase() + nome.slice(1));
  }

  // Rimuove i doppioni mantenendo l'ordine
  return [...new Set(prodotti)];
}

// ── Hook per il riconoscimento ─────────────────────────────────

/**
 * Gestisce l'ascolto del microfono.
 *
 * Restituisce: stato dell'ascolto, testo riconosciuto, eventuale errore
 * e le funzioni per avviare e fermare.
 */
export function useDettatura(lingua = "it-IT") {
  const [inAscolto, setInAscolto]   = useState(false);
  const [testo, setTesto]           = useState("");
  const [errore, setErrore]         = useState(null);
  const riconoscitore               = useRef(null);

  const avvia = useCallback(() => {
    setErrore(null);
    setTesto("");

    if (!dettaturaDisponibile()) {
      setErrore("non_supportato");
      return;
    }

    const Riconoscimento = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new Riconoscimento();
    r.lang = lingua;
    r.continuous = true;        // continua ad ascoltare tra una pausa e l'altra
    r.interimResults = true;    // mostra il testo mentre si parla
    r.maxAlternatives = 1;

    r.onresult = (evento) => {
      let completo = "";
      for (let i = 0; i < evento.results.length; i++) {
        completo += evento.results[i][0].transcript + " ";
      }
      setTesto(completo.trim());
    };

    r.onerror = (evento) => {
      // I codici che arrivano dal browser, tradotti in casi che sappiamo gestire
      switch (evento.error) {
        case "not-allowed":
        case "service-not-allowed":
          setErrore("permesso_negato"); break;
        case "no-speech":
          setErrore("nessun_audio"); break;
        case "network":
          setErrore("rete"); break;
        case "audio-capture":
          setErrore("microfono_assente"); break;
        default:
          setErrore("generico");
      }
      setInAscolto(false);
    };

    r.onend = () => setInAscolto(false);

    try {
      r.start();
      riconoscitore.current = r;
      setInAscolto(true);
    } catch {
      setErrore("generico");
      setInAscolto(false);
    }
  }, [lingua]);

  const ferma = useCallback(() => {
    try { riconoscitore.current?.stop(); } catch {}
    setInAscolto(false);
  }, []);

  const azzera = useCallback(() => {
    setTesto("");
    setErrore(null);
  }, []);

  return { inAscolto, testo, errore, avvia, ferma, azzera };
}
