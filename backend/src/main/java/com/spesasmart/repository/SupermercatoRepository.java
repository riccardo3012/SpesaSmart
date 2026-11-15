package com.spesasmart.repository;

import com.spesasmart.model.Supermercato;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SupermercatoRepository extends JpaRepository<Supermercato, Long> {

    Optional<Supermercato> findByNomeNormalizzato(String nomeNormalizzato);

    boolean existsByNomeNormalizzato(String nomeNormalizzato);

    // Per la ricerca "somigliante" anti-duplicati
    List<Supermercato> findByEtichettaContainingIgnoreCase(String testo);
}
