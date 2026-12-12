// Registro di ciò che esce dal frigo (chiave ss_consumi, sincronizzata).
// Funzioni pure: si provano con `npm test`.
//
// Voci (ognuna con un "id" univoco, così due voci uguali nello stesso
// giorno restano due anche quando la sincronizzazione unisce i registri):
//   { data, tipo: "cucinato", ricettaId, alimenti: [nomi], salvati }
//   { data, tipo: "consumato", alimenti: [nome], salvati }   tolto dal frigo a mano
//   { data, tipo: "buttato",   alimenti: [nome], salvati: 0 }
// Le voci registrate prima che esistesse "tipo" sono piatti cucinati.
// "salvati" = alimenti usati quando mancavano al massimo 2 giorni alla scadenza.

import { giorniAllaScadenza, isoDaData } from "./abbinamento.js";

export const MAX_VOCI = 500;

const salvato = (a, oggi) => {
  const g = giorniAllaScadenza(a.scadenza, oggi);
  return g !== null && g >= 0 && g <= 2;
};

/** Id univoco di una voce: momento + parte casuale. */
export function nuovoId() {
  const casuale = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  return `c${Date.now().toString(36)}-${casuale}`;
}

/** Voce per "Ho cucinato". */
export function voceCucinato(ricettaId, alimenti, oggi = new Date()) {
  return {
    id: nuovoId(), data: isoDaData(oggi), tipo: "cucinato", ricettaId,
    alimenti: alimenti.map(a => a.nome),
    salvati: alimenti.filter(a => salvato(a, oggi)).length,
  };
}

/** Voce per un alimento tolto dal frigo a mano: tipo "consumato" o "buttato". */
export function voceTolto(alimento, tipo, oggi = new Date()) {
  return {
    id: nuovoId(), data: isoDaData(oggi), tipo,
    alimenti: [alimento.nome],
    salvati: tipo === "consumato" && salvato(alimento, oggi) ? 1 : 0,
  };
}

/** Aggiunge una voce in cima al registro, tenendone al massimo MAX_VOCI. */
export const registra = (consumi, voce) => [voce, ...(consumi ?? [])].slice(0, MAX_VOCI);

/** Totali del mese di `oggi`: alimenti salvati dallo spreco, alimenti buttati, piatti cucinati. */
export function statisticheMese(consumi, oggi = new Date()) {
  const mese = isoDaData(oggi).slice(0, 7);
  const r = { salvati: 0, buttati: 0, cucinati: 0 };
  for (const v of consumi ?? []) {
    if (!v?.data?.startsWith(mese)) continue;
    if (v.tipo === "buttato") r.buttati += v.alimenti?.length ?? 0;
    else r.salvati += v.salvati ?? 0;
    if (v.tipo === "cucinato" || v.tipo === undefined) r.cucinati++;
  }
  return r;
}
