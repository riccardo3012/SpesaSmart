package com.spesasmart.repository;

import com.spesasmart.model.TokenResetPassword;
import com.spesasmart.model.Utente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface TokenResetPasswordRepository extends JpaRepository<TokenResetPassword, Long> {

    Optional<TokenResetPassword> findByToken(String token);

    /** Invalida i token precedenti dello stesso utente. */
    @Modifying
    @Query("UPDATE TokenResetPassword t SET t.usato = true WHERE t.utente = :utente AND t.usato = false")
    void invalidaPrecedenti(@Param("utente") Utente utente);

    /** Pulizia periodica dei token scaduti. */
    @Modifying
    @Query("DELETE FROM TokenResetPassword t WHERE t.scadenza < :ora")
    void eliminaScaduti(@Param("ora") Instant ora);
}
