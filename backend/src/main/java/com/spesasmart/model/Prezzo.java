package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Un prezzo inserito da un utente per un prodotto, in un supermercato e città.
 *
 * L'unità (kg / litro / pezzo) rende i prezzi confrontabili tra utenti:
 * si salva sempre il prezzo per unità standard.
 */
@Entity
@Table(
    name = "prezzi",
    indexes = {
        @Index(name = "idx_prezzo_ricerca", columnList = "prodotto_id, supermercato_id, citta")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Prezzo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Identificativo del prodotto (es. "limoni").
     * Corrisponde all'id dei prodotti definiti nel frontend.
     */
    @Column(name = "prodotto_id", nullable = false, length = 80)
    private String prodottoId;

    /** Nome leggibile del prodotto, per comodità (es. "Limoni"). */
    @Column(name = "prodotto_nome", length = 120)
    private String prodottoNome;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "supermercato_id", nullable = false)
    private Supermercato supermercato;

    @Column(nullable = false, length = 120)
    private String citta;

    /** Prezzo per unità (es. 2.50 = 2,50€ al kg). */
    @Column(nullable = false)
    private Double prezzo;

    /** Unità di misura: "kg", "litro" o "pezzo". */
    @Column(nullable = false, length = 10)
    private String unita;

    /** Chi ha inserito il prezzo (per trasparenza e futura moderazione). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "inserito_da_id")
    private Utente insertoDa;

    @CreationTimestamp
    @Column(name = "inserito_il", updatable = false)
    private LocalDateTime insertoIl;
}
