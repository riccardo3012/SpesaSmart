package com.spesasmart.dto;

import com.spesasmart.model.CartaFedelta;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class CartaFedeltaDto {
    private Long   id;
    private String nome;
    private String codice;
    private String immagine;
    private String colore;

    public static CartaFedeltaDto fromEntity(CartaFedelta c) {
        return new CartaFedeltaDto(c.getId(), c.getNome(), c.getCodice(), c.getImmagine(), c.getColore());
    }
}
