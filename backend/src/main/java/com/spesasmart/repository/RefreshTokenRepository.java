package com.spesasmart.repository;

import com.spesasmart.model.RefreshToken;
import com.spesasmart.model.Utente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByToken(String token);

    /** Le sessioni ancora aperte di un utente, dalla più recente. */
    @Query("SELECT rt FROM RefreshToken rt " +
           "WHERE rt.utente = :utente AND rt.consumato = false AND rt.scadenza > :ora " +
           "ORDER BY rt.usatoIl DESC NULLS LAST")
    List<RefreshToken> sessioniAttive(@Param("utente") Utente utente,
                                      @Param("ora") Instant ora);

    /**
     * Consuma un token in modo atomico: lo marca come usato SOLO se non
     * lo era già, e restituisce quante righe ha effettivamente modificato.
     *
     * È il cuore della protezione contro la concorrenza. Con l'approccio
     * precedente (leggi → verifica → elimina) due richieste simultanee
     * potevano entrambe leggere lo stesso token valido prima che una
     * delle due lo eliminasse, e generare due sessioni.
     *
     * Qui è il database a garantire l'esclusività: la condizione
     * "consumato = false" viene valutata dentro l'aggiornamento stesso,
     * quindi solo UNA delle due richieste ottiene 1 come risultato.
     * L'altra ottiene 0 e sa di aver perso la corsa.
     */
    @Modifying
    @Query("UPDATE RefreshToken rt SET rt.consumato = true, rt.usatoIl = :ora " +
           "WHERE rt.token = :token AND rt.consumato = false AND rt.scadenza > :ora")
    int consumaAtomicamente(@Param("token") String token, @Param("ora") Instant ora);

    /** Elimina tutti i token di un utente (logout da tutti i dispositivi). */
    @Modifying
    @Query("DELETE FROM RefreshToken rt WHERE rt.utente = :utente")
    void deleteByUtente(@Param("utente") Utente utente);

    /** Elimina una singola sessione (logout da questo dispositivo). */
    @Modifying
    @Query("DELETE FROM RefreshToken rt WHERE rt.token = :token")
    void deleteByToken(@Param("token") String token);

    /**
     * Elimina i token di rinnovo appartenenti a una sessione.
     *
     * Serve alla revoca di un dispositivo: senza, chiudere una sessione
     * bloccherebbe solo il suo access token, lasciando al dispositivo il
     * modo di rientrare subito rinnovando con il refresh token ancora
     * valido. Access e refresh devono decadere insieme.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM RefreshToken rt WHERE rt.sessioneId = :sessioneId")
    void deleteBySessioneId(@Param("sessioneId") String sessioneId);

    /** Pulizia periodica: token scaduti o già consumati da tempo. */
    @Modifying
    @Query("DELETE FROM RefreshToken rt WHERE rt.scadenza < :ora " +
           "OR (rt.consumato = true AND rt.usatoIl < :limiteConsumati)")
    void deleteScaduti(@Param("ora") Instant ora,
                       @Param("limiteConsumati") Instant limiteConsumati);
}
