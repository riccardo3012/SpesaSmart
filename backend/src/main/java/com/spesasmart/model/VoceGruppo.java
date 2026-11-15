package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Un prodotto nella lista della spesa condivisa di un gruppo.
 * Tiene traccia di chi l'ha aggiunto e se è stato preso.
 */
@Entity
@Table(name = "voci_gruppo")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class VoceGruppo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "gruppo_id", nullable = false)
    private Gruppo gruppo;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(length = 10)
    private String emoji;

    @Column(length = 50)
    private String quantita;

    /** Se è già stato preso (spuntato) da qualcuno. */
    @Column(nullable = false)
    private boolean preso = false;

    /** Chi ha aggiunto la voce. */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "aggiunto_da_id")
    private Utente aggiuntoDa;

    @CreationTimestamp
    @Column(name = "aggiunto_il", updatable = false)
    private LocalDateTime aggiuntoIl;

    /**
     * Due entità sono la stessa se hanno lo stesso identificativo.
     *
     * Il confronto NON usa gli altri campi: un'entità appena creata e la
     * stessa entità ricaricata dal database devono risultare uguali anche
     * se una delle due ha relazioni non ancora caricate.
     */
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof VoceGruppo altro)) return false;
        // Due entità non ancora salvate non sono mai uguali tra loro
        return id != null && id.equals(altro.id);
    }

    /**
     * Valore costante invece dell'identificativo.
     *
     * Sembra controintuitivo, ma è la scelta corretta con JPA: se
     * l'entità viene messa in una raccolta prima di essere salvata,
     * il suo id è ancora null e cambierebbe dopo il salvataggio,
     * rendendola irreperibile nella raccolta stessa.
     */
    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Override
    public String toString() {
        return "VoceGruppo{id=" + id + "}";
    }
}
