import { useState, useRef, useEffect } from "react";
import { CATEGORIE } from "../data/categorie";
import { statoScadenza, testoScadenza } from "../utils/helpers";
import { useLingua } from "../utils/i18n.jsx";
import { cercaNelCatalogo, trovaEsatto, giaInLista, compratiSpesso, diStagione } from "../utils/suggerimenti";
import PulsanteVocale from "./PulsanteVocale";
import CardGruppo from "./CardGruppo";
import { cercaProposte } from "../utils/ricette/fonte";
import { dataDaIso, idUrgenti } from "../utils/ricette/abbinamento";
import { useOggi } from "../utils/useOggi";
import { statisticheMese } from "../utils/ricette/consumi";

/**
 * Home operativa: mostra prima ciò che l'utente deve fare adesso
 * (lista, aggiunta rapida, frigo e scadenze, cose che compra spesso),
 * poi il catalogo da esplorare.
 */
export default function Home({
  utente, lista, storia, frigoProdotti, preferiti, togglePreferito,
  spesaAttiva, numPresi,
  onAggiungi, onAggiungiLibero, onIniziaSpesa, onCategoriaClick, onProdottoClick,
  onVaiLista, onVaiScadenze, onVaiFrigo, onVaiCucina, onApriGruppo, onVaiGruppi, consumi = [],
}) {
  const { t } = useLingua();

  // ── Saluto ──────────────────────────────────────────────────
  const ora = new Date().getHours();
  const saluto = ora < 13 ? t("home_buongiorno") : ora < 18 ? t("home_buonpomeriggio") : t("home_buonasera");
  const nome = utente?.nome?.trim().split(/\s+/)[0];

  // ── Frigo e scadenze ────────────────────────────────────────
  const urgenti = frigoProdotti
    .map(p => ({ ...p, stato: statoScadenza(p.scadenza) }))
    .filter(p => p.stato && ["scaduto", "oggi", "imminente"].includes(p.stato.tipo))
    .sort((a, b) => a.stato.giorni - b.stato.giorni);

  // Ricette che usano almeno un alimento urgente (non scaduto): invito a
  // "Cosa cucino?". Il conteggio usa lo stesso filtro ("Con ciò che scade")
  // con cui la pagina si apre, così il numero coincide.
  const [idee, setIdee] = useState(0);
  const oggiIso = useOggi();
  const chiaveUrgenti = idUrgenti(frigoProdotti, dataDaIso(oggiIso)).join(",");
  const conCucina = !!onVaiCucina;
  useEffect(() => {
    if (!chiaveUrgenti || !conCucina) { setIdee(0); return; }
    let attuale = true;
    cercaProposte(frigoProdotti, { richiesti: chiaveUrgenti.split(","), oggi: dataDaIso(oggiIso) }).then(({ proposte }) => {
      if (attuale) setIdee(proposte.length);
    });
    return () => { attuale = false; };
  }, [frigoProdotti, chiaveUrgenti, conCucina, oggiIso]);

  // ── Suggerimenti ────────────────────────────────────────────
  const frequenti = compratiSpesso(storia);
  const stagione = diStagione(new Date().getMonth() + 1);

  return (
    <div className="home-wrap">
      <h1 className="home-saluto">
        {saluto}{nome ? `, ${nome}` : ""} <span aria-hidden="true">👋</span>
      </h1>

      <CardLista
        lista={lista} spesaAttiva={spesaAttiva} numPresi={numPresi}
        onVaiLista={onVaiLista} onIniziaSpesa={onIniziaSpesa}
      />

      <AggiuntaRapida lista={lista} onAggiungi={onAggiungi} onAggiungiLibero={onAggiungiLibero} />

      {/* ── Frigo e scadenze ── */}
      <div className={`home-due ${idee > 0 ? "home-due--con-idee" : ""}`}>
        <button className="home-mini" onClick={onVaiFrigo}>
          <span className="home-mini-icona" aria-hidden="true">🧊</span>
          <span className="home-mini-titolo">{t("home_in_frigo")}</span>
          <span className="home-mini-valore">
            {frigoProdotti.length > 0 ? `${frigoProdotti.length} ${t("home_prodotti")}` : t("home_frigo_vuoto")}
          </span>
        </button>
        <button className={`home-mini ${urgenti.length ? "home-mini--allerta" : ""}`} onClick={onVaiScadenze}>
          <span className="home-mini-icona" aria-hidden="true">⏰</span>
          <span className="home-mini-titolo">{t("home_da_consumare")}</span>
          {urgenti.length === 0 ? (
            <span className="home-mini-valore">{t("home_niente_scadenza")}</span>
          ) : (
            <span className="home-mini-elenco">
              {urgenti.slice(0, 2).map((p, i) => (
                <span key={p.id ?? i}>
                  {p.emoji} {p.nome}: <strong>{testoScadenza(p.stato, t).toLowerCase()}</strong>
                </span>
              ))}
              {urgenti.length > 2 && <span>+{urgenti.length - 2}</span>}
            </span>
          )}
        </button>
      </div>

      {idee > 0 && (
        <button className="home-idee" onClick={() => onVaiCucina({ conUrgenti: true })}>
          <span aria-hidden="true">🍳</span> {idee} {t(idee === 1 ? "home_idee_1" : "home_idee_n")} <span aria-hidden="true">→</span>
        </button>
      )}

      <StatisticheMese consumi={consumi} />

      {/* ── Spesa condivisa ── */}
      <CardGruppo utente={utente} onApriGruppo={onApriGruppo} onVaiGruppi={onVaiGruppi} />

      {/* ── Comprati spesso: un tocco e finiscono in lista ── */}
      {frequenti.length > 0 && (
        <section className="home-sezione">
          <h2 className="sezione-titolo">{t("home_frequenti")}</h2>
          <p className="home-sezione-sub">{t("home_frequenti_hint")}</p>
          <div className="home-chips">
            {frequenti.map(p => {
              const presente = giaInLista(lista, p);
              return (
                <button
                  key={p.id}
                  className={`home-chip ${presente ? "home-chip--fatto" : ""}`}
                  onClick={() => !presente && (p.libero ? onAggiungiLibero({ nome: p.nome, emoji: p.emoji }) : onAggiungi(p))}
                  aria-disabled={presente}
                  aria-label={presente ? `${p.nome}, ${t("home_nella_lista")}` : `${t("aggiungi")} ${p.nome}`}
                >
                  <span aria-hidden="true">{p.emoji}</span> {p.nome}
                  <span className="home-chip-segno" aria-hidden="true">{presente ? "✓" : "+"}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Preferiti: aprono la scheda del prodotto ── */}
      {preferiti.length > 0 && (
        <div className="preferiti-strip">
          <h2 className="sezione-titolo">{t("i_tuoi_preferiti")}</h2>
          <div className="preferiti-list">
            {/*
              I due comandi sono affiancati, non annidati: un elemento
              interattivo dentro un altro è HTML non valido, e il browser
              ignora quello interno.
            */}
            {preferiti.map(p => (
              <div key={p.id} className="pref-chip-wrap">
                <button className="pref-chip" onClick={() => onProdottoClick(p)}>
                  <span className="pref-chip-emoji" aria-hidden="true">{p.emoji}</span>
                  <span className="pref-chip-nome">{p.nome}</span>
                </button>
                <button
                  className="pref-chip-remove"
                  onClick={() => togglePreferito(p)}
                  aria-label={`${t("rimuovi_preferito")}: ${p.nome}`}
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Di stagione: porta dentro il catalogo ── */}
      {stagione.length > 0 && (
        <section className="home-sezione">
          <h2 className="sezione-titolo">{t("home_stagione")}</h2>
          <div className="home-chips home-chips--scorri">
            {stagione.map(p => (
              <button key={p.id} className="home-chip home-chip--stagione" onClick={() => onProdottoClick(p)}>
                <span aria-hidden="true">{p.emoji}</span> {p.nome}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ── Catalogo ── */}
      <section className="home-sezione">
        <h2 className="sezione-titolo">{t("home_esplora")}</h2>
        <p className="home-sezione-sub">{t("home_esplora_sub")}</p>
        <div className="cat-grid">
          {CATEGORIE.map(cat => (
            <button key={cat.id} className="cat-card" style={{ "--cat-color": cat.colore }} onClick={() => onCategoriaClick(cat)}>
              <span className="cat-emoji" aria-hidden="true">{cat.emoji}</span>
              <span className="cat-name">{cat.nome}</span>
              <span className="cat-desc">{cat.descrizione}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

/**
 * Card principale: cambia in base allo stato.
 * Spesa in corso → progressi e "Continua"; lista piena → riepilogo;
 * lista vuota → invito ad aggiungere.
 */
function CardLista({ lista, spesaAttiva, numPresi, onVaiLista, onIniziaSpesa }) {
  const { t } = useLingua();
  const n = lista.length;

  if (spesaAttiva) {
    const perc = Math.round((numPresi / n) * 100);
    return (
      <section className="home-lista">
        <div className="home-lista-etichetta"><span aria-hidden="true">🛒</span> {t("spesa_in_corso")}</div>
        <p className="home-lista-titolo">{numPresi} {t("di")} {n} {t("presi")}</p>
        <div className="home-lista-barra" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={numPresi} aria-label={t("spesa_in_corso")}>
          <div style={{ width: `${perc}%` }} />
        </div>
        <div className="home-lista-azioni">
          <button className="home-btn home-btn--pieno" onClick={onIniziaSpesa}>{t("home_continua")}</button>
        </div>
      </section>
    );
  }

  if (n === 0) {
    return (
      <section className="home-lista home-lista--vuota">
        <div className="home-lista-etichetta"><span aria-hidden="true">📋</span> {t("home_tua_lista")}</div>
        <p className="home-lista-titolo">{t("home_lista_vuota_titolo")}</p>
        <p className="home-lista-testo">{t("home_lista_vuota_testo")}</p>
      </section>
    );
  }

  const anteprima = lista.slice(0, 4);
  return (
    <section className="home-lista">
      <div className="home-lista-etichetta"><span aria-hidden="true">📋</span> {t("home_tua_lista")}</div>
      <p className="home-lista-titolo">{n} {n === 1 ? t("home_da_comprare_1") : t("home_da_comprare_n")}</p>
      <p className="home-lista-anteprima">
        {anteprima.map(p => `${p.emoji || "🛒"} ${p.nome}`).join(" · ")}
        {n > anteprima.length && ` · +${n - anteprima.length}`}
      </p>
      <div className="home-lista-azioni">
        <button className="home-btn home-btn--pieno" onClick={onIniziaSpesa}>{t("inizia_la_spesa")}</button>
        <button className="home-btn" onClick={onVaiLista}>{t("home_vedi_lista")}</button>
      </div>
    </section>
  );
}

/**
 * Campo "Aggiungi alla lista": suggerisce i prodotti del catalogo mentre si
 * scrive, un tocco li aggiunge. Se il prodotto non esiste lo si aggiunge
 * comunque come testo libero. Accanto, la dettatura.
 */
function AggiuntaRapida({ lista, onAggiungi, onAggiungiLibero }) {
  const { t } = useLingua();
  const [testo, setTesto] = useState("");
  const [messaggio, setMessaggio] = useState("");
  const campo = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const avvisa = m => {
    setMessaggio(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessaggio(""), 2500);
  };

  // Aggiunge un prodotto (del catalogo o libero) evitando i doppioni
  const aggiungi = (p) => {
    if (giaInLista(lista, p)) { avvisa(`${p.nome} ${t("home_gia_in_lista")}`); return false; }
    if (p.libero) onAggiungiLibero({ nome: p.nome, emoji: p.emoji });
    else onAggiungi(p);
    avvisa(`✓ ${p.nome} ${t("home_aggiunto")}`);
    return true;
  };

  const scelto = (p) => {
    aggiungi(p);
    setTesto("");
    campo.current?.focus(); // si può continuare a scrivere il prossimo
  };

  const pulito = testo.trim();
  const risultati = cercaNelCatalogo(pulito);
  const esatto = trovaEsatto(pulito);

  // Invio: il prodotto del catalogo con quel nome esatto, altrimenti testo libero
  const conferma = () => {
    if (!pulito) return;
    scelto(esatto ?? { id: "libero-" + Date.now(), nome: pulito, emoji: "🛒", libero: true });
  };

  // Dettatura: ogni prodotto detto si abbina al catalogo se il nome coincide
  const daVoce = (nomi) => {
    let aggiunti = 0;
    nomi.forEach((n, i) => {
      const p = trovaEsatto(n) ?? { id: `voce-${Date.now()}-${i}`, nome: n, emoji: "🛒", libero: true };
      if (!giaInLista(lista, p)) {
        if (p.libero) onAggiungiLibero({ nome: p.nome, emoji: p.emoji }); else onAggiungi(p);
        aggiunti++;
      }
    });
    if (aggiunti) avvisa(`✓ ${aggiunti} ${t("home_aggiunti_n")}`);
  };

  return (
    <div className="home-aggiungi">
      <div className="home-aggiungi-riga">
        <label htmlFor="home-aggiungi-campo" className="visually-hidden">{t("home_aggiungi_label")}</label>
        <span className="home-aggiungi-icona" aria-hidden="true">＋</span>
        <input
          id="home-aggiungi-campo"
          ref={campo}
          className="home-aggiungi-campo"
          type="text"
          autoComplete="off"
          enterKeyHint="done"
          placeholder={t("home_aggiungi_ph")}
          value={testo}
          onChange={e => setTesto(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); conferma(); } }}
        />
        <PulsanteVocale onConferma={daVoce} titolo={t("voce_detta_lista")} />
      </div>

      {pulito && (
        <ul className="home-suggerimenti" aria-label={t("home_aggiungi_label")}>
          {risultati.map(p => {
            const presente = giaInLista(lista, p);
            return (
              <li key={p.id}>
                <button className="home-sugg" onClick={() => scelto(p)} aria-disabled={presente}>
                  <span className="home-sugg-emoji" aria-hidden="true">{p.emoji}</span>
                  <span className="home-sugg-nome">{p.nome}</span>
                  <span className="home-sugg-cat">{presente ? t("home_nella_lista") : p.categoriaNome}</span>
                </button>
              </li>
            );
          })}
          {!esatto && (
            <li>
              <button className="home-sugg home-sugg--libero" onClick={conferma}>
                <span className="home-sugg-emoji" aria-hidden="true">🛒</span>
                <span className="home-sugg-nome">{t("aggiungi")} «{pulito}»</span>
              </button>
            </li>
          )}
        </ul>
      )}

      <p className="home-aggiungi-msg" role="status" aria-live="polite">{messaggio}</p>
    </div>
  );
}

/** "Questo mese": alimenti salvati dallo spreco, buttati e piatti cucinati. */
function StatisticheMese({ consumi }) {
  const { t } = useLingua();
  const { salvati, buttati, cucinati } = statisticheMese(consumi);
  if (!salvati && !buttati && !cucinati) return null;
  return (
    <section className="home-stat" aria-labelledby="home-stat-titolo">
      <h2 className="home-stat-titolo" id="home-stat-titolo"><span aria-hidden="true">🌱</span> {t("home_mese")}</h2>
      <ul className="home-stat-voci">
        <li className="home-stat-voce home-stat-voce--salvati"><strong>{salvati}</strong> {t(salvati === 1 ? "home_salvati_1" : "home_salvati_n")}</li>
        {cucinati > 0 && <li className="home-stat-voce"><strong>{cucinati}</strong> {t(cucinati === 1 ? "home_cucinati_1" : "home_cucinati_n")}</li>}
        {buttati > 0 && <li className="home-stat-voce home-stat-voce--buttati"><strong>{buttati}</strong> {t(buttati === 1 ? "home_buttati_1" : "home_buttati_n")}</li>}
      </ul>
    </section>
  );
}
