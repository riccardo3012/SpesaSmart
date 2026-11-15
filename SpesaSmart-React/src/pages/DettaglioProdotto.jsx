import { useState, useRef, useEffect } from "react";
import { COMMENTI_INIZIALI, INFO_PRODOTTO, getInfoTesto } from "../data/categorie";
import { getScheda } from "../data/schede";
import SchedaProdotto from "./SchedaProdotto";
import { iniziali } from "../utils/helpers";

export default function DettaglioProdotto({ prodotto, categoria, onBack, onAggiungi, onRimuovi, listaSpesa, utente, onLikeCommento, preferiti, togglePreferito }) {
  const immagini = [prodotto.emoji, prodotto.emoji, prodotto.emoji];
  const [slide, setSlide] = useState(0);
  const [commenti, setCommenti] = useState(COMMENTI_INIZIALI[prodotto.id] ?? []);
  const [testo, setTesto] = useState("");
  const [aggiunto, setAggiunto] = useState(listaSpesa.some(p => p.id === prodotto.id));
  const touchX = useRef(null);
  const isFav = preferiti.some(p => p.id === prodotto.id);
  const scheda = getScheda(prodotto.id);
  // Testo "Come riconoscerlo": la guida dettagliata se esiste, altrimenti il
  // consiglio d'acquisto della scheda, e solo in mancanza di entrambi quello generico.
  const testoGuida = INFO_PRODOTTO[prodotto.id] || scheda?.consiglio || getInfoTesto(prodotto.id, prodotto.nome, prodotto.emoji);

  const prev = () => setSlide(i => i === 0 ? immagini.length - 1 : i - 1);
  const next = () => setSlide(i => i === immagini.length - 1 ? 0 : i + 1);
  const onTS = e => { touchX.current = e.touches[0].clientX; };
  const onTE = e => {
    if (touchX.current === null) return;
    const d = touchX.current - e.changedTouches[0].clientX;
    if (d > 40) next(); else if (d < -40) prev();
    touchX.current = null;
  };
  useEffect(() => { const t = setTimeout(next, 4000); return () => clearTimeout(t); }, [slide]);

  const handleAggiungi = () => {
    if (aggiunto) {
      if (onRimuovi) onRimuovi(prodotto.id);
      setAggiunto(false);
    } else {
      onAggiungi({ ...prodotto });
      setAggiunto(true);
    }
  };

  const inviaCommento = () => {
    if (!testo.trim() || !utente) return;
    setCommenti(prev => [{ id: Date.now(), utente: utente.nome, iniziali: iniziali(utente.nome), avatar: utente.avatar, testo: testo.trim(), likes: 0, mioPiace: false, data: "Adesso" }, ...prev]);
    setTesto("");
  };

  const toggleLike = id => {
    if (!utente) return;
    setCommenti(prev => prev.map(c => {
      if (c.id !== id) return c;
      const liked = !c.mioPiace;
      const ag = { ...c, mioPiace: liked, likes: liked ? c.likes + 1 : c.likes - 1 };
      if (onLikeCommento) onLikeCommento({ ...ag, prodottoId: prodotto.id, prodottoNome: prodotto.nome, prodottoEmoji: prodotto.emoji }, liked);
      return ag;
    }));
  };

  const prodConCat = { ...prodotto, categoriaId: categoria.id, categoriaNome: categoria.nome, categoriaEmoji: categoria.emoji, categoriaColore: categoria.colore };

  return (
    <div className="dp-root">
      <div className="dp-floating-nav">
        <button className="dp-float-btn dp-float-back" onClick={onBack}>‹</button>
        <div className="dp-float-right">
          <button className="dp-float-btn dp-float-fav" onClick={() => togglePreferito(prodConCat)} title={isFav ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}>
            <span aria-hidden="true">{isFav ? "❤️" : "🤍"}</span>
          </button>
          <button className={`dp-float-btn dp-float-add ${aggiunto ? "dp-float-add--done" : ""}`} onClick={handleAggiungi} title={aggiunto ? "Rimuovi dalla lista" : "Aggiungi alla lista"}>
            <span aria-hidden="true">{aggiunto ? "✓" : "+"}</span>
          </button>
        </div>
      </div>

      <div className="dp-carosello" onTouchStart={onTS} onTouchEnd={onTE}>
        <div className="dp-carosello-track" style={{ transform: `translateX(-${slide * 100}%)` }}>
          {immagini.map((img, i) => (
            <div key={i} className="dp-carosello-slide">
              <span className="dp-carosello-emoji">{img}</span>
              <div className="dp-carosello-overlay"><span className="dp-carosello-cat">{categoria.emoji} {categoria.nome}</span></div>
            </div>
          ))}
        </div>
        <button className="dp-car-arrow dp-car-arrow--left" onClick={prev}>‹</button>
        <button className="dp-car-arrow dp-car-arrow--right" onClick={next}>›</button>
        <div className="dp-car-dots">{immagini.map((_, i) => <button key={i} className={`dp-car-dot ${i === slide ? "active" : ""}`} onClick={() => setSlide(i)} />)}</div>
      </div>

      <div className="dp-content">
        <div className="dp-header">
          <div><h1 className="dp-title">{prodotto.emoji} {prodotto.nome}</h1><p className="dp-subtitle">{scheda?.descrizione || prodotto.desc}</p></div>
          <span className="dp-cat-badge" style={{ background: categoria.colore + "22", color: categoria.colore }}>{categoria.emoji} {categoria.nome}</span>
        </div>

        <section className="dp-section">
          <h2 className="dp-section-title"><span className="dp-section-icon" aria-hidden="true">🔍</span>Come riconoscerlo</h2>
          <div className="dp-info-box"><pre className="dp-info-text">{testoGuida}</pre></div>
        </section>

        <SchedaProdotto scheda={scheda} />

        <section className="dp-section">
          <h2 className="dp-section-title">
            <span className="dp-section-icon" aria-hidden="true">💬</span>Commenti
            {commenti.length > 0 && <span className="dp-commenti-count">{commenti.length}</span>}
          </h2>

          {utente ? (
            <div className="dp-commento-form">
              <div className="dp-commento-form-avatar">
                {utente.avatar ? <img src={utente.avatar} alt="" className="dp-comm-avatar-img" /> : <span className="dp-comm-avatar-ini">{iniziali(utente.nome)}</span>}
              </div>
              <div className="dp-commento-form-right">
                <textarea className="dp-commento-textarea" placeholder={`Condividi la tua esperienza con ${prodotto.nome.toLowerCase()}…`} value={testo} onChange={e => setTesto(e.target.value)} rows={3} />
                <button className="dp-commento-invia" onClick={inviaCommento} disabled={!testo.trim()}>Pubblica</button>
              </div>
            </div>
          ) : (
            <div className="dp-commento-guest"><span aria-hidden="true">👤</span><p><strong>Accedi</strong> per lasciare un commento e mettere mi piace.</p></div>
          )}

          {commenti.length === 0 ? <div className="dp-commenti-empty">Ancora nessun commento. Sii il primo!</div> : (
            <ul className="dp-commenti-lista">
              {commenti.map(c => (
                <li key={c.id} className="dp-commento-item">
                  <div className="dp-comm-avatar">
                    {c.avatar ? <img src={c.avatar} alt="" className="dp-comm-avatar-img" /> : <span className="dp-comm-avatar-ini">{c.iniziali}</span>}
                  </div>
                  <div className="dp-comm-body">
                    <div className="dp-comm-top"><span className="dp-comm-nome">{c.utente}</span><span className="dp-comm-data">{c.data}</span></div>
                    <p className="dp-comm-testo">{c.testo}</p>
                    <button className={`dp-like-btn ${c.mioPiace ? "liked" : ""} ${!utente ? "disabled" : ""}`} onClick={() => toggleLike(c.id)} disabled={!utente}>
                      <span className="dp-like-icon" aria-hidden="true">{c.mioPiace ? "❤️" : "🤍"}</span>
                      <span className="dp-like-count">{c.likes}</span>
                      <span className="dp-like-label">{c.mioPiace ? "Ti piace" : "Mi piace"}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
