import { useLingua } from "../utils/i18n.jsx";

export default function CategoriaDettaglio({ categoria, onBack, onAggiungi, onRimuovi, onProdottoClick, listaSpesa, preferiti, togglePreferito }) {
  const { t } = useLingua();
  const inLista = id => listaSpesa.some(p => p.id === id);
  const isFav   = id => preferiti.some(p => p.id === id);

  return (
    <div className="cat-dettaglio">
      <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("torna_home")}</button>
      <div className="cat-header">
        <span className="cat-header-emoji">{categoria.emoji}</span>
        <div className="cat-header-info"><h1>{categoria.nome}</h1><p>{categoria.descrizione}</p></div>
      </div>
      <div className="guida-box">
        <h2><span aria-hidden="true">✅</span> {t("cat_come_scegliere")} {categoria.nome.toLowerCase()}</h2>
        <div className="guida-list">
          {categoria.guida.map((g, i) => (
            <div className="guida-item" key={i}>
              <span className="guida-item-icon" aria-hidden="true">{g.icon}</span>
              <div className="guida-item-text"><strong>{g.titolo}</strong><span>{g.testo}</span></div>
            </div>
          ))}
        </div>
      </div>
      <h2 className="prodotti-titolo"><span aria-hidden="true">🛒</span> {t("cat_prodotti_di")} {categoria.nome}</h2>
      <div className="prodotti-grid">
        {categoria.prodotti.map(p => (
          <div className="prodotto-card prodotto-card--clickable" key={p.id} onClick={() => onProdottoClick(p)}>
            <button className="prodotto-fav-btn" onClick={e => { e.stopPropagation(); togglePreferito({ ...p, categoriaId: categoria.id, categoriaNome: categoria.nome, categoriaEmoji: categoria.emoji, categoriaColore: categoria.colore }); }} title={isFav(p.id) ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}>
              <span aria-hidden="true">{isFav(p.id) ? "❤️" : "🤍"}</span>
            </button>
            {inLista(p.id) && <div className="prodotto-in-lista-badge"><span aria-hidden="true">✓</span> {t("in_lista")}</div>}
            <div className="prodotto-emoji">{p.emoji}</div>
            <div className="prodotto-nome">{p.nome}</div>
            <div className="prodotto-desc">{p.desc}</div>
            <div className="prodotto-hint">{t("cat_tocca_dettagli")} <span aria-hidden="true">→</span></div>
            <div className="prodotto-actions" onClick={e => e.stopPropagation()}>
              <button
                className={`btn-lista ${inLista(p.id) ? "aggiunto" : ""}`}
                onClick={() => inLista(p.id) ? onRimuovi?.(p.id) : onAggiungi({ ...p })}
                title={inLista(p.id) ? "Tocca per rimuovere dalla lista" : "Aggiungi alla lista"}
              >
                {inLista(p.id)
                  ? <><span aria-hidden="true">✓</span> {t("in_lista")}</>
                  : <><span aria-hidden="true">+</span> {t("lista_spesa")}</>}
              </button>

            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
