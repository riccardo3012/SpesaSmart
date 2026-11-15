-- ═══════════════════════════════════════════════════════════════
--  V6 — Avvisi di scadenza dell'abbonamento
--
--  Tiene traccia dell'ultimo avviso già inviato a ciascun utente,
--  espresso in giorni di anticipo (30 o 7). Senza questo dato il
--  controllo giornaliero manderebbe un'email al giorno per tutto
--  il mese precedente alla scadenza.
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE utenti
    ADD COLUMN pro_avviso_inviato INTEGER;

COMMENT ON COLUMN utenti.pro_avviso_inviato IS
    'Giorni di anticipo dell''ultimo avviso inviato (30 o 7), NULL se nessuno';
