package com.spesasmart.dto;

import com.spesasmart.model.Prodotto;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Un prodotto del catalogo, nella forma inviata al frontend.
 *
 * Della categoria vengono inclusi solo codice e nome, non l'oggetto
 * intero: quello conterrebbe a sua volta l'elenco dei prodotti, e la
 * serializzazione entrerebbe in un ciclo senza fine
 * (categoria → prodotti → categoria → …).
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class ProdottoDto {
    private Long   id;
    private String codice;
    private String nome;
    private String emoji;
    private String descrizione;
    private String barcode;
    private String categoriaCodice;
    private String categoriaNome;

    public static ProdottoDto fromEntity(Prodotto p) {
        ProdottoDto d = new ProdottoDto();
        d.setId(p.getId());
        d.setCodice(p.getCodice());
        d.setNome(p.getNome());
        d.setEmoji(p.getEmoji());
        d.setDescrizione(p.getDescrizione());
        d.setBarcode(p.getBarcode());
        if (p.getCategoria() != null) {
            d.setCategoriaCodice(p.getCategoria().getCodice());
            d.setCategoriaNome(p.getCategoria().getNome());
        }
        return d;
    }
}
