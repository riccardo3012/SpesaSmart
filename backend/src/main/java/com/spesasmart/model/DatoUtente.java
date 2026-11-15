package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Un blocco di dati personali sincronizzato tra i dispositivi
 * (es. chiave "lista" → la lista della spesa in JSON). Vedi V8.
 */
@Entity
@Table(name = "dati_utente",
       uniqueConstraints = @UniqueConstraint(name = "uk_dati_utente_chiave", columnNames = {"utente_id", "chiave"}))
@Getter
@Setter
@NoArgsConstructor
public class DatoUtente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "utente_id", nullable = false)
    private Utente utente;

    @Column(nullable = false, length = 40)
    private String chiave;

    /** JSON così come lo salva l'app. */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String valore;

    @Column(nullable = false)
    private long versione;

    @Column(name = "aggiornato_il", nullable = false)
    private Instant aggiornatoIl;
}
