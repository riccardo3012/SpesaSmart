import { useEffect, useState } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { usePersistedState } from "../utils/usePersistedState";
import { cercaProposte } from "../utils/ricette/fonte";
import { giorniAllaScadenza, isoDaData, prossimiGiorni, scaduto, valutaPiano } from "../utils/ricette/abbinamento";
import { aggiungiIngredientiALista, inLista } from "../utils/ricette/interfaccia";
import SchedeFrigo from "./SchedeFrigo";
import DettaglioRicetta from "./DettaglioRicetta";
import PianoSettimana, { PASTO, assegnazioniDel, conCena } from "./PianoSettimana";
import { MetaRicetta, UsaManca } from "./RicettaParti";

const TEMPI = [20, 40];

export default function CosaCucino({ frigo, setFrigo, lista, onAggiungiLista, onAggiungiLibero, onVaiFrigo, onBack }) {
  const { t } = useLingua();
  const [vegetariana, setVegetariana] = useState(false);
  const [tempoMax, setTempoMax] = useState(null);
  const [risultato, setRisultato] = useState({ proposte: [], alternative: [] });
  const [vista, setVista] = useState("stasera");    // "stasera" | "settimana"
  const [aperta, setAperta] = useState(null);       // { ricettaId, data } della ricetta aperta nel dettaglio
  const [messaggio, setMessaggio] = useState("");
  const [, setConsumi] = usePersistedState("ss_consumi", [], { sincronizza: "consumi" });
  const [piano, setPiano] = usePersistedState("ss_piano_pasti", {}, { sincronizza: "piano_pasti" });
  const oggiIso = isoDaData(new Date());

  // I giorni passati del piano si eliminano all'apertura
  useEffect(() => {
    if (Object.keys(piano).some(d => d < oggiIso)) {
      setPiano(prev => Object.fromEntries(Object.entries(prev).filter(([d]) => d >= oggiIso)));
    }
  }, [piano, oggiIso, setPiano]);

  const disponibili = frigo.filter(a => !scaduto(a));
  const ciSonoScaduti = disponibili.length < frigo.length;

  useEffect(() => {
    let attuale = true;
    cercaProposte(frigo, { vegetariana, tempoMax }).then(r => { if (attuale) setRisultato(r); });
    return () => { attuale = false; };
  }, [frigo, vegetariana, tempoMax]);

  useEffect(() => {
    if (!messaggio) return;
    const id = setTimeout(() => setMessaggio(""), 4000);
    return () => clearTimeout(id);
  }, [messaggio]);

  const aggiungiMancanti = (ingredienti) => {
    const n = aggiungiIngredientiALista(ingredienti, lista, onAggiungiLista, onAggiungiLibero);
    if (n > 0) setMessaggio(`✓ ${n} ${t(n === 1 ? "cc_aggiunti_1" : "cc_aggiunti_n")}`);
  };

  const registraCucinato = (ricetta, alimentiUsati) => {
    const ids = new Set(alimentiUsati.map(a => a.id));
    setFrigo(prev => prev.filter(a => !ids.has(a.id)));
    setConsumi(prev => [{
      data: oggiIso,
      ricettaId: ricetta.id,
      alimenti: alimentiUsati.map(a => a.nome),
      // "Salvati dallo spreco": usati quando mancavano al massimo 2 giorni alla scadenza
      salvati: alimentiUsati.filter(a => { const g = giorniAllaScadenza(a.scadenza); return g !== null && g >= 0 && g <= 2; }).length,
    }, ...prev].slice(0, 500));
    const n = alimentiUsati.length;
    setMessaggio(n > 0 ? `${t("cc_buon_appetito")} ${n} ${t(n === 1 ? "cc_tolti_1" : "cc_tolti_n")}` : t("cc_buon_appetito"));
    // Se la cena era nel piano (il giorno da cui la si è aperta, oppure
    // stasera con la stessa ricetta) la si segna come fatta.
    const giorno = aperta?.data ?? (piano[oggiIso]?.[PASTO]?.ricettaId === ricetta.id ? oggiIso : null);
    if (giorno && piano[giorno]?.[PASTO]) {
      setPiano(prev => prev[giorno]?.[PASTO] ? conCena(prev, giorno, { ...prev[giorno][PASTO], fatto: true }) : prev);
    }
    setAperta(null);
  };

  const tutte = [...risultato.proposte, ...risultato.alternative];
  let propostaAperta = null;
  if (aperta?.data) {
    const attive = assegnazioniDel(piano, prossimiGiorni(7)).filter(a => !a.fatto);
    propostaAperta = valutaPiano(frigo, attive).valutazioni.get(aperta.data) ?? null;
  } else if (aperta) {
    propostaAperta = tutte.find(p => p.ricetta.id === aperta.ricettaId) ?? null;
  }
  if (propostaAperta) {
    return (
      <DettaglioRicetta
        proposta={propostaAperta}
        lista={lista}
        onAggiungiMancanti={aggiungiMancanti}
        onCucinato={registraCucinato}
        onBack={() => setAperta(null)}
        key={`${aperta.ricettaId}-${aperta.data ?? ""}`}
        messaggio={messaggio}
      />
    );
  }

  const frigoVuoto = disponibili.length === 0;

  return (
    <div className="sp-page">
      <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("la_mia_spesa")}</button>
      <SchedeFrigo attiva="cucina" onFrigo={onVaiFrigo} />
      <div className="sp-page-header cc-header">
        <span className="sp-page-emoji" aria-hidden="true">🍳</span>
        <div>
          <h1 className="sp-page-title">{t("cc_titolo")}</h1>
          <p className="sp-page-sub">{t("cc_sottotitolo")}</p>
        </div>
      </div>

      <div className="piano-tabs cc-viste" role="tablist" aria-label={t("cc_titolo")}>
        {[["stasera", "🌙", "cc_stasera"], ["settimana", "📅", "cc_settimana"]].map(([id, icona, chiave]) => (
          <button key={id} id={`cc-tab-${id}`} role="tab" aria-selected={vista === id} aria-controls="cc-pannello"
            className={`piano-tab ${vista === id ? "active" : ""}`} onClick={() => setVista(id)}>
            <span aria-hidden="true">{icona}</span> {t(chiave)}
          </button>
        ))}
      </div>

      <p className="cc-messaggio" role="status" aria-live="polite">{messaggio}</p>

      <div id="cc-pannello" role="tabpanel" aria-labelledby={`cc-tab-${vista}`}>
      {vista === "settimana" ? (
        <PianoSettimana
          frigo={frigo} piano={piano} setPiano={setPiano} lista={lista}
          onAggiungiMancanti={aggiungiMancanti}
          onApri={(data) => setAperta({ ricettaId: piano[data][PASTO].ricettaId, data })}
          avvisa={setMessaggio}
        />
      ) : frigoVuoto ? (
        <div className="cc-vuoto">
          <div className="cc-vuoto-icona" aria-hidden="true">🧊</div>
          <h2 className="cc-vuoto-titolo">{t("cc_frigo_vuoto_titolo")}</h2>
          <p className="cc-vuoto-testo">{t("cc_frigo_vuoto_testo")}</p>
          {ciSonoScaduti && <p className="cc-nota">{t("cc_scaduti_esclusi")}</p>}
          <button className="cc-btn cc-btn--pieno" onClick={onVaiFrigo}>{t("cc_vai_frigo")}</button>
        </div>
      ) : (
        <>
          <div className="cc-filtri" role="group" aria-label={t("cc_filtri")}>
            <button className={`home-chip ${vegetariana ? "home-chip--fatto" : ""}`} aria-pressed={vegetariana} onClick={() => setVegetariana(v => !v)}>
              <span aria-hidden="true">🌱</span> {t("cc_vegetariana")}
            </button>
            {TEMPI.map(m => (
              <button key={m} className={`home-chip ${tempoMax === m ? "home-chip--fatto" : ""}`} aria-pressed={tempoMax === m} onClick={() => setTempoMax(x => x === m ? null : m)}>
                <span aria-hidden="true">⏱</span> {t("cc_entro")} {m} min
              </button>
            ))}
          </div>

          {ciSonoScaduti && <p className="cc-nota">{t("cc_scaduti_esclusi")}</p>}

          {risultato.proposte.length === 0 && (
            <div className="cc-nessuna">
              <h2 className="cc-vuoto-titolo">{t("cc_nessuna")}</h2>
              {risultato.alternative.length > 0 && <p className="cc-vuoto-testo">{t("cc_piu_veloci")}</p>}
            </div>
          )}

          <ul className="cc-lista">
            {(risultato.proposte.length ? risultato.proposte : risultato.alternative).map(p => (
              <li key={p.ricetta.id}>
                <CardRicetta proposta={p} lista={lista} onApri={() => setAperta({ ricettaId: p.ricetta.id, data: null })} onAggiungiMancanti={aggiungiMancanti} />
              </li>
            ))}
          </ul>
        </>
      )}
      </div>
    </div>
  );
}

function CardRicetta({ proposta, lista, onApri, onAggiungiMancanti }) {
  const { t } = useLingua();
  const { ricetta, usa, manca, completa } = proposta;
  const tuttiInLista = manca.length > 0 && manca.every(ing => inLista(lista, ing));
  const idTitolo = `cc-ricetta-${ricetta.id}`;

  return (
    <article className="cc-card" aria-labelledby={idTitolo}>
      <div className="cc-card-testa">
        <h2 className="cc-card-nome" id={idTitolo}>{ricetta.nome}</h2>
        {completa && <span className="cc-badge">✓ {t("cc_subito")}</span>}
      </div>
      <MetaRicetta ricetta={ricetta} />
      <UsaManca usa={usa} manca={manca} />

      <div className="cc-card-azioni">
        <button className="cc-btn cc-btn--pieno" onClick={onApri}>{t("cc_vedi")}</button>
        {manca.length > 0 && (
          <button className="cc-btn" disabled={tuttiInLista} onClick={() => onAggiungiMancanti(manca)}>
            {tuttiInLista ? `✓ ${t("cc_gia_in_lista")}` : t("cc_aggiungi_lista")}
          </button>
        )}
      </div>
    </article>
  );
}
