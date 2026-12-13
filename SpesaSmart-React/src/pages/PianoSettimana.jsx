import { useLingua } from "../utils/i18n.jsx";
import { cambia, dataDaIso, pianificaPasti, prossimiGiorni, valutaPiano } from "../utils/ricette/abbinamento";
import { inLista } from "../utils/ricette/interfaccia";
import { RICETTE } from "../data/ricette";
import { MetaRicetta, UsaManca } from "./RicettaParti";

// Piano salvato in ss_piano_pasti:
//   { "2026-12-14": { pranzo: { ricettaId, fissato, fatto }, cena: { … } } }
// "fatto" contiene l'id della ricetta cucinata (non true/false): se su un
// altro dispositivo il pasto viene cambiato con un'altra ricetta, l'unione
// dei due piani non la fa risultare già cucinata.
// La cena c'è sempre; il pranzo si mostra e si pianifica solo se attivato.
export const PASTI = ["pranzo", "cena"];
const ICONA = { pranzo: "🌞", cena: "🌙" };
const RICETTA = new Map(RICETTE.map(r => [r.id, r]));

export const chiavePasto = (data, pasto) => `${data}|${pasto}`;

/** Il pasto è stato cucinato (con la ricetta che ha adesso). `true` = dato salvato prima di questa regola. */
export const eFatto = (v) => !!v && (v.fatto === v.ricettaId || v.fatto === true);

/** I pasti del piano nei giorni indicati, come elenco di assegnazioni. */
export function assegnazioniDel(piano, giorni, pasti = ["cena"]) {
  return giorni.flatMap(d => pasti.filter(p => piano[d]?.[p]).map(p => ({ chiave: chiavePasto(d, p), data: d, pasto: p, ...piano[d][p], fatto: eFatto(piano[d][p]) })));
}

/**
 * I pasti del piano ancora da fare, per valutare prenotazioni e ripetizioni.
 * Anche quelli nascosti (il pranzo, se non è attivo) restano nel piano:
 * contano come fissati, così tengono da parte i loro alimenti e la loro
 * ricetta non viene riproposta in un altro pasto.
 */
export function pianoAttivo(piano, giorni, pasti) {
  return assegnazioniDel(piano, giorni, PASTI)
    .filter(a => !a.fatto)
    .map(a => (pasti.includes(a.pasto) ? a : { ...a, fissato: true }));
}

/** Copia del piano con il pasto indicato sostituito (null = tolto). */
export function conPasto(piano, data, pasto, valore) {
  const nuovo = { ...piano };
  const giorno = { ...(nuovo[data] ?? {}) };
  if (valore) giorno[pasto] = valore; else delete giorno[pasto];
  if (Object.keys(giorno).length) nuovo[data] = giorno; else delete nuovo[data];
  return nuovo;
}

export default function PianoSettimana({ frigo, piano, setPiano, pasti, conPranzo, setConPranzo, lista, onAggiungiMancanti, onApri, avvisa, oggi }) {
  const { t, lingua } = useLingua();
  const giorni = prossimiGiorni(7, oggi ? dataDaIso(oggi) : new Date());
  const tutte = assegnazioniDel(piano, giorni, PASTI);      // anche i pasti nascosti
  const attive = pianoAttivo(piano, giorni, pasti);
  const visibile = (a) => pasti.includes(a.pasto);
  const { valutazioni: tutteValutazioni } = valutaPiano(frigo, attive);
  const valutazioni = new Map([...tutteValutazioni].filter(([k]) => pasti.some(p => k.endsWith(`|${p}`))));
  const formato = new Intl.DateTimeFormat(lingua, { weekday: "long", day: "numeric", month: "short" });

  const mancanti = [...valutazioni.values()].filter(Boolean).flatMap(p => p.manca);
  const tuttoInLista = mancanti.every(ing => inLista(lista, ing));

  const proponiSettimana = () => {
    // Si ripianificano solo i pasti visibili; quelli nascosti entrano come
    // fissati (vedi pianoAttivo) e non vengono toccati.
    const nascosti = attive.filter(a => !visibile(a)).map(({ chiave, data, pasto }) => ({ chiave, data, pasto }));
    const daPianificare = giorni.flatMap(d => pasti.filter(p => !eFatto(piano[d]?.[p])).map(p => ({ chiave: chiavePasto(d, p), data: d, pasto: p })));
    const fissati = Object.fromEntries(attive.filter(a => a.fissato).map(a => [a.chiave, a.ricettaId]));
    const esclusi = tutte.filter(a => a.fatto).map(a => a.ricettaId);
    const proposto = pianificaPasti(frigo, [...daPianificare, ...nascosti], { fissati, esclusi });
    let nuovo = piano;
    let nuove = 0;
    for (const { chiave, data, pasto } of daPianificare) {
      if (fissati[chiave]) continue;
      const p = proposto[chiave];
      nuovo = conPasto(nuovo, data, pasto, p ? { ricettaId: p.ricetta.id, fissato: false, fatto: false } : null);
      if (p) nuove++;
    }
    setPiano(nuovo);
    avvisa(nuove ? `✓ ${nuove} ${t(nuove === 1 ? "cc_pasti_1" : "cc_pasti_n")}` : t("cc_nessuna_settimana"));
  };

  const cambiaPasto = (data, pasto) => {
    const p = cambia(frigo, [...attive, ...tutte.filter(a => a.fatto)], chiavePasto(data, pasto));
    if (!p) { avvisa(t("cc_niente_altro")); return; }
    setPiano(conPasto(piano, data, pasto, { ricettaId: p.ricetta.id, fissato: false, fatto: false }));
  };

  const fissaPasto = (data, pasto) => {
    const v = piano[data][pasto];
    setPiano(conPasto(piano, data, pasto, { ...v, fissato: !v.fissato }));
  };

  const etichetta = (d, i) => {
    const data = formato.format(dataDaIso(d));
    return i === 0 ? `${t("cc_oggi")} · ${data}` : i === 1 ? `${t("cc_domani")} · ${data}` : data.charAt(0).toUpperCase() + data.slice(1);
  };

  return (
    <>
      <p className="cc-nota">{t(conPranzo ? "cc_settimana_hint_pasti" : "cc_settimana_hint")}</p>
      <div className="cc-filtri">
        <button className={`home-chip ${conPranzo ? "home-chip--fatto" : ""}`} aria-pressed={conPranzo} onClick={() => setConPranzo(v => !v)}>
          <span aria-hidden="true">🌞</span> {t("cc_anche_pranzo")}
        </button>
      </div>
      <div className="cc-settimana-azioni">
        <button className="cc-btn cc-btn--pieno" onClick={proponiSettimana}>{t("cc_proponi_settimana")}</button>
        {mancanti.length > 0 && (
          <button className="cc-btn" disabled={tuttoInLista} onClick={() => onAggiungiMancanti(mancanti)}>
            {tuttoInLista ? `✓ ${t("cc_gia_in_lista")}` : `+ ${t("cc_aggiungi_tutto")}`}
          </button>
        )}
      </div>

      <ol className="cc-lista cc-giorni">
        {giorni.map((d, i) => {
          const nomeGiorno = etichetta(d, i);
          const idTitolo = `cc-giorno-${d}`;
          return (
            <li key={d}>
              <section className="cc-card cc-giorno" aria-labelledby={idTitolo}>
                <h2 className="cc-giorno-data" id={idTitolo}>{nomeGiorno}</h2>
                {pasti.map(pasto => {
                  const salvato = piano[d]?.[pasto];
                  const v = salvato && { ...salvato, fatto: eFatto(salvato) };
                  const ricetta = v && RICETTA.get(v.ricettaId);
                  const proposta = valutazioni.get(chiavePasto(d, pasto));
                  const nomePasto = t("cc_" + pasto);
                  const dove = `${nomePasto}, ${nomeGiorno}`;
                  return (
                    <div key={pasto} className={`cc-pasto ${v?.fatto ? "cc-pasto--fatto" : ""}`}>
                      <h3 className="cc-pasto-nome"><span aria-hidden="true">{ICONA[pasto]}</span> {nomePasto}</h3>
                      {!ricetta ? (
                        <p className="cc-giorno-vuoto">{t(pasto === "pranzo" ? "cc_nessun_pranzo" : "cc_nessuna_cena")}</p>
                      ) : (
                        <>
                          <div className="cc-card-testa">
                            {v.fatto
                              ? <span className="cc-card-nome">{ricetta.nome}</span>
                              : <button className="cc-card-nome cc-link" onClick={() => onApri(d, pasto)}>{ricetta.nome}</button>}
                            {v.fatto && <span className="cc-badge">✓ {t("cc_fatto")}</span>}
                            {!v.fatto && v.fissato && <span className="cc-badge cc-badge--fisso"><span aria-hidden="true">🔒</span> {t("cc_fissato")}</span>}
                          </div>
                          <MetaRicetta ricetta={ricetta} />
                          {proposta && <UsaManca usa={proposta.usa} manca={proposta.manca} />}
                          {!v.fatto && (
                            <div className="cc-card-azioni cc-giorno-azioni">
                              <button className="cc-btn" disabled={v.fissato} onClick={() => cambiaPasto(d, pasto)} aria-label={`${t("cc_cambia")}: ${dove}`}>
                                <span aria-hidden="true">🔄</span> {t("cc_cambia")}
                              </button>
                              <button className="cc-btn" aria-pressed={!!v.fissato} onClick={() => fissaPasto(d, pasto)} aria-label={`${t("cc_fissa")}: ${dove}`}>
                                <span aria-hidden="true">{v.fissato ? "🔒" : "🔓"}</span> {t("cc_fissa")}
                              </button>
                              <button className="cc-btn" onClick={() => setPiano(conPasto(piano, d, pasto, null))} aria-label={`${t("cc_togli")}: ${dove}`}>
                                <span aria-hidden="true">✕</span> {t("cc_togli")}
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </section>
            </li>
          );
        })}
      </ol>
    </>
  );
}
