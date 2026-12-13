import { useEffect, useState } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { usePersistedState } from "../utils/usePersistedState";
import { cercaProposte } from "../utils/ricette/fonte";
import { dataDaIso, idUrgenti, prossimiGiorni, scaduto, valuta, valutaPiano } from "../utils/ricette/abbinamento";
import { useOggi } from "../utils/useOggi";
import { RICETTE } from "../data/ricette";
import { voceCucinato } from "../utils/ricette/consumi";
import { aggiungiIngredientiALista, inLista } from "../utils/ricette/interfaccia";
import SchedeFrigo from "./SchedeFrigo";
import DettaglioRicetta from "./DettaglioRicetta";
import PianoSettimana, { chiavePasto, conPasto, eFatto, pianoAttivo } from "./PianoSettimana";
import { MetaRicetta, UsaManca } from "./RicettaParti";

const TEMPI = [20, 40];
const RICETTA = new Map(RICETTE.map(r => [r.id, r]));

export default function CosaCucino({ frigo, setFrigo, piano, setPiano, lista, onAggiungiLista, onAggiungiLibero, onRegistra, onVaiFrigo, onBack, conUrgenti = false }) {
  const { t } = useLingua();
  const [vegetariana, setVegetariana] = useState(false);
  // "Con ciò che scade": già attivo se si arriva dall'invito della Home,
  // così si vedono le stesse ricette che la Home ha contato.
  const [soloUrgenti, setSoloUrgenti] = useState(conUrgenti);
  const [tempoMax, setTempoMax] = useState(null);
  const [risultato, setRisultato] = useState({ proposte: [], alternative: [] });
  const [vista, setVista] = useState("stasera");    // "stasera" | "settimana"
  const [aperta, setAperta] = useState(null);       // { ricettaId, data, pasto } della ricetta aperta (data/pasto se dal piano)
  const [messaggio, setMessaggio] = useState("");
  // Il piano (ss_piano_pasti) sta in App.jsx: così si sincronizza anche
  // quando questa pagina non è aperta (es. subito dopo il login).
  const [conPranzo, setConPranzo] = usePersistedState("ss_piano_pranzo", false);
  const pasti = conPranzo ? ["pranzo", "cena"] : ["cena"];
  const oggiIso = useOggi();   // si aggiorna da solo a mezzanotte

  // I giorni passati del piano si eliminano all'apertura
  useEffect(() => {
    if (Object.keys(piano).some(d => d < oggiIso)) {
      setPiano(prev => Object.fromEntries(Object.entries(prev).filter(([d]) => d >= oggiIso)));
    }
  }, [piano, oggiIso, setPiano]);

  const oggi = dataDaIso(oggiIso);
  const disponibili = frigo.filter(a => !scaduto(a, oggi));
  const ciSonoScaduti = disponibili.length < frigo.length;
  const urgenti = idUrgenti(frigo, oggi);
  const chiaveUrgenti = urgenti.join(",");
  const filtroUrgenti = soloUrgenti && urgenti.length > 0;

  useEffect(() => {
    let attuale = true;
    const richiesti = filtroUrgenti ? chiaveUrgenti.split(",") : null;
    cercaProposte(frigo, { vegetariana, tempoMax, richiesti, oggi: dataDaIso(oggiIso) }).then(r => { if (attuale) setRisultato(r); });
    return () => { attuale = false; };
  }, [frigo, vegetariana, tempoMax, filtroUrgenti, chiaveUrgenti, oggiIso]);

  useEffect(() => {
    if (!messaggio) return;
    const id = setTimeout(() => setMessaggio(""), 4000);
    return () => clearTimeout(id);
  }, [messaggio]);

  const aggiungiMancanti = (ingredienti) => {
    const n = aggiungiIngredientiALista(ingredienti, lista, onAggiungiLista, onAggiungiLibero);
    if (n > 0) setMessaggio(`✓ ${n} ${t(n === 1 ? "cc_aggiunti_1" : "cc_aggiunti_n")}`);
  };

  const registraCucinato = (ricetta, spuntati) => {
    // Un alimento scaduto nel frattempo (es. dopo mezzanotte) non si
    // registra come usato: resta nel frigo, dove compare come scaduto.
    const alimentiUsati = spuntati.filter(a => !scaduto(a, new Date()));
    const ids = new Set(alimentiUsati.map(a => a.id));
    setFrigo(prev => prev.filter(a => !ids.has(a.id)));
    onRegistra(voceCucinato(ricetta.id, alimentiUsati, new Date()));
    const n = alimentiUsati.length;
    setMessaggio(n > 0 ? `${t("cc_buon_appetito")} ${n} ${t(n === 1 ? "cc_tolti_1" : "cc_tolti_n")}` : t("cc_buon_appetito"));
    // Se il pasto era nel piano (quello da cui la si è aperta, oppure oggi
    // con la stessa ricetta, prima la cena) lo si segna come fatto.
    const dalPiano = aperta?.data ? aperta
      : ["cena", "pranzo"].map(p => ({ data: oggiIso, pasto: p })).find(x => piano[oggiIso]?.[x.pasto]?.ricettaId === ricetta.id && !eFatto(piano[oggiIso][x.pasto]));
    if (dalPiano && piano[dalPiano.data]?.[dalPiano.pasto]) {
      const { data, pasto } = dalPiano;
      setPiano(prev => prev[data]?.[pasto] ? conPasto(prev, data, pasto, { ...prev[data][pasto], fatto: prev[data][pasto].ricettaId }) : prev);
    }
    setAperta(null);
  };

  // Proposta della ricetta aperta, ricalcolata a ogni render: se cambia il
  // frigo o il giorno, il dettaglio si aggiorna.
  let propostaAperta = null;
  if (aperta?.data) {
    const attive = pianoAttivo(piano, prossimiGiorni(7, oggi), pasti);
    propostaAperta = valutaPiano(frigo, attive).valutazioni.get(chiavePasto(aperta.data, aperta.pasto)) ?? null;
  } else if (aperta && RICETTA.has(aperta.ricettaId)) {
    propostaAperta = valuta(RICETTA.get(aperta.ricettaId), frigo, { oggi });
  }
  if (propostaAperta) {
    return (
      <DettaglioRicetta
        proposta={propostaAperta}
        lista={lista}
        onAggiungiMancanti={aggiungiMancanti}
        onCucinato={registraCucinato}
        onBack={() => setAperta(null)}
        key={`${aperta.ricettaId}-${aperta.data ?? ""}-${aperta.pasto ?? ""}`}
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
          pasti={pasti} conPranzo={conPranzo} setConPranzo={setConPranzo}
          onAggiungiMancanti={aggiungiMancanti}
          onApri={(data, pasto) => setAperta({ ricettaId: piano[data][pasto].ricettaId, data, pasto })}
          avvisa={setMessaggio}
          oggi={oggiIso}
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
            {(urgenti.length > 0 || soloUrgenti) && (
              <button className={`home-chip ${filtroUrgenti ? "home-chip--fatto" : ""}`} aria-pressed={filtroUrgenti} disabled={!urgenti.length} onClick={() => setSoloUrgenti(v => !v)}>
                <span aria-hidden="true">⏰</span> {t("cc_con_scadenza")}
              </button>
            )}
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
                <CardRicetta proposta={p} lista={lista} onApri={() => setAperta({ ricettaId: p.ricetta.id, data: null, pasto: null })} onAggiungiMancanti={aggiungiMancanti} />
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
