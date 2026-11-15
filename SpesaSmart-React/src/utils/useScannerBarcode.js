import { useState, useRef, useCallback, useEffect } from "react";

/**
 * Lettura dei codici a barre tramite la fotocamera.
 *
 * Usa il lettore integrato nel browser (BarcodeDetector), disponibile
 * su Chrome e Edge per Android e desktop. Safari e Firefox non lo
 * supportano ancora: in quel caso l'app propone l'inserimento manuale.
 *
 * REQUISITO IMPORTANTE: la fotocamera funziona solo su connessioni
 * sicure (https) oppure in locale su localhost. Su http semplice il
 * browser blocca l'accesso, indipendentemente dai permessi concessi.
 */

/** Il browser sa leggere i codici a barre? */
export function scansioneDisponibile() {
  return typeof window !== "undefined" && "BarcodeDetector" in window;
}

/** Siamo su una connessione che permette l'uso della fotocamera? */
export function contestoSicuro() {
  if (typeof window === "undefined") return false;
  return window.isSecureContext === true;
}

/** Formati di codice usati dalle carte fedeltà. */
const FORMATI = [
  "ean_13", "ean_8",        // i più diffusi in Europa
  "code_128", "code_39",    // comuni sulle tessere
  "itf", "codabar",
  "upc_a", "upc_e",         // formato americano
  "qr_code",                // alcune catene usano il QR
];

export function useScannerBarcode() {
  const [attivo, setAttivo]       = useState(false);
  const [errore, setErrore]       = useState(null);
  const [risultato, setRisultato] = useState(null);

  const videoRef   = useRef(null);
  const streamRef  = useRef(null);
  const timerRef   = useRef(null);
  const lettoreRef = useRef(null);

  /** Spegne fotocamera e analisi. */
  const ferma = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setAttivo(false);
  }, []);

  /** Accende la fotocamera e comincia a cercare un codice. */
  const avvia = useCallback(async () => {
    setErrore(null);
    setRisultato(null);

    if (!contestoSicuro()) {
      setErrore("non_sicuro");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrore("fotocamera_non_supportata");
      return;
    }
    if (!scansioneDisponibile()) {
      setErrore("lettore_non_supportato");
      return;
    }

    try {
      // Preferisce la fotocamera posteriore, quella che si usa per inquadrare
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width:  { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      lettoreRef.current = new window.BarcodeDetector({ formats: FORMATI });
      setAttivo(true);

      // Analizza l'immagine più volte al secondo finché non trova un codice
      timerRef.current = setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState !== 4) return;
        try {
          const codici = await lettoreRef.current.detect(videoRef.current);
          if (codici.length > 0) {
            const c = codici[0];
            setRisultato({ valore: c.rawValue, formato: c.format });
            ferma();
          }
        } catch {
          // Un fotogramma non leggibile non è un errore: si riprova al giro dopo
        }
      }, 350);

    } catch (e) {
      switch (e.name) {
        case "NotAllowedError":
          setErrore("permesso_negato"); break;
        case "NotFoundError":
          setErrore("nessuna_fotocamera"); break;
        case "NotReadableError":
          setErrore("fotocamera_occupata"); break;
        default:
          setErrore("generico");
      }
      setAttivo(false);
    }
  }, [ferma]);

  // Spegne la fotocamera se il componente viene chiuso
  useEffect(() => ferma, [ferma]);

  const azzera = useCallback(() => {
    setRisultato(null);
    setErrore(null);
  }, []);

  return { videoRef, attivo, errore, risultato, avvia, ferma, azzera };
}

// ── Riconoscimento della catena dal codice ─────────────────────

/**
 * Alcune catene usano prefissi riconoscibili nei codici delle tessere.
 * È un aiuto per precompilare il nome, non una certezza: l'utente
 * può sempre correggerlo.
 */
const PREFISSI_NOTI = [
  { prefisso: "2000", nome: "Esselunga" },
  { prefisso: "2600", nome: "Conad" },
  { prefisso: "2700", nome: "Coop" },
  { prefisso: "9788", nome: null },       // codice libri, sicuramente non una carta
];

export function indovinaCatena(codice) {
  if (!codice) return null;
  const pulito = codice.replace(/\D/g, "");
  for (const p of PREFISSI_NOTI) {
    if (pulito.startsWith(p.prefisso)) return p.nome;
  }
  return null;
}
