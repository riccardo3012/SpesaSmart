import { useState, useRef, useEffect } from "react";
import { TUTTI_I_PRODOTTI } from "../data/categorie";
import { useLingua } from "../utils/i18n.jsx";

export default function RicercaGlobale({ preferiti, togglePreferito, onProdottoClick, listaSpesa, onAggiungi, onRimuovi, onClose }) {
  const { t } = useLingua();
  const [q, setQ] = useState("");
  const inputRef = useRef();

  useEffect(() => { inputRef.current?.focus(); }, []);

  const risultati = q.trim().length < 1 ? [] : (() => {
    const query = q.trim().toLowerCase();
    // Match se il nome (o una delle sue parole) INIZIA con la query
    const iniziaCon = (testo) =>
      testo.toLowerCase().split(/\s+/).some(parola => parola.startsWith(query));
    return TUTTI_I_PRODOTTI
      .filter(p => iniziaCon(p.nome) || iniziaCon(p.categoriaNome))
      .slice(0, 20);
  })();

  return (
    <div className="search-modal-backdrop" onClick={onClose}>
      <div className="search-modal" onClick={e => e.stopPropagation()}>
        <div className="search-input-wrap">
          <input ref={inputRef} className="search-input" placeholder={t("cerca_alimento")} value={q} onChange={e => setQ(e.target.value)} />
          <button className="search-close" onClick={onClose} aria-label={t("chiudi")}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <div className="search-results">
          {q.trim().length > 0 && risultati.length === 0 && (
            <div className="search-empty">{t("nessun_risultato")} "{q}"</div>
          )}
          {q.trim().length === 0 && (
            <div className="search-empty">{t("digita_nome")}</div>
          )}
          {risultati.map(p => {
            const fav = preferiti.some(x => x.id === p.id);
            const inLista = listaSpesa.some(x => x.id === p.id);
            return (
              <div key={p.id} className="search-result-item">
                <span className="search-result-emoji">{p.emoji}</span>
                <div className="search-result-text" onClick={() => { onProdottoClick(p); onClose(); }}>
                  <div className="search-result-nome">{p.nome}</div>
                  <div className="search-result-cat">{p.categoriaEmoji} {p.categoriaNome}</div>
                </div>
                <button className="search-fav" onClick={() => togglePreferito(p)} title={fav ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}>
                  <span aria-hidden="true">{fav ? "❤️" : "🤍"}</span>
                </button>
                <button
                  style={{ background: inLista ? "#3a7bd5" : "var(--green)", color: "#fff", border: "none", borderRadius: "8px", padding: "6px 10px", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}
                  onClick={() => inLista ? onRimuovi?.(p.id) : onAggiungi(p)}
                  title={inLista ? "Tocca per rimuovere" : "Aggiungi alla lista"}
                >
                  <span aria-hidden="true">{inLista ? "✓" : "+ Lista"}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
