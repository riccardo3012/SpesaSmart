package com.spesasmart.repository;

import com.spesasmart.model.Prodotto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProdottoRepository extends JpaRepository<Prodotto, Long> {
    List<Prodotto> findByCategoriaId(Long categoriaId);
    Optional<Prodotto> findByBarcode(String barcode);
    Optional<Prodotto> findByCodice(String codice);
    List<Prodotto> findByNomeContainingIgnoreCase(String nome);
}
