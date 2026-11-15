package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.Instant;

/**
 * Token di refresh per il rinnovo del JWT senza re-login.
 * Viene invalidato dopo l'uso o alla scadenza.
 */
@Entity
@Table(name = "refresh_token")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 255)
    private String token;

    @Column(nullable = false)
    private Instant scadenza;

    /**
     * Descrizione sintetica del dispositivo da cui è stata aperta la
     * sessione, ricavata dal browser. Serve a mostrare all'utente
     * l'elenco delle sessioni attive in modo riconoscibile
     * ("Chrome su Android") invece di una sequenza di caratteri.
     */
    @Column(name = "dispositivo", length = 200)
    private String dispositivo;

    /** Ultima volta che questa sessione è stata usata per rinnovarsi. */
    @Column(name = "usato_il")
    private Instant usatoIl;

    /**
     * Consumato dalla rotazione: un token può essere usato UNA sola volta.
     * Si marca invece di eliminare subito, così due richieste simultanee
     * non possono entrambe crederlo valido.
     */
    @Column(nullable = false)
    private boolean consumato = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "utente_id", nullable = false)
    private Utente utente;

    /**
     * Sessione a cui questo token appartiene.
     *
     * Access token e refresh token dello stesso dispositivo condividono
     * la sessione: revocandola, entrambi smettono di funzionare insieme.
     * Prima erano due meccanismi separati, e chiudere un dispositivo ne
     * bloccava solo metà: revocando la sessione il refresh restava buono
     * per rientrare, eliminando il refresh l'access continuava a valere
     * fino a scadenza.
     */
    @Column(name = "sessione_id", length = 64)
    private String sessioneId;

    public boolean isScaduto() {
        return scadenza.isBefore(Instant.now());
    }
}
