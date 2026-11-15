package com.spesasmart.repository;

import com.spesasmart.model.AttivitaGruppo;
import com.spesasmart.model.Gruppo;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AttivitaGruppoRepository extends JpaRepository<AttivitaGruppo, Long> {

    /** Ultimi eventi del gruppo, dal più recente. */
    List<AttivitaGruppo> findByGruppoOrderByCreataIlDesc(Gruppo gruppo, Pageable pageable);

    /** Quante novità dopo l'ultima visita del membro. */
    long countByGruppoAndCreataIlAfter(Gruppo gruppo, LocalDateTime dopo);
}
