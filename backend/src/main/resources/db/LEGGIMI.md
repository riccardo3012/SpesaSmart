# Struttura del database

Lo schema **non** si trova più in questa cartella come file unico.

È gestito da Flyway attraverso le migrazioni in:

    db/migration/

Il file `V1__struttura_iniziale.sql` contiene la struttura completa.
Ogni modifica successiva è una nuova migrazione (V2, V3, ...).

Per capire come funziona, vedi `GUIDA_FLYWAY.md` nella cartella del backend.
