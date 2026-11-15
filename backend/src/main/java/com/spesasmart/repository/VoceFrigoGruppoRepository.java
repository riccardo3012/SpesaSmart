package com.spesasmart.repository;

import com.spesasmart.model.Gruppo;
import com.spesasmart.model.VoceFrigoGruppo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VoceFrigoGruppoRepository extends JpaRepository<VoceFrigoGruppo, Long> {

    List<VoceFrigoGruppo> findByGruppoOrderByRipianoAscAggiuntoIlAsc(Gruppo gruppo);
}
