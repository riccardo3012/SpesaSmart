package com.spesasmart.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Rappresenta un prodotto alimentare associato a una categoria.
 */
@Entity
@Table(name = "prodotti")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Prodotto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String codice;          // es. "mele", "branzino"

    @Column(nullable = false, length = 100)
    private String nome;            // es. "Mele"

    @Column(length = 10)
    private String emoji;

    @Column(length = 300)
    private String descrizione;

    @Column(name = "barcode", length = 50)
    private String barcode;         // per lo scanner EAN/UPC

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    /**
     * Due entità sono la stessa se hanno lo stesso identificativo.
     *
     * Il confronto NON usa gli altri campi: un'entità appena creata e la
     * stessa entità ricaricata dal database devono risultare uguali anche
     * se una delle due ha relazioni non ancora caricate.
     */
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Prodotto altro)) return false;
        // Due entità non ancora salvate non sono mai uguali tra loro
        return id != null && id.equals(altro.id);
    }

    /**
     * Valore costante invece dell'identificativo.
     *
     * Sembra controintuitivo, ma è la scelta corretta con JPA: se
     * l'entità viene messa in una raccolta prima di essere salvata,
     * il suo id è ancora null e cambierebbe dopo il salvataggio,
     * rendendola irreperibile nella raccolta stessa.
     */
    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Override
    public String toString() {
        return "Prodotto{id=" + id + "}";
    }
}
