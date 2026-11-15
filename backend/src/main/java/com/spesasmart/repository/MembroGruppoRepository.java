package com.spesasmart.repository;

import com.spesasmart.model.Gruppo;
import com.spesasmart.model.MembroGruppo;
import com.spesasmart.model.Utente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MembroGruppoRepository extends JpaRepository<MembroGruppo, Long> {

    List<MembroGruppo> findByGruppo(Gruppo gruppo);

    Optional<MembroGruppo> findByGruppoAndUtente(Gruppo gruppo, Utente utente);

    boolean existsByGruppoAndUtente(Gruppo gruppo, Utente utente);

    long countByGruppo(Gruppo gruppo);
}
