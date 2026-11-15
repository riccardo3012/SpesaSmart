import { useState } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";

export default function StoriaSpesa({ storia, setStoria, onBack, onVaiLista }) {
  const { t } = useLingua();
  const [aperto, setAperto] = useState(null);

  const [modalitaSelezione, setModalitaSelezione] = useState(false);
  const [selezionati, setSelezionati] = useState([]);   // array di ts selezionati
  const [confermaElimina, setConfermaElimina] = useState(false);

  // Blocca lo scorrimento della pagina quando un pannello è aperto
  useBloccoScroll(confermaElimina);

  const fmt = ts => new Date(ts).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  const toggleSelezione = ts => {
    setSelezionati(prev => prev.includes(ts) ? prev.filter(x => x !== ts) : [...prev, ts]);
  };

  const annullaSelezione = () => {
    setModalitaSelezione(false);
    setSelezionati([]);
  };

  const eliminaSelezionati = () => {
    setStoria(prev => prev.filter(s => !selezionati.includes(s.ts)));
    setSelezionati([]);
    setModalitaSelezione(false);
    setConfermaElimina(false);
  };

  return (
    <div className="storia-page">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <h1><span aria-hidden="true">📜</span> {t("storia_spesa")}</h1>
      {storia.length === 0 ? (
        <div className="storia-vuota-box">
          <span className="storia-vuota-emoji" aria-hidden="true">🧾</span>
          <p className="storia-vuota-testo">{t("storia_vuota")}<br />{t("storia_vuota_sub")}</p>
          {/*
            role="link" e non un pulsante: questo comando porta a un'altra
            sezione dell'app invece di compiere un'azione sulla schermata
            corrente. Chi usa uno screen reader distingue le due cose e si
            aspetta di essere portato altrove.
          */}
          <button
            className="storia-vuota-cta"
            onClick={onVaiLista}
            role="link"
          >
            <span aria-hidden="true">🛒</span> {t("storia_vai_lista")}
          </button>
        </div>
      ) : (
        <>
          {/* Barra azioni: attiva selezione o gestisci selezione attiva */}
          {!modalitaSelezione ? (
            <button className="storia-seleziona-btn" onClick={() => setModalitaSelezione(true)}><span aria-hidden="true">☑️</span> {t("seleziona_da_eliminare")}
            </button>
          ) : (
            <div className="storia-selezione-bar">
              <span className="storia-selezione-count">{selezionati.length} {t("selezionati")}</span>
              <div className="storia-selezione-azioni">
                <button className="storia-annulla-btn" onClick={annullaSelezione}>{t("annulla")}</button>
                <button className="storia-elimina-btn" disabled={selezionati.length === 0} onClick={() => setConfermaElimina(true)}><span aria-hidden="true">🗑️</span> {t("elimina")} ({selezionati.length})
                </button>
              </div>
            </div>
          )}

          <ul className="storia-lista">
            {storia.map((s, i) => (
              <li key={s.ts} className={`storia-item ${modalitaSelezione && selezionati.includes(s.ts) ? "storia-item--selezionato" : ""}`}>
                <div className="storia-item-header" onClick={() => modalitaSelezione ? toggleSelezione(s.ts) : setAperto(aperto === i ? null : i)}>
                  {modalitaSelezione && (
                    <span className="storia-checkbox" role="checkbox"
                          aria-checked={selezionati.includes(s.ts)}
                          aria-label={t("seleziona_spesa")}>
                      <span aria-hidden="true">{selezionati.includes(s.ts) ? "☑️" : "⬜"}</span>
                    </span>
                  )}
                  <div className="storia-item-meta">
                    <div className="storia-item-data">{fmt(s.ts)}</div>
                    <div className="storia-item-count">{s.presi != null ? `${s.presi}/${s.totale ?? s.items.length}` : s.items.length} prodott{(s.totale ?? s.items.length) === 1 ? "o" : "i"}{s.presi != null && s.presi < (s.totale ?? s.items.length) ? ` · ${t("presi")}` : ""}{s.costo != null ? ` · <span aria-hidden="true">💶</span> ${s.costo.toFixed(2)}€` : ""}</div>
                  </div>
                  {!modalitaSelezione && <span className="storia-item-badge"><span aria-hidden="true">✅</span> {t("completata")}</span>}
                  {!modalitaSelezione && <span className="storia-item-toggle" aria-hidden="true">{aperto === i ? "▲" : "▼"}</span>}
                </div>
                {aperto === i && !modalitaSelezione && (
                  <div className="storia-item-body">
                    {s.items.map(p => (
                      <div key={p.id} className={`storia-prod ${p.preso === false ? "storia-prod--non-preso" : ""}`}>
                        <span className="storia-prod-emoji" aria-hidden="true">{p.preso === false ? "⬜" : "✅"}</span>
                    <span className="solo-lettori">
                      {p.preso === false ? t("non_preso") : t("preso")}
                    </span>
                        <span className="storia-prod-nome">{p.nome}</span>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Pop-up conferma eliminazione selezionati (punto 7) */}
      {confermaElimina && (
        <div className="conferma-backdrop" onClick={() => setConfermaElimina(false)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🗑️</div>
            <h3 className="conferma-titolo">{t("conferma_elimina_storia_titolo")}</h3>
            <p className="conferma-testo">
              {selezionati.length} {selezionati.length === 1 ? t("spesa_singolare") : t("spesa_plurale")} {t("conferma_elimina_storia_testo")}
            </p>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setConfermaElimina(false)}>{t("annulla")}</button>
              <button className="conferma-btn-conferma" onClick={eliminaSelezionati}>{t("conferma_elimina")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
