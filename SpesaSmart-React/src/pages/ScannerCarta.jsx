import { useState, useEffect } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import { useScannerBarcode, indovinaCatena, scansioneDisponibile, contestoSicuro } from "../utils/useScannerBarcode";

/**
 * Finestra per inquadrare e leggere il codice a barre di una tessera.
 *
 * Se la scansione non è possibile (browser non compatibile o connessione
 * non sicura), propone comunque l'inserimento manuale del numero.
 *
 * @param aperto      se la finestra è visibile
 * @param onChiudi    chiamata alla chiusura
 * @param onCodice    riceve { codice, catena } quando la lettura riesce
 */
export default function ScannerCarta({ aperto, onChiudi, onCodice }) {
  const { t } = useLingua();
  const { videoRef, attivo, errore, risultato, avvia, ferma, azzera } = useScannerBarcode();
  const [manuale, setManuale] = useState("");
  const [mostraManuale, setMostraManuale] = useState(false);

  useBloccoScroll(aperto);

  // Accende la fotocamera all'apertura, la spegne alla chiusura
  useEffect(() => {
    if (aperto) {
      setMostraManuale(false);
      setManuale("");
      azzera();
      avvia();
    } else {
      ferma();
    }
  }, [aperto]);

  // Quando la lettura riesce, restituisce il codice al chiamante
  useEffect(() => {
    if (risultato) {
      onCodice({
        codice: risultato.valore,
        catena: indovinaCatena(risultato.valore),
      });
      onChiudi();
    }
  }, [risultato]);

  if (!aperto) return null;

  // Messaggi comprensibili al posto dei codici tecnici
  const messaggioErrore = {
    non_sicuro:               t("scan_err_non_sicuro"),
    permesso_negato:          t("scan_err_permesso"),
    nessuna_fotocamera:       t("scan_err_nessuna"),
    fotocamera_occupata:      t("scan_err_occupata"),
    lettore_non_supportato:   t("scan_err_browser"),
    fotocamera_non_supportata: t("scan_err_browser"),
    generico:                 t("scan_err_generico"),
  }[errore];

  const confermaManuale = () => {
    const c = manuale.trim();
    if (!c) return;
    onCodice({ codice: c, catena: indovinaCatena(c) });
    onChiudi();
  };

  return (
    <div className="conferma-backdrop" onClick={onChiudi}>
      <div
        className="conferma-modal scanner-modal"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t("scan_titolo")}
      >

        {/* ── Caso 1: c'è un errore ── */}
        {errore && !mostraManuale ? (
          <>
            <div className="conferma-icon" aria-hidden="true">📷</div>
            <h3 className="conferma-titolo">{t("scan_problema")}</h3>
            <p className="conferma-testo">{messaggioErrore}</p>

            {errore === "permesso_negato" && (
              <div className="scan-aiuto">{t("scan_aiuto_permesso")}</div>
            )}
            {errore === "non_sicuro" && (
              <div className="scan-aiuto">{t("scan_aiuto_https")}</div>
            )}

            <button className="scan-btn-manuale" onClick={() => setMostraManuale(true)}><span aria-hidden="true">⌨️</span> {t("scan_inserisci_manuale")}
            </button>
            <button className="conferma-btn-annulla scan-btn-full" onClick={onChiudi}>
              {t("chiudi")}
            </button>
          </>

        /* ── Caso 2: inserimento manuale ── */
        ) : mostraManuale ? (
          <>
            <div className="conferma-icon" aria-hidden="true">⌨️</div>
            <h3 className="conferma-titolo">{t("scan_manuale_titolo")}</h3>
            <p className="conferma-testo">{t("scan_manuale_testo")}</p>
            <input
              className="auth-input scan-input-codice"
              type="text"
              inputMode="numeric"
              maxLength={50}
              placeholder="0000000000000"
              value={manuale}
              onChange={e => setManuale(e.target.value)}
              onKeyDown={e => e.key === "Enter" && confermaManuale()}
              autoFocus
            />
            <div className="conferma-azioni" style={{ marginTop: 16 }}>
              <button className="conferma-btn-annulla" onClick={onChiudi}>{t("annulla")}</button>
              <button
                className="conferma-btn-conferma"
                style={{ background: "var(--green)" }}
                onClick={confermaManuale}
                disabled={!manuale.trim()}
              >
                {t("salva")}
              </button>
            </div>
          </>

        /* ── Caso 3: fotocamera attiva ── */
        ) : (
          <>
            <h3 className="conferma-titolo">{t("scan_titolo")}</h3>
            <p className="conferma-testo">{t("scan_inquadra")}</p>

            <div className="scan-video-wrap">
              <video ref={videoRef} className="scan-video" playsInline muted />
              {/* Cornice che guida l'inquadratura */}
              <div className="scan-mirino">
                <span className="scan-angolo scan-angolo--tl" />
                <span className="scan-angolo scan-angolo--tr" />
                <span className="scan-angolo scan-angolo--bl" />
                <span className="scan-angolo scan-angolo--br" />
                {attivo && <span className="scan-linea" />}
              </div>
            </div>

            <button className="scan-btn-manuale" onClick={() => { ferma(); setMostraManuale(true); }}><span aria-hidden="true">⌨️</span> {t("scan_inserisci_manuale")}
            </button>
            <button className="conferma-btn-annulla scan-btn-full" onClick={onChiudi}>
              {t("annulla")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
