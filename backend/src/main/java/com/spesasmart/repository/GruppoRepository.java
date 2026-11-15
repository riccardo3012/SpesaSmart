package com.spesasmart.repository;

import com.spesasmart.model.Gruppo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GruppoRepository extends JpaRepository<Gruppo, Long> {

    Optional<Gruppo> findByCodiceInvito(String codiceInvito);

    boolean existsByCodiceInvito(String codiceInvito);

    /** Tutti i gruppi di cui l'utente è membro. */
    @Query("SELECT m.gruppo FROM MembroGruppo m WHERE m.utente.id = :utenteId ORDER BY m.gruppo.creatoIl DESC")
    List<Gruppo> findGruppiDiUtente(@Param("utenteId") Long utenteId);
}
