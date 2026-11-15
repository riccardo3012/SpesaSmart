package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Carta fedeltà di un utente.
 * L'immagine (foto della carta) è salvata come stringa base64.
 * Il codice a barre, se scansionato, è salvato come testo.
 */
@Entity
@Table(name = "carte_fedelta")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CartaFedelta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Nome del negozio/catena (es. "Esselunga"). */
    @Column(nullable = false, length = 120)
    private String nome;

    /** Numero/codice della carta (digitato o da scansione). Opzionale. */
    @Column(length = 200)
    private String codice;

    /**
     * Foto della carta come data URL base64.
     * Può essere lunga: la colonna è TEXT (senza limite di lunghezza),
     * come la crea la migrazione V1. Niente @Lob: su PostgreSQL farebbe
     * aspettare a Hibernate un CLOB e l'avvio fallirebbe in validazione.
     */
    @Column(columnDefinition = "TEXT")
    private String immagine;

    /** Colore per visualizzare la carta nella UI (hex). */
    @Column(length = 20)
    private String colore;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "utente_id", nullable = false)
    private Utente utente;

    @CreationTimestamp
    @Column(name = "creata_il", updatable = false)
    private LocalDateTime creataIl;
}
