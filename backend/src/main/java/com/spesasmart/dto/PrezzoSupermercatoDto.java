package com.spesasmart.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Prezzi aggregati di un prodotto per un singolo supermercato in una città.
 * Mostra sia la media dei prezzi recenti sia l'ultimo prezzo inserito.
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class PrezzoSupermercatoDto {
    private Long    supermercatoId;
    private String  supermercatoEtichetta;
    private String  citta;
    private String  unita;
    private Double  prezzoMedio;
    private Double  prezzoUltimo;
    private String  dataUltimo;     // data dell'ultimo inserimento (formato leggibile)
    private int     numeroInserimenti;
}
