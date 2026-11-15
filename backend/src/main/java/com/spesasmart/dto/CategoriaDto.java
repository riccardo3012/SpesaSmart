package com.spesasmart.dto;

import com.spesasmart.model.Categoria;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Una categoria del catalogo, nella forma inviata al frontend.
 *
 * Esistono due varianti:
 *  - sintetica (senza prodotti), per l'elenco delle categorie
 *  - completa (con prodotti e consigli), per la pagina di dettaglio
 *
 * In entrambi i casi i prodotti sono ProdottoDto, che NON rimandano
 * all'oggetto categoria: è così che si evita la ricorsione infinita.
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class CategoriaDto {
    private Long               id;
    private String             codice;
    private String             nome;
    private String             emoji;
    private String             colore;
    private String             descrizione;
    private List<ProdottoDto>  prodotti;
    private List<ConsiglioDto> consigli;

    /** Solo i dati della categoria, senza il contenuto. */
    public static CategoriaDto sintetica(Categoria c) {
        CategoriaDto d = new CategoriaDto();
        d.setId(c.getId());
        d.setCodice(c.getCodice());
        d.setNome(c.getNome());
        d.setEmoji(c.getEmoji());
        d.setColore(c.getColore());
        d.setDescrizione(c.getDescrizione());
        return d;
    }

    /** Categoria con prodotti e consigli inclusi. */
    public static CategoriaDto completa(Categoria c) {
        CategoriaDto d = sintetica(c);
        d.setProdotti(c.getProdotti() == null ? Collections.emptyList()
            : c.getProdotti().stream().map(ProdottoDto::fromEntity).collect(Collectors.toList()));
        d.setConsigli(c.getConsigli() == null ? Collections.emptyList()
            : c.getConsigli().stream().map(ConsiglioDto::fromEntity).collect(Collectors.toList()));
        return d;
    }
}
