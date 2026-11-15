package com.spesasmart.repository;

import com.spesasmart.model.CartaFedelta;
import com.spesasmart.model.Utente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CartaFedeltaRepository extends JpaRepository<CartaFedelta, Long> {

    // Tutte le carte di un utente, dalla più recente
    List<CartaFedelta> findByUtenteOrderByCreataIlDesc(Utente utente);

    // Per verificare che una carta appartenga davvero all'utente prima di eliminarla
    long countByIdAndUtente(Long id, Utente utente);

    /** Quante carte ha già salvato questo utente. */
    long countByUtente(Utente utente);
}
