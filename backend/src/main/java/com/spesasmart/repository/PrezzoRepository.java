package com.spesasmart.repository;

import com.spesasmart.model.Prezzo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PrezzoRepository extends JpaRepository<Prezzo, Long> {

    /**
     * Tutti i prezzi di un prodotto in una città, ordinati dal più recente.
     * Usato per calcolare media e ultimo prezzo per ciascun supermercato.
     */
    @Query("SELECT p FROM Prezzo p " +
           "WHERE p.prodottoId = :prodottoId " +
           "AND LOWER(p.citta) = LOWER(:citta) " +
           "ORDER BY p.insertoIl DESC")
    List<Prezzo> findByProdottoAndCitta(@Param("prodottoId") String prodottoId,
                                        @Param("citta") String citta);

    /**
     * Prezzi di un prodotto in un supermercato+città specifici, dal più recente.
     */
    @Query("SELECT p FROM Prezzo p " +
           "WHERE p.prodottoId = :prodottoId " +
           "AND p.supermercato.id = :supermercatoId " +
           "AND LOWER(p.citta) = LOWER(:citta) " +
           "ORDER BY p.insertoIl DESC")
    List<Prezzo> findByProdottoSupermercatoCitta(@Param("prodottoId") String prodottoId,
                                                 @Param("supermercatoId") Long supermercatoId,
                                                 @Param("citta") String citta);
}
