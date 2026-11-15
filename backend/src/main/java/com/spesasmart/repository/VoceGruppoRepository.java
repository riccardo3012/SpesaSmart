package com.spesasmart.repository;

import com.spesasmart.model.Gruppo;
import com.spesasmart.model.VoceGruppo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VoceGruppoRepository extends JpaRepository<VoceGruppo, Long> {

    List<VoceGruppo> findByGruppoOrderByAggiuntoIlAsc(Gruppo gruppo);

    void deleteByGruppo(Gruppo gruppo);
}
