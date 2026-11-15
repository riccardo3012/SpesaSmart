package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * Rappresenta una catena di supermercati (es. Carrefour, Esselunga).
 *
 * - nomeNormalizzato: chiave interna senza spazi/maiuscole (es. "carrefour").
 *   Serve a evitare i duplicati e a riconoscere le varianti.
 * - etichetta: nome visibile all'utente (es. "Carrefour").
 * - alias: varianti conosciute che ricadono su questa catena
 *   (es. "carrefour express", "carrefour market" -> Carrefour).
 * - creatoDaUtente: false per le catene precaricate, true se aggiunta da un utente.
 */
@Entity
@Table(
    name = "supermercati",
    uniqueConstraints = @UniqueConstraint(name = "uk_super_nome", columnNames = "nome_normalizzato")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Supermercato {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nome_normalizzato", nullable = false, unique = true, length = 120)
    private String nomeNormalizzato;

    @Column(nullable = false, length = 120)
    private String etichetta;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "supermercato_alias", joinColumns = @JoinColumn(name = "supermercato_id"))
    @Column(name = "alias", length = 120)
    private List<String> alias = new ArrayList<>();

    @Column(name = "creato_da_utente", nullable = false)
    private boolean creatoDaUtente = false;

    public Supermercato(String nomeNormalizzato, String etichetta, List<String> alias, boolean creatoDaUtente) {
        this.nomeNormalizzato = nomeNormalizzato;
        this.etichetta = etichetta;
        this.alias = alias != null ? alias : new ArrayList<>();
        this.creatoDaUtente = creatoDaUtente;
    }
}
