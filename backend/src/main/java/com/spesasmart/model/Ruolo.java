package com.spesasmart.model;

/**
 * Ruoli disponibili nell'applicazione SpesaSmart.
 *
 * UTENTE_BASE  → Registrazione gratuita. Può consultare categorie/prodotti,
 *                gestire la propria lista della spesa e il proprio frigo.
 *
 * UTENTE_PRO   → Piano a pagamento. Tutto di BASE +
 *                accesso al confronto prezzi avanzato,
 *                statistiche spesa personali,
 *                commenti illimitati e badge PRO nel profilo.
 *
 * ADMIN        → Gestione completa: utenti, categorie, prodotti,
 *                commenti, statistiche globali.
 */
public enum Ruolo {
    UTENTE_BASE,
    UTENTE_PRO,
    ADMIN
}
