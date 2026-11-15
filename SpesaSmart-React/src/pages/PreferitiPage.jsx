import { useState } from "react";
import { useLingua } from "../utils/i18n.jsx";
import FinestraConferma from "./FinestraConferma";
import { useBloccoScroll } from "../utils/useBloccoScroll";

export default function PreferitiPage({ preferiti, togglePreferito, onAggiungi, onRimuovi, listaSpesa, onProdottoClick, onBack }) {
  const { t } = useLingua();
  const [daRimuovere, setDaRimuovere] = useState(null);

  // Blocca lo scorrimento della pagina quando un pannello è aperto
  useBloccoScroll(daRimuovere);

  const conferma = () => {
    if (!daRimuovere) return;
    togglePreferito(daRimuovere);
    setDaRimuovere(null);
  };

  return (
    <div className="pref-page">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <h1><span aria-hidden="true">❤️</span> {t("preferiti")}</h1>
      {preferiti.length === 0 ? <p className="empty-msg">{t("pref_vuoto")}<br />{t("pref_vuoto_sub")}</p> : (
        <div className="pref-griglia">
            {preferiti.map(p => {
              const inLista = listaSpesa.some(x => x.id === p.id);
              return (
                <div key={p.id} className="pref-card">
                  <button className="pref-card-remove" onClick={() => setDaRimuovere(p)} aria-label={`${t("rimuovi_preferito")}: ${p.nome}`}>
                    <span aria-hidden="true">✕</span>
                  </button>
                  <div className="pref-card-emoji-wrap" onClick={() => onProdottoClick(p)}>
                    <span className="pref-card-emoji">{p.emoji}</span>
                  </div>
                  <span className="pref-card-nome">{p.nome}</span>
                  <span className="pref-card-cat">{p.categoriaEmoji} {p.categoriaNome}</span>
                  <button
                    className="pref-card-btn"
                    style={inLista ? { background: "#3a7bd5" } : {}}
                    onClick={() => inLista ? onRimuovi?.(p.id) : onAggiungi(p)}
                    title={inLista ? "Tocca per rimuovere dalla lista" : "Aggiungi alla lista"}
                  >
                    {inLista ? t("in_lista") : t("agg_lista")}
                  </button>
                </div>
              );
            })}
        </div>
      )}

      {/* Conferma rimozione preferito (punto 7) */}
      {daRimuovere && (
        <FinestraConferma
          icona="💔"
          titolo={t("conferma_rimuovi_pref_titolo")}
          testo={`"${daRimuovere.nome}" ${t("conferma_rimuovi_pref_testo")}`}
          onChiudi={() => setDaRimuovere(null)}
        >
          <div className="conferma-azioni">
            <button className="conferma-btn-annulla" onClick={() => setDaRimuovere(null)}>
              {t("annulla")}
            </button>
            <button className="conferma-btn-conferma" onClick={conferma}>
              {t("conferma_elimina")}
            </button>
          </div>
        </FinestraConferma>
      )}
    </div>
  );
}
