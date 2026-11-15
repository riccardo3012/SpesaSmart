-- ═══════════════════════════════════════════════════════════════
--  V7 — Colonna "codice" per categorie e prodotti
--
--  Le entità Categoria e Prodotto hanno un codice univoco
--  (es. "frutta", "mele") usato per cercarle, ma V1 non lo creava:
--  con ddl-auto=validate l'applicazione non riusciva ad avviarsi.
--
--  Le righe già presenti (se ce ne sono) ricevono un codice
--  provvisorio basato sull'id, così i vincoli si applicano senza errori.
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE categorie ADD COLUMN codice VARCHAR(50);
UPDATE categorie SET codice = 'categoria_' || id WHERE codice IS NULL;
ALTER TABLE categorie ALTER COLUMN codice SET NOT NULL;
ALTER TABLE categorie ADD CONSTRAINT uk_categorie_codice UNIQUE (codice);

ALTER TABLE prodotti ADD COLUMN codice VARCHAR(80);
UPDATE prodotti SET codice = 'prodotto_' || id WHERE codice IS NULL;
ALTER TABLE prodotti ALTER COLUMN codice SET NOT NULL;
ALTER TABLE prodotti ADD CONSTRAINT uk_prodotti_codice UNIQUE (codice);
