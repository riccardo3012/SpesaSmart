package com.spesasmart.repository;

import com.spesasmart.model.ListaSpesa;
import com.spesasmart.model.Utente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ListaSpesaRepository extends JpaRepository<ListaSpesa, Long> {

    /**
     * Le liste di un utente, con le voci e i relativi prodotti già
     * caricati nella stessa query.
     *
     * JOIN FETCH evita la LazyInitializationException: senza questo,
     * "voci" e "prodotto" verrebbero caricati solo al primo accesso,
     * che nel nostro caso avviene nel DTO, quando la transazione che
     * ha eseguito la query è già chiusa (open-in-view è disattivato
     * di proposito, per non tenere connessioni al database aperte
     * più del necessario).
     *
     * DISTINCT evita righe duplicate: una lista con 3 voci produrrebbe
     * altrimenti 3 righe della stessa lista dal join.
     */
    @Query("SELECT DISTINCT l FROM ListaSpesa l " +
           "LEFT JOIN FETCH l.voci v " +
           "LEFT JOIN FETCH v.prodotto " +
           "WHERE l.utente = :utente " +
           "ORDER BY l.creataIl DESC")
    List<ListaSpesa> findByUtenteOrderByCreataIlDesc(@Param("utente") Utente utente);

    /**
     * Cerca una lista verificando CONTEMPORANEAMENTE id e proprietario.
     * È la difesa contro l'accesso alle liste altrui: se la lista esiste
     * ma è di un altro utente, il risultato è vuoto.
     *
     * Anche qui le voci sono caricate subito, per lo stesso motivo.
     */
    @Query("SELECT l FROM ListaSpesa l " +
           "LEFT JOIN FETCH l.voci v " +
           "LEFT JOIN FETCH v.prodotto " +
           "WHERE l.id = :id AND l.utente = :utente")
    Optional<ListaSpesa> findByIdAndUtente(@Param("id") Long id, @Param("utente") Utente utente);
}
