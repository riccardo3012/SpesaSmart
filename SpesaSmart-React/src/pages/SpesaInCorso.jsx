import { useState } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";

/**
 * Modalità "spesa in corso": mostra la lista creata e permette di spuntare
 * cosa si è preso. I prodotti presi vengono OSCURATI (barrati/sbiaditi),
 * non rimossi — così si possono riattivare in caso di errore.
 */
export default function SpesaInCorso({ lista, onFine, onAnnulla, presi: presiEsterni, setPresi: setPresiEsterni }) {
  const { t } = useLingua();
  // Id dei prodotti presi. Se l'App li passa, vivono lì e restano salvati
  // anche uscendo dalla schermata (la Home mostra "8 di 13 presi");
  // altrimenti si usa uno stato locale come prima.
  const [presiLocali, setPresiLocali] = useState([]);
  const presi = presiEsterni ?? presiLocali;
  const setPresi = setPresiEsterni ?? setPresiLocali;

  const [confermaFine, setConfermaFine] = useState(false);
  const [totaleSpeso, setTotaleSpeso] = useState("");

  // Blocca lo scorrimento della pagina quando un pannello è aperto
  useBloccoScroll(confermaFine);

  const togglePreso = (id) => {
    setPresi(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const totale = lista.length;
  const numPresi = presi.length;
  const prog = totale ? Math.round((numPresi / totale) * 100) : 0;
  const tuttiPresi = totale > 0 && numPresi === totale;

  return (
    <div className="spesa-corso-page">
      {/*
        Titolo e istruzione formano un blocco unico: sono due frasi che
        hanno senso solo insieme ("Spesa in corso — spunta ciò che
        prendi"). Lette separatamente costringono a due passaggi per
        capire dove ci si trova e cosa fare.
      */}
      <div
        className="spesa-corso-header"
        role="group"
        aria-labelledby="spesa-corso-titolo spesa-corso-istruzione"
      >
        <h1 className="spesa-corso-title" id="spesa-corso-titolo">
          <span aria-hidden="true">🛒</span> {t("spesa_in_corso")}
        </h1>
        <p className="spesa-corso-sub" id="spesa-corso-istruzione">
          {t("spunta_ciò_che_prendi")}
        </p>
      </div>

      {/*
        Un solo elemento con role="progressbar" invece di tre pezzi
        distinti: prima si sentiva "0", poi "barra", poi "2", senza
        capire il rapporto tra quei numeri. Ora si sente una frase
        compiuta: "2 prodotti su 5 presi".
      */}
      <div
        className="spesa-corso-progress-wrap"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={totale}
        aria-valuenow={numPresi}
        aria-valuetext={`${numPresi} ${t("di")} ${totale} ${t("prodotti_presi")}`}
      >
        <div className="spesa-corso-progress-bar" aria-hidden="true">
          <div className="spesa-corso-progress-fill" style={{ width: `${prog}%` }} />
        </div>
        <span className="spesa-corso-progress-label" aria-hidden="true">
          {numPresi}/{totale}
        </span>
      </div>

      {/* Lista prodotti */}
      <ul className="spesa-corso-lista">
        {lista.map(p => {
          const preso = presi.includes(p.id);
          return (
            <li
              key={p.id}
              className={`spesa-corso-item ${preso ? "preso" : ""}`}
              onClick={() => togglePreso(p.id)}
              role="checkbox"
              aria-checked={preso}
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === " " || e.key === "Enter") { e.preventDefault(); togglePreso(p.id); }
              }}
              aria-label={`${p.nome}${preso ? ", " + t("gia_preso") : ""}`}
            >
              <span className="spesa-corso-check" aria-hidden="true">{preso ? "✅" : "⬜"}</span>
              <span className="spesa-corso-emoji" aria-hidden="true">{p.emoji}</span>
              <span className="spesa-corso-nome">{p.nome}</span>
              {preso && <span className="spesa-corso-riattiva">{t("tocca_riattiva")}</span>}
            </li>
          );
        })}
      </ul>

      {/* Messaggio quando tutto preso */}
      {/*
        role="status" fa annunciare il messaggio nel momento in cui
        compare, senza spostare il focus: chi non vede lo schermo
        scoprirebbe altrimenti solo per caso di aver finito.
      */}
      {tuttiPresi && (
        <div className="spesa-corso-completa-msg" role="status">
          <span aria-hidden="true">🎉</span> {t("tutto_preso")}
        </div>
      )}

      {/* Azioni */}
      <div className="spesa-corso-azioni">
        <button className="spesa-corso-fine-btn" onClick={() => setConfermaFine(true)}><span aria-hidden="true">✅</span> {t("termina_spesa")}
        </button>
        <button className="spesa-corso-annulla-btn" onClick={onAnnulla}>
          {t("annulla")}
        </button>
      </div>

      {/* Conferma fine spesa */}
      {confermaFine && (
        <div className="conferma-backdrop" onClick={() => setConfermaFine(false)}>
          <div className="conferma-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="conferma-icon" aria-hidden="true">🛍️</div>
            <h3 className="conferma-titolo">{t("termina_spesa_titolo")}</h3>
            <p className="conferma-testo">
              {numPresi < totale
                ? `${t("hai_preso")} ${numPresi} ${t("di")} ${totale}. ${t("termina_spesa_parziale")}`
                : t("termina_spesa_completa")}
            </p>
            {/* Campo per il totale speso (per il confronto nel Piano Spesa) */}
            <div className="spesa-totale-box">
              <label className="spesa-totale-label"><span aria-hidden="true">💶</span> {t("quanto_speso")}</label>
              <div className="spesa-totale-input-wrap">
                <input
                  className="spesa-totale-input"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={totaleSpeso}
                  onChange={e => setTotaleSpeso(e.target.value)}
                  autoFocus
                />
                <span className="spesa-totale-euro">€</span>
              </div>
              <span className="spesa-totale-hint">{t("quanto_speso_hint")}</span>
            </div>
            <div className="conferma-azioni">
              <button className="conferma-btn-annulla" onClick={() => setConfermaFine(false)}>{t("annulla")}</button>
              <button className="conferma-btn-conferma" style={{ background: "var(--green)" }} onClick={() => onFine(presi, totaleSpeso ? parseFloat(totaleSpeso) : null)}>{t("conferma_termina")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
