-- ═══════════════════════════════════════════════════════════════
--  V1 — Struttura iniziale del database SpesaSmart
--
--  Questa migrazione viene applicata automaticamente da Flyway
--  al primo avvio. NON modificare questo file dopo che è stato
--  eseguito almeno una volta: per cambiare lo schema si crea
--  una nuova migrazione (V2__descrizione.sql, V3__..., ecc.).
-- ═══════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════
--  UTENTI E AUTENTICAZIONE
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE utenti (
    id                       BIGSERIAL     PRIMARY KEY,
    nome                     VARCHAR(80)   NOT NULL,
    cognome                  VARCHAR(80)   NOT NULL,
    email                    VARCHAR(150)  NOT NULL UNIQUE,
    password                 VARCHAR(255)  NOT NULL,
    telefono                 VARCHAR(20),
    data_nascita             DATE,
    avatar_url               VARCHAR(500),
    ruolo                    VARCHAR(20)   NOT NULL DEFAULT 'UTENTE_BASE',
    attivo                   BOOLEAN       NOT NULL DEFAULT TRUE,
    email_verificata         BOOLEAN       NOT NULL DEFAULT FALSE,
    token_verifica           VARCHAR(255),
    token_verifica_scadenza  TIMESTAMP,
    versione_token           INTEGER       NOT NULL DEFAULT 0,
    pro_scadenza             TIMESTAMP,
    creato_il                TIMESTAMP,
    aggiornato_il            TIMESTAMP,
    ultimo_accesso           TIMESTAMP,

    CONSTRAINT chk_utenti_ruolo
        CHECK (ruolo IN ('UTENTE_BASE', 'UTENTE_PRO', 'ADMIN'))
);

CREATE INDEX idx_utenti_email ON utenti (email);
CREATE INDEX idx_utenti_ruolo ON utenti (ruolo);

COMMENT ON TABLE  utenti           IS 'Utenti registrati dell''applicazione';
COMMENT ON COLUMN utenti.password  IS 'Hash BCrypt della password, mai in chiaro';
COMMENT ON COLUMN utenti.ruolo     IS 'UTENTE_BASE | UTENTE_PRO | ADMIN';


CREATE TABLE refresh_token (
    id           BIGSERIAL     PRIMARY KEY,
    token        VARCHAR(255)  NOT NULL UNIQUE,
    utente_id    BIGINT        NOT NULL,
    scadenza     TIMESTAMP     NOT NULL,

    CONSTRAINT fk_refresh_utente
        FOREIGN KEY (utente_id) REFERENCES utenti (id) ON DELETE CASCADE
);

CREATE INDEX idx_refresh_token  ON refresh_token (token);
CREATE INDEX idx_refresh_utente ON refresh_token (utente_id);

COMMENT ON TABLE refresh_token IS 'Token per rinnovare l''accesso senza rifare il login';


-- ═══════════════════════════════════════════════════════════════
--  CATALOGO PRODOTTI (categorie, prodotti, consigli)
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE categorie (
    id           BIGSERIAL     PRIMARY KEY,
    nome         VARCHAR(100)  NOT NULL,
    descrizione  VARCHAR(255),
    emoji        VARCHAR(10),
    colore       VARCHAR(20)
);

COMMENT ON TABLE categorie IS 'Categorie alimentari (frutta, verdura, carne...)';


CREATE TABLE prodotti (
    id            BIGSERIAL     PRIMARY KEY,
    nome          VARCHAR(150)  NOT NULL,
    descrizione   VARCHAR(500),
    emoji         VARCHAR(10),
    barcode       VARCHAR(50),
    categoria_id  BIGINT,

    CONSTRAINT fk_prodotti_categoria
        FOREIGN KEY (categoria_id) REFERENCES categorie (id) ON DELETE SET NULL
);

CREATE INDEX idx_prodotti_categoria ON prodotti (categoria_id);


CREATE TABLE consigli_acquisto (
    id           BIGSERIAL     PRIMARY KEY,
    titolo       VARCHAR(150)  NOT NULL,
    testo        VARCHAR(500),
    icona        VARCHAR(10),
    ordine       INTEGER       NOT NULL DEFAULT 0,
    categoria_id BIGINT        NOT NULL,

    CONSTRAINT fk_consigli_categoria
        FOREIGN KEY (categoria_id) REFERENCES categorie (id) ON DELETE CASCADE
);

CREATE INDEX idx_consigli_categoria ON consigli_acquisto (categoria_id);

COMMENT ON TABLE consigli_acquisto IS 'Consigli su come scegliere un prodotto di qualità';


-- ═══════════════════════════════════════════════════════════════
--  LISTE DELLA SPESA PERSONALI
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE liste_spesa (
    id          BIGSERIAL     PRIMARY KEY,
    nome_lista  VARCHAR(100),
    utente_id   BIGINT        NOT NULL,
    completata  BOOLEAN       NOT NULL DEFAULT FALSE,
    creata_il   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_liste_utente
        FOREIGN KEY (utente_id) REFERENCES utenti (id) ON DELETE CASCADE
);

CREATE INDEX idx_liste_utente ON liste_spesa (utente_id);


CREATE TABLE voci_lista (
    id          BIGSERIAL     PRIMARY KEY,
    lista_id    BIGINT        NOT NULL,
    prodotto_id BIGINT,
    nome_libero VARCHAR(100),
    quantita    INTEGER       NOT NULL DEFAULT 1,
    unita       VARCHAR(50),
    acquistato  BOOLEAN       NOT NULL DEFAULT FALSE,

    CONSTRAINT fk_voci_lista
        FOREIGN KEY (lista_id) REFERENCES liste_spesa (id) ON DELETE CASCADE,
    CONSTRAINT fk_voci_prodotto
        FOREIGN KEY (prodotto_id) REFERENCES prodotti (id) ON DELETE SET NULL
);

CREATE INDEX idx_voci_lista ON voci_lista (lista_id);


-- ═══════════════════════════════════════════════════════════════
--  SPESA SMART — prezzi condivisi tra utenti
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE supermercati (
    id                 BIGSERIAL     PRIMARY KEY,
    nome_normalizzato  VARCHAR(120)  NOT NULL UNIQUE,
    etichetta          VARCHAR(120)  NOT NULL,
    creato_da_utente   BOOLEAN       NOT NULL DEFAULT FALSE
);

COMMENT ON TABLE  supermercati                    IS 'Catene di supermercati';
COMMENT ON COLUMN supermercati.nome_normalizzato  IS 'Chiave interna minuscola senza spazi, per evitare duplicati';
COMMENT ON COLUMN supermercati.creato_da_utente   IS 'FALSE = catena precaricata, TRUE = aggiunta da un utente';


CREATE TABLE supermercato_alias (
    supermercato_id  BIGINT        NOT NULL,
    alias            VARCHAR(120),

    CONSTRAINT fk_alias_supermercato
        FOREIGN KEY (supermercato_id) REFERENCES supermercati (id) ON DELETE CASCADE
);

CREATE INDEX idx_alias_supermercato ON supermercato_alias (supermercato_id);

COMMENT ON TABLE supermercato_alias IS 'Varianti del nome (es. "carrefour express" -> Carrefour)';


CREATE TABLE prezzi (
    id              BIGSERIAL       PRIMARY KEY,
    prodotto_id     VARCHAR(80)     NOT NULL,
    prodotto_nome   VARCHAR(120),
    supermercato_id BIGINT          NOT NULL,
    citta           VARCHAR(120)    NOT NULL,
    prezzo          DOUBLE PRECISION NOT NULL,
    unita           VARCHAR(10)     NOT NULL,
    inserito_da_id  BIGINT,
    inserito_il     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_prezzi_supermercato
        FOREIGN KEY (supermercato_id) REFERENCES supermercati (id) ON DELETE CASCADE,
    CONSTRAINT fk_prezzi_utente
        FOREIGN KEY (inserito_da_id) REFERENCES utenti (id) ON DELETE SET NULL,
    CONSTRAINT chk_prezzi_unita
        CHECK (unita IN ('kg', 'litro', 'pezzo')),
    CONSTRAINT chk_prezzi_positivo
        CHECK (prezzo > 0)
);

CREATE INDEX idx_prezzo_ricerca ON prezzi (prodotto_id, supermercato_id, citta);

COMMENT ON TABLE  prezzi        IS 'Prezzi inseriti dagli utenti, condivisi con la community';
COMMENT ON COLUMN prezzi.unita  IS 'Unità standard per rendere i prezzi confrontabili';


-- ═══════════════════════════════════════════════════════════════
--  CARTE FEDELTÀ
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE carte_fedelta (
    id         BIGSERIAL     PRIMARY KEY,
    nome       VARCHAR(120)  NOT NULL,
    codice     VARCHAR(200),
    immagine   TEXT,
    colore     VARCHAR(20),
    utente_id  BIGINT        NOT NULL,
    creata_il  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_carte_utente
        FOREIGN KEY (utente_id) REFERENCES utenti (id) ON DELETE CASCADE
);

CREATE INDEX idx_carte_utente ON carte_fedelta (utente_id);

COMMENT ON TABLE  carte_fedelta          IS 'Carte fedeltà dei supermercati salvate dagli utenti';
COMMENT ON COLUMN carte_fedelta.immagine IS 'Foto della carta come data URL base64';


-- ═══════════════════════════════════════════════════════════════
--  GRUPPI DI SPESA CONDIVISA
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE gruppi (
    id             BIGSERIAL     PRIMARY KEY,
    nome           VARCHAR(100)  NOT NULL,
    codice_invito  VARCHAR(20)   NOT NULL UNIQUE,
    creatore_id    BIGINT        NOT NULL,
    creato_il      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_gruppi_creatore
        FOREIGN KEY (creatore_id) REFERENCES utenti (id) ON DELETE CASCADE
);

CREATE INDEX idx_gruppi_codice ON gruppi (codice_invito);

COMMENT ON TABLE  gruppi               IS 'Gruppi per la spesa condivisa (es. coinquilini)';
COMMENT ON COLUMN gruppi.codice_invito IS 'Codice da condividere per entrare, es. "7RRM-5VN7"';


CREATE TABLE membri_gruppo (
    id          BIGSERIAL   PRIMARY KEY,
    gruppo_id   BIGINT      NOT NULL,
    utente_id   BIGINT      NOT NULL,
    entrato_il  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notifiche_viste_il TIMESTAMP,

    CONSTRAINT fk_membri_gruppo
        FOREIGN KEY (gruppo_id) REFERENCES gruppi (id) ON DELETE CASCADE,
    CONSTRAINT fk_membri_utente
        FOREIGN KEY (utente_id) REFERENCES utenti (id) ON DELETE CASCADE,
    CONSTRAINT uk_membro
        UNIQUE (gruppo_id, utente_id)
);

CREATE INDEX idx_membri_gruppo ON membri_gruppo (gruppo_id);
CREATE INDEX idx_membri_utente ON membri_gruppo (utente_id);

COMMENT ON TABLE membri_gruppo IS 'Chi fa parte di quale gruppo';


CREATE TABLE voci_gruppo (
    id              BIGSERIAL     PRIMARY KEY,
    gruppo_id       BIGINT        NOT NULL,
    nome            VARCHAR(150)  NOT NULL,
    emoji           VARCHAR(10),
    quantita        VARCHAR(50),
    preso           BOOLEAN       NOT NULL DEFAULT FALSE,
    aggiunto_da_id  BIGINT,
    aggiunto_il     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_voci_gruppo
        FOREIGN KEY (gruppo_id) REFERENCES gruppi (id) ON DELETE CASCADE,
    CONSTRAINT fk_voci_gruppo_utente
        FOREIGN KEY (aggiunto_da_id) REFERENCES utenti (id) ON DELETE SET NULL
);

CREATE INDEX idx_voci_gruppo ON voci_gruppo (gruppo_id);

COMMENT ON TABLE voci_gruppo IS 'Prodotti della lista della spesa condivisa di un gruppo';




CREATE TABLE frigo_gruppo (
    id              BIGSERIAL     PRIMARY KEY,
    gruppo_id       BIGINT        NOT NULL,
    nome            VARCHAR(150)  NOT NULL,
    emoji           VARCHAR(10),
    ripiano         INTEGER       NOT NULL DEFAULT 0,
    tipo            VARCHAR(80),
    quantita        VARCHAR(50),
    scadenza        DATE,
    finito          BOOLEAN       NOT NULL DEFAULT FALSE,
    aggiunto_da_id  BIGINT,
    aggiunto_il     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    aggiornato_il   TIMESTAMP,

    CONSTRAINT fk_frigo_gruppo
        FOREIGN KEY (gruppo_id) REFERENCES gruppi (id) ON DELETE CASCADE,
    CONSTRAINT fk_frigo_utente
        FOREIGN KEY (aggiunto_da_id) REFERENCES utenti (id) ON DELETE SET NULL
);

CREATE INDEX idx_frigo_gruppo ON frigo_gruppo (gruppo_id);

COMMENT ON TABLE  frigo_gruppo        IS 'Frigo condiviso tra i membri di un gruppo';
COMMENT ON COLUMN frigo_gruppo.finito IS 'Segnalato come terminato da un membro';


CREATE TABLE attivita_gruppo (
    id         BIGSERIAL     PRIMARY KEY,
    gruppo_id  BIGINT        NOT NULL,
    tipo       VARCHAR(30)   NOT NULL,
    prodotto   VARCHAR(150),
    autore_id  BIGINT,
    creata_il  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_attivita_gruppo
        FOREIGN KEY (gruppo_id) REFERENCES gruppi (id) ON DELETE CASCADE,
    CONSTRAINT fk_attivita_autore
        FOREIGN KEY (autore_id) REFERENCES utenti (id) ON DELETE SET NULL
);

CREATE INDEX idx_attivita_gruppo ON attivita_gruppo (gruppo_id, creata_il);

COMMENT ON TABLE attivita_gruppo IS 'Bacheca eventi del gruppo, per le notifiche';



CREATE TABLE token_reset_password (
    id         BIGSERIAL     PRIMARY KEY,
    token      VARCHAR(255)  NOT NULL UNIQUE,
    utente_id  BIGINT        NOT NULL,
    scadenza   TIMESTAMP     NOT NULL,
    usato      BOOLEAN       NOT NULL DEFAULT FALSE,
    creato_il  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_reset_utente
        FOREIGN KEY (utente_id) REFERENCES utenti (id) ON DELETE CASCADE
);

CREATE INDEX idx_reset_token ON token_reset_password (token);

COMMENT ON TABLE token_reset_password IS 'Token temporanei per il recupero password (validi 1 ora, usabili una volta)';

-- ═══════════════════════════════════════════════════════════════
--  FINE SCHEMA
-- ═══════════════════════════════════════════════════════════════
