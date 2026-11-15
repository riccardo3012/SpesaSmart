package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.Instant;

/**
 * Token temporaneo per il recupero della password.
 *
 * Viene creato quando l'utente chiede di reimpostare la password e
 * inviato via email. Vale un'ora e può essere usato una sola volta.
 */
@Entity
@Table(
    name = "token_reset_password",
    uniqueConstraints = @UniqueConstraint(name = "uk_reset_token", columnNames = "token")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TokenResetPassword {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 255)
    private String token;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "utente_id", nullable = false)
    private Utente utente;

    @Column(nullable = false)
    private Instant scadenza;

    /** Diventa true dopo l'uso: impedisce di riutilizzare lo stesso link. */
    @Column(nullable = false)
    private boolean usato = false;

    @Column(name = "creato_il", nullable = false)
    private Instant creatoIl = Instant.now();

    public boolean isScaduto() {
        return Instant.now().isAfter(scadenza);
    }

    public boolean isValido() {
        return !usato && !isScaduto();
    }
}
