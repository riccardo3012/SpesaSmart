import { useState, useEffect, useRef } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import { useDettatura, estraiProdotti, dettaturaDisponibile } from "../utils/useDettatura";

/**
 * Pulsante microfono per dettare i prodotti.
 *
 * Il testo riconosciuto viene ripulito dalle esitazioni del parlato
 * e mostrato all'utente per conferma prima di essere aggiunto.
 *
 * @param onConferma  riceve l'elenco dei prodotti confermati
 * @param titolo      intestazione della finestra (es. "Detta la lista")
 */
export default function PulsanteVocale({ onConferma, titolo }) {
  const { t, lingua } = useLingua();
  const { inAscolto, testo, errore, avvia, ferma, azzera } = useDettatura(
    { it: "it-IT", en: "en-US", fr: "fr-FR", es: "es-ES", de: "de-DE" }[lingua] || "it-IT"
  );

  const [pannelloAperto, setPannelloAperto] = useState(false);
  const [selezionati, setSelezionati] = useState([]);

  // Il focus deve entrare nel pannello appena si apre: senza, resta sul
  // pulsante del microfono e lo screen reader continua a leggere quello,
  // senza annunciare il messaggio comparso.
  const titoloPannello = useRef(null);

  useBloccoScroll(pannelloAperto);

  // Man mano che si parla, aggiorna l'elenco dei prodotti riconosciuti
  const prodotti = estraiProdotti(testo);

  // All'apertura, e quando compare un errore, si porta il focus sul
  // titolo del pannello: è il punto da cui lo screen reader legge
  // il messaggio appena comparso.
  useEffect(() => {
    if (!pannelloAperto) return;
    const timer = setTimeout(() => titoloPannello.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [pannelloAperto, errore]);

  // Di base sono tutti selezionati: l'utente toglie quelli sbagliati
  useEffect(() => {
    setSelezionati(prodotti.map((_, i) => i));
  }, [testo]);

  const apri = () => {
    azzera();
    setPannelloAperto(true);
    avvia();
  };

  const chiudi = () => {
    ferma();
    setPannelloAperto(false);
    azzera();
  };

  const conferma = () => {
    const scelti = prodotti.filter((_, i) => selezionati.includes(i));
    if (scelti.length > 0) onConferma(scelti);
    chiudi();
  };

  const toggle = (i) => {
    setSelezionati(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]);
  };

  // Se il browser non supporta il dettato, il pulsante non compare affatto
  if (!dettaturaDisponibile()) return null;

  // Messaggi d'errore comprensibili, al posto dei codici tecnici
  const messaggioErrore = {
    permesso_negato:    t("voce_err_permesso"),
    nessun_audio:       t("voce_err_silenzio"),
    rete:               t("voce_err_rete"),
    microfono_assente:  t("voce_err_microfono"),
    non_supportato:     t("voce_err_supporto"),
    generico:           t("voce_err_generico"),
  }[errore];

  return (
    <>
      <button
        className={`voce-btn ${inAscolto ? "ascolto" : ""}`}
        onClick={apri}
        title={t("voce_detta")}
        aria-label={t("voce_detta")}
      >
        <span aria-hidden="true">🎤</span>
      </button>

      {pannelloAperto && (
        <div className="conferma-backdrop" onClick={chiudi}>
          <div
            className="conferma-modal voce-modal"
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={titolo || t("voce_detta")}
          >

            {/* Errore: finestra centrata, non più testo che esce dallo schermo */}
            {errore ? (
              <>
                <div className="conferma-icon" aria-hidden="true">🎤</div>
                <h3 className="conferma-titolo" ref={titoloPannello} tabIndex={-1}>{t("voce_problema")}</h3>
                <p className="conferma-testo">{messaggioErrore}</p>
                {errore === "permesso_negato" && (
                  <div className="voce-aiuto">{t("voce_aiuto_permesso")}</div>
                )}
                <button className="conferma-btn-annulla voce-btn-full" onClick={chiudi}>
                  {t("chiudi")}
                </button>
              </>
            ) : (
              <>
                <div className={`voce-indicatore ${inAscolto ? "attivo" : ""}`}>
                  <span className="voce-onda" />
                  <span className="voce-onda" />
                  <span className="voce-onda" />
                </div>

                <h3 className="conferma-titolo" ref={titoloPannello} tabIndex={-1}>{titolo || t("voce_detta")}</h3>
                <p className="conferma-testo">
                  {inAscolto ? t("voce_parla") : t("voce_finito")}
                </p>

                {/* Quello che si sta dicendo */}
                {testo && <div className="voce-trascrizione">"{testo}"</div>}

                {/* Prodotti riconosciuti, da confermare */}
                {prodotti.length > 0 && (
                  <div className="voce-prodotti">
                    <div className="voce-prodotti-titolo">{t("voce_ho_capito")}</div>
                    {prodotti.map((p, i) => (
                      <button
                        key={i}
                        className={`voce-prodotto ${selezionati.includes(i) ? "scelto" : ""}`}
                        onClick={() => toggle(i)}
                        role="checkbox"
                        aria-checked={selezionati.includes(i)}
                        aria-label={p}
                      >
                        <span aria-hidden="true">{selezionati.includes(i) ? "☑️" : "⬜"}</span>
                        <span className="voce-prodotto-nome">{p}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="conferma-azioni" style={{ marginTop: 16 }}>
                  {inAscolto ? (
                    <button className="conferma-btn-annulla voce-btn-full" onClick={ferma}><span aria-hidden="true">⏹</span> {t("voce_stop")}
                    </button>
                  ) : (
                    <>
                      <button className="conferma-btn-annulla" onClick={chiudi}>
                        {t("annulla")}
                      </button>
                      {prodotti.length > 0 ? (
                        <button
                          className="conferma-btn-conferma"
                          style={{ background: "var(--green)" }}
                          onClick={conferma}
                          disabled={selezionati.length === 0}
                        >
                          {t("voce_aggiungi")} ({selezionati.length})
                        </button>
                      ) : (
                        <button
                          className="conferma-btn-conferma"
                          style={{ background: "var(--green)" }}
                          onClick={apri}
                        ><span aria-hidden="true">🎤</span> {t("voce_riprova")}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
