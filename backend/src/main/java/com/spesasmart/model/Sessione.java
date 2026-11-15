package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.Instant;

/**
 * Una sessione attiva, cioè un dispositivo collegato all'account.
 *
 * PERCHÉ ESISTE
 * Gli access token JWT sono validi fino alla loro scadenza naturale e
 * non si possono "spegnere": una volta emessi, il server non li rivede
 * più. Questo va bene finché nulla cambia, ma se l'utente chiude una
 * sessione da un dispositivo perso o rubato, quel token continuerebbe
 * a funzionare fino a scadenza.
 *
 * Ogni access token porta con sé l'identificativo della sessione a cui
 * appartiene: revocando la sessione, il token diventa immediatamente
 * inutilizzabile anche se non è ancora scaduto.
 *
 * A differenza del refresh token, che cambia a ogni rinnovo, questo
 * identificativo resta lo stesso per tutta la durata della sessione:
 * è il dispositivo, non il singolo token.
 */
@Entity
@Table(
    name = "sessioni",
    uniqueConstraints = @UniqueConstraint(name = "uk_sessione_id", columnNames = "sessione_id"),
    indexes = @Index(name = "idx_sessioni_utente", columnList = "utente_id")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Sessione {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Identificativo che finisce dentro l'access token. */
    @Column(name = "sessione_id", nullable = false, unique = true, length = 64)
    private String sessioneId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "utente_id", nullable = false)
    private Utente utente;

    /** Descrizione del dispositivo, per farlo riconoscere all'utente. */
    @Column(length = 200)
    private String dispositivo;

    @Column(name = "creata_il", nullable = false)
    private Instant creataIl = Instant.now();

    /** Ultima attività: serve a mostrare quali sessioni sono recenti. */
    @Column(name = "ultima_attivita")
    private Instant ultimaAttivita = Instant.now();

    /**
     * Una sessione revocata resta nel database ma non vale più.
     * Non viene eliminata subito perché così l'utente può vedere
     * nell'elenco che quel dispositivo è stato disconnesso.
     */
    @Column(nullable = false)
    private boolean revocata = false;

    @Column(name = "scadenza", nullable = false)
    private Instant scadenza;

    public boolean isValida() {
        return !revocata && Instant.now().isBefore(scadenza);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Sessione altra)) return false;
        return id != null && id.equals(altra.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Override
    public String toString() {
        return "Sessione{id=" + id + "}";
    }
}
