package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Un gruppo di spesa condivisa (es. "Casa Via Roma").
 * Si entra tramite un codice invito da condividere.
 */
@Entity
@Table(
    name = "gruppi",
    uniqueConstraints = @UniqueConstraint(name = "uk_gruppo_codice", columnNames = "codice_invito")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Gruppo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nome;

    /** Codice da condividere per entrare (es. "CASA-4B7X"). */
    @Column(name = "codice_invito", nullable = false, unique = true, length = 20)
    private String codiceInvito;

    /** Chi ha creato il gruppo (è anche membro). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creatore_id", nullable = false)
    private Utente creatore;

    @OneToMany(mappedBy = "gruppo", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<MembroGruppo> membri = new ArrayList<>();

    @OneToMany(mappedBy = "gruppo", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<VoceGruppo> voci = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "creato_il", updatable = false)
    private LocalDateTime creatoIl;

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
        if (!(o instanceof Gruppo altro)) return false;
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
        return "Gruppo{id=" + id + "}";
    }
}
