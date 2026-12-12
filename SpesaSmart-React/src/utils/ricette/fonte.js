// Unico punto da cui la pagina "Cosa cucino?" ottiene le proposte.
//
// Oggi usa solo il motore locale (ricettario di SpesaSmart). In futuro
// potrà aggiungere proposte di un servizio esterno passando dal backend
// (es. /api/ricette/proposte): la chiave dell'API esterna starà solo sul
// server, mai nel frontend. Quelle proposte avranno origine "esterna".

import { proponi, piuVeloci } from "./abbinamento.js";

const conOrigine = (p) => ({ ...p, origine: "spesasmart" });

/**
 * @param frigo    alimenti del frigo personale
 * @param opzioni  { vegetariana, tempoMax, esclusi, oggi, richiesti }
 * @returns {Promise<{ proposte: Array, alternative: Array }>}
 *   alternative: le ricette più veloci, solo se non ci sono proposte e non
 *   si stanno cercando ricette per alimenti precisi (`richiesti`)
 */
export async function cercaProposte(frigo, opzioni = {}) {
  const proposte = proponi(frigo, opzioni).map(conOrigine);
  const alternative = proposte.length || opzioni.richiesti?.length ? [] : piuVeloci(frigo, { ...opzioni, n: 3 }).map(conOrigine);
  return { proposte, alternative };
}
