package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Collega un utente a un gruppo (chi fa parte di cosa).
 */
@Entity
@Table(
    name = "membri_gruppo",
    uniqueConstraints = @UniqueConstraint(name = "uk_membro", columnNames = {"gruppo_id", "utente_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MembroGruppo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "gruppo_id", nullable = false)
    private Gruppo gruppo;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "utente_id", nullable = false)
    private Utente utente;

    @CreationTimestamp
    @Column(name = "entrato_il", updatable = false)
    private LocalDateTime entratoIl;

    /** Ultima volta che questo membro ha aperto le notifiche del gruppo. */
    @Column(name = "notifiche_viste_il")
    private LocalDateTime notificheVisteIl;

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
        if (!(o instanceof MembroGruppo altro)) return false;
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
        return "MembroGruppo{id=" + id + "}";
    }
}
