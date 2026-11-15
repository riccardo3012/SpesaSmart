package com.spesasmart.repository;

import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UtenteRepository extends JpaRepository<Utente, Long> {

    Optional<Utente> findByEmail(String email);

    boolean existsByEmail(String email);

    // Per la verifica email
    Optional<Utente> findByTokenVerifica(String token);

    // Tutti gli utenti di un determinato ruolo (paginati, per admin)
    Page<Utente> findByRuolo(Ruolo ruolo, Pageable pageable);

    // Utenti attivi / disattivi
    Page<Utente> findByAttivo(boolean attivo, Pageable pageable);

    // Ricerca per nome o email (admin)
    @Query("SELECT u FROM Utente u WHERE " +
           "LOWER(u.nome) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           "LOWER(u.cognome) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           "LOWER(u.email) LIKE LOWER(CONCAT('%',:q,'%'))")
    Page<Utente> cerca(@Param("q") String query, Pageable pageable);

    // Aggiorna l'ultimo accesso senza caricare l'entità
    @Modifying
    @Query("UPDATE Utente u SET u.ultimoAccesso = :ts WHERE u.id = :id")
    void aggiornaUltimoAccesso(@Param("id") Long id, @Param("ts") LocalDateTime ts);

    // Contatori per la dashboard admin
    long countByRuolo(Ruolo ruolo);
    long countByAttivo(boolean attivo);

    /**
     * Utenti con abbonamento scaduto ma ruolo ancora PRO.
     * Sono quelli da riportare alla versione base.
     */
    @Query("SELECT u FROM Utente u WHERE u.ruolo = com.spesasmart.model.Ruolo.UTENTE_PRO "
         + "AND u.proScadenza IS NOT NULL AND u.proScadenza < :ora")
    List<Utente> findProScaduti(@Param("ora") LocalDateTime ora);

    /** Utenti il cui abbonamento scade entro il periodo indicato. */
    @Query("SELECT u FROM Utente u WHERE u.ruolo = com.spesasmart.model.Ruolo.UTENTE_PRO "
         + "AND u.proScadenza IS NOT NULL "
         + "AND u.proScadenza BETWEEN :da AND :a")
    List<Utente> findProInScadenza(@Param("da") LocalDateTime da,
                                   @Param("a") LocalDateTime a);
}