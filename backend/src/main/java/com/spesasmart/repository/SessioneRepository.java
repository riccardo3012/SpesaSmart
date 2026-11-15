package com.spesasmart.repository;

import com.spesasmart.model.Sessione;
import com.spesasmart.model.Utente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * NOTA SULLE QUERY DI MODIFICA
 * Le revoche usano UPDATE diretti invece di caricare e salvare l'oggetto:
 * è più efficiente quando si revocano molte sessioni insieme. In cambio
 * serve clearAutomatically, altrimenti gli oggetti già caricati in memoria
 * conserverebbero lo stato precedente e una lettura successiva nella stessa
 * transazione vedrebbe la sessione ancora attiva.
 */
@Repository
public interface SessioneRepository extends JpaRepository<Sessione, Long> {

    Optional<Sessione> findBySessioneId(String sessioneId);

    /** Le sessioni di un utente, dalla più recente. */
    List<Sessione> findByUtenteOrderByUltimaAttivitaDesc(Utente utente);

    /** Revoca una singola sessione. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Sessione s SET s.revocata = true WHERE s.sessioneId = :sessioneId")
    int revoca(@Param("sessioneId") String sessioneId);

    /** Revoca tutte le sessioni di un utente. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Sessione s SET s.revocata = true WHERE s.utente = :utente")
    int revocaTutte(@Param("utente") Utente utente);

    /**
     * Revoca tutte le sessioni tranne una.
     * Usato dal cambio password: chi sta cambiando la password resta
     * connesso, tutti gli altri dispositivi vengono disconnessi.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Sessione s SET s.revocata = true "
         + "WHERE s.utente = :utente AND s.sessioneId <> :eccetto")
    int revocaTutteTranne(@Param("utente") Utente utente,
                          @Param("eccetto") String eccetto);

    /** Aggiorna il momento dell'ultima attività. */
    @Modifying
    @Query("UPDATE Sessione s SET s.ultimaAttivita = :ora WHERE s.sessioneId = :sessioneId")
    void segnaAttivita(@Param("sessioneId") String sessioneId, @Param("ora") Instant ora);

    /** Pulizia periodica delle sessioni scadute. */
    @Modifying
    @Query("DELETE FROM Sessione s WHERE s.scadenza < :ora")
    void eliminaScadute(@Param("ora") Instant ora);
}
