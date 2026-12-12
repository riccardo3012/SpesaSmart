import { useEffect, useRef, useState } from "react";
import { useLingua } from "../utils/i18n.jsx";
import FinestraConferma from "./FinestraConferma";
import { avvisoScadenza, emojiIngrediente, inLista } from "../utils/ricette/interfaccia";

// Unità che si contano a pezzi: arrotondate al mezzo, non al decimale.
const A_PEZZI = new Set(["pz", "spicchio", "fetta", "cucchiaio", "cucchiaino"]);
// Le unità sono contenuto della ricetta, in italiano come i nomi: plurale sopra 1.
const PLURALE = { spicchio: "spicchi", fetta: "fette", cucchiaio: "cucchiai", cucchiaino: "cucchiaini" };

/** Quantità riportata alle porzioni scelte, arrotondata in modo leggibile. */
function quantitaScalata(ing, fattore) {
  if (ing.quantita == null) return ing.unita === "q.b." ? "q.b." : "";
  const x = ing.quantita * fattore;
  const arrotondata = A_PEZZI.has(ing.unita) ? Math.max(0.5, Math.round(x * 2) / 2)
    : x >= 50 ? Math.round(x / 5) * 5
    : Math.round(x * 10) / 10;
  const numero = String(arrotondata).replace(".", ",");
  const unita = arrotondata > 1 ? (PLURALE[ing.unita] ?? ing.unita) : ing.unita;
  return unita && unita !== "q.b." ? `${numero} ${unita}` : numero;
}

export default function DettaglioRicetta({ proposta, lista, onAggiungiMancanti, onCucinato, onBack, messaggio }) {
  const { t } = useLingua();
  const { ricetta, abbinati, manca } = proposta;
  const [porzioni, setPorzioni] = useState(ricetta.porzioni);
  const [cucinando, setCucinando] = useState(false);
  const [spuntati, setSpuntati] = useState(() => new Set(abbinati.map(x => x.alimento.id)));
  const titolo = useRef(null);

  // Il focus va sul titolo della ricetta, come per le altre pagine
  useEffect(() => { titolo.current?.focus(); }, []);

  const fattore = porzioni / ricetta.porzioni;
  const dispensa = ricetta.ingredienti.filter(i => i.ruolo === "dispensa");
  const opzionaliAssenti = ricetta.ingredienti.filter(i => i.ruolo === "opzionale" && !abbinati.some(x => x.ingrediente === i));
  const tuttiInLista = manca.length > 0 && manca.every(ing => inLista(lista, ing));

  const voce = (ing, extra = null, classe = "") => (
    <li key={(ing.codice ?? ing.nome) + ing.ruolo} className={`cc-ing ${classe}`}>
      <span className="cc-ing-nome">
        <span aria-hidden="true">{emojiIngrediente(ing)}</span> {ing.nome}
        {ing.ruolo === "opzionale" && <span className="cc-ing-opz"> ({t("cc_opzionale")})</span>}
        {extra}
      </span>
      <span className="cc-ing-qta">{quantitaScalata(ing, fattore)}</span>
    </li>
  );

  const cambiaSpunta = (id) => setSpuntati(prev => {
    const s = new Set(prev);
    if (s.has(id)) s.delete(id); else s.add(id);
    return s;
  });

  return (
    <div className="sp-page">
      <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("cc_torna")}</button>
      <div className="sp-page-header cc-header">
        <span className="sp-page-emoji" aria-hidden="true">🍳</span>
        <div>
          <h1 className="sp-page-title" ref={titolo} tabIndex={-1}>{ricetta.nome}</h1>
          <p className="sp-page-sub">
            {t("cc_p_" + ricetta.portata)} · <span aria-hidden="true">⏱</span> {ricetta.tempoMin} min · {t("cc_d_" + ricetta.difficolta)}
            {ricetta.vegetariana && <> · <span aria-hidden="true">🌱</span> {t("cc_vegetariana")}</>}
          </p>
        </div>
      </div>

      <p className="cc-messaggio" role="status" aria-live="polite">{messaggio}</p>

      <section className="cc-sezione" aria-labelledby="cc-ingredienti">
        <div className="cc-sezione-testa">
          <h2 className="cc-sezione-titolo" id="cc-ingredienti">{t("cc_ingredienti")}</h2>
          <div className="cc-porzioni" role="group" aria-label={t("cc_porzioni")}>
            <button className="cc-tondo" onClick={() => setPorzioni(p => Math.max(1, p - 1))} disabled={porzioni <= 1} aria-label={t("cc_porzione_meno")}>−</button>
            <span aria-live="polite">{porzioni} {t("cc_porzioni").toLowerCase()}</span>
            <button className="cc-tondo" onClick={() => setPorzioni(p => Math.min(20, p + 1))} disabled={porzioni >= 20} aria-label={t("cc_porzione_piu")}>+</button>
          </div>
        </div>

        {abbinati.length > 0 && (<>
          <h3 className="cc-gruppo cc-gruppo--ok"><span aria-hidden="true">✓</span> {t("cc_nel_frigo")}</h3>
          <ul className="cc-ingredienti">
            {abbinati.map(({ ingrediente, alimento }) => {
              const avviso = avvisoScadenza(alimento, t);
              return voce(ingrediente, avviso ? <span className="cc-ing-scade"> · {avviso}</span> : null);
            })}
          </ul>
        </>)}

        {manca.length > 0 && (<>
          <h3 className="cc-gruppo cc-gruppo--manca"><span aria-hidden="true">✗</span> {t("cc_mancanti")}</h3>
          <ul className="cc-ingredienti">{manca.map(ing => voce(ing))}</ul>
        </>)}

        {opzionaliAssenti.length > 0 && (
          <ul className="cc-ingredienti cc-ingredienti--opz">{opzionaliAssenti.map(ing => voce(ing))}</ul>
        )}

        {dispensa.length > 0 && (<>
          <h3 className="cc-gruppo"><span aria-hidden="true">🏠</span> {t("cc_dispensa")}</h3>
          <ul className="cc-ingredienti">{dispensa.map(ing => voce(ing))}</ul>
        </>)}
      </section>

      <section className="cc-sezione" aria-labelledby="cc-passi">
        <h2 className="cc-sezione-titolo" id="cc-passi">{t("cc_passi")}</h2>
        <ol className="cc-passi">
          {ricetta.passi.map((p, i) => <li key={i}>{p}</li>)}
        </ol>
      </section>

      {ricetta.consiglio && (
        <section className="cc-sezione cc-nota-box">
          <h2 className="cc-sezione-titolo"><span aria-hidden="true">💡</span> {t("cc_consiglio")}</h2>
          <p>{ricetta.consiglio}</p>
        </section>
      )}
      {ricetta.avanzi && (
        <section className="cc-sezione cc-nota-box">
          <h2 className="cc-sezione-titolo"><span aria-hidden="true">🥡</span> {t("cc_avanzi")}</h2>
          <p>{ricetta.avanzi}</p>
        </section>
      )}
      {ricetta.fonte && (
        <p className="cc-fonte"><a href={ricetta.fonte} target="_blank" rel="noopener noreferrer">{t("cc_fonte")} ↗</a></p>
      )}

      <div className="cc-azioni-fisse">
        {manca.length > 0 && (
          <button className="cc-btn" disabled={tuttiInLista} onClick={() => onAggiungiMancanti(manca)}>
            {tuttiInLista ? `✓ ${t("cc_gia_in_lista")}` : t("cc_aggiungi_mancanti")}
          </button>
        )}
        <button className="cc-btn cc-btn--pieno" onClick={() => {
          // Le spunte ripartono dagli alimenti abbinati adesso: se nel frattempo
          // qualcosa è scaduto (es. dopo mezzanotte) non è più tra questi.
          setSpuntati(new Set(abbinati.map(x => x.alimento.id)));
          setCucinando(true);
        }}>
          <span aria-hidden="true">🍽️</span> {t("cc_ho_cucinato")}
        </button>
      </div>

      {cucinando && (
        <FinestraConferma icona="🍳" titolo={t("cc_cucinato_titolo")} testo={abbinati.length ? t("cc_cucinato_testo") : null} onChiudi={() => setCucinando(false)}>
          {abbinati.length > 0 && (
            <ul className="cc-spunte">
              {abbinati.map(({ alimento }) => (
                <li key={alimento.id}>
                  <label className="cc-spunta">
                    <input type="checkbox" checked={spuntati.has(alimento.id)} onChange={() => cambiaSpunta(alimento.id)} />
                    <span aria-hidden="true">{alimento.emoji || "🍽️"}</span> {alimento.nome}
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="conferma-azioni">
            <button className="conferma-btn-annulla" onClick={() => setCucinando(false)}>{t("annulla")}</button>
            <button className="conferma-btn-conferma cc-btn-conferma" onClick={() => onCucinato(ricetta, abbinati.map(x => x.alimento).filter(a => spuntati.has(a.id)))}>
              {t("cc_conferma")}
            </button>
          </div>
        </FinestraConferma>
      )}
    </div>
  );
}
