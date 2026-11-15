package com.spesasmart.repository;

import com.spesasmart.model.DatoUtente;
import com.spesasmart.model.Utente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface DatoUtenteRepository extends JpaRepository<DatoUtente, Long> {

    List<DatoUtente> findByUtente(Utente utente);

    Optional<DatoUtente> findByUtenteAndChiave(Utente utente, String chiave);

    /**
     * Aggiorna il valore SOLO se la versione sul server è ancora quella da
     * cui è partito il dispositivo. Il controllo avviene dentro l'UPDATE:
     * se due dispositivi salvano insieme, uno solo ottiene 1, l'altro 0
     * e sa che deve prima recuperare le modifiche altrui.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE DatoUtente d SET d.valore = :valore, d.versione = d.versione + 1, d.aggiornatoIl = :ora " +
           "WHERE d.utente = :utente AND d.chiave = :chiave AND d.versione = :versioneBase")
    int aggiornaSeVersione(@Param("utente") Utente utente,
                           @Param("chiave") String chiave,
                           @Param("valore") String valore,
                           @Param("versioneBase") long versioneBase,
                           @Param("ora") Instant ora);

    @Modifying
    @Query("DELETE FROM DatoUtente d WHERE d.utente = :utente")
    void eliminaDiUtente(@Param("utente") Utente utente);
}
