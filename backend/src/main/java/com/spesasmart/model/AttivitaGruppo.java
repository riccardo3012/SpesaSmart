package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Un evento accaduto in un gruppo: serve per la bacheca delle notifiche.
 *
 * Esempi: "Marco ha aggiunto il latte alla lista",
 *         "Giulia ha segnalato che il pane è finito".
 */
@Entity
@Table(
    name = "attivita_gruppo",
    indexes = @Index(name = "idx_attivita_gruppo", columnList = "gruppo_id, creata_il")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AttivitaGruppo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "gruppo_id", nullable = false)
    private Gruppo gruppo;

    /**
     * Tipo di evento, usato dal frontend per scegliere icona e frase:
     * LISTA_AGGIUNTA, LISTA_PRESA, LISTA_RIMOSSA,
     * FRIGO_AGGIUNTO, FRIGO_RIMOSSO, FRIGO_FINITO,
     * MEMBRO_ENTRATO, MEMBRO_USCITO
     */
    @Column(nullable = false, length = 30)
    private String tipo;

    /** Nome del prodotto coinvolto, se l'evento lo riguarda. */
    @Column(length = 150)
    private String prodotto;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "autore_id")
    private Utente autore;

    @CreationTimestamp
    @Column(name = "creata_il", updatable = false)
    private LocalDateTime creataIl;
}
