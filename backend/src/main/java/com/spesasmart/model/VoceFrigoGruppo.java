package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Un alimento nel frigo condiviso di un gruppo.
 *
 * A differenza del frigo personale (che vive nel browser di ciascuno),
 * questo è salvato sul server e visibile a tutti i membri del gruppo.
 */
@Entity
@Table(name = "frigo_gruppo")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class VoceFrigoGruppo {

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

    /** Ripiano del frigo (0, 1, 2). */
    @Column(nullable = false)
    private int ripiano = 0;

    @Column(length = 80)
    private String tipo;

    @Column(length = 50)
    private String quantita;

    /** Data "da consumare preferibilmente entro". */
    private LocalDate scadenza;

    /**
     * Segnalato come finito da qualcuno.
     * Il prodotto resta visibile ma marcato, così tutti sanno che manca.
     */
    @Column(nullable = false)
    private boolean finito = false;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "aggiunto_da_id")
    private Utente aggiuntoDa;

    @CreationTimestamp
    @Column(name = "aggiunto_il", updatable = false)
    private LocalDateTime aggiuntoIl;

    @UpdateTimestamp
    @Column(name = "aggiornato_il")
    private LocalDateTime aggiornatoIl;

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
        if (!(o instanceof VoceFrigoGruppo altro)) return false;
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
        return "VoceFrigoGruppo{id=" + id + "}";
    }
}
