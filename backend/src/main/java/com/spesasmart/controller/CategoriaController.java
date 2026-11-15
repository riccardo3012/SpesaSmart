package com.spesasmart.controller;

import com.spesasmart.dto.CategoriaDto;
import com.spesasmart.dto.ProdottoDto;
import com.spesasmart.service.CatalogoService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * API REST per le categorie alimentari.
 *
 * GET  /api/categorie                   → elenco categorie (senza contenuto)
 * GET  /api/categorie/{codice}          → categoria con prodotti e consigli
 * GET  /api/categorie/{codice}/prodotti → solo i prodotti della categoria
 *
 * Le risposte usano DTO e non entità JPA: restituire le entità
 * causerebbe ricorsione nella serializzazione, perché ogni categoria
 * contiene i suoi prodotti e ogni prodotto rimanda alla categoria.
 */
@RestController
@RequestMapping("/api/categorie")
public class CategoriaController {

    private final CatalogoService catalogo;

    public CategoriaController(CatalogoService catalogo) {
        this.catalogo = catalogo;
    }

    @GetMapping
    public List<CategoriaDto> getAll() {
        return catalogo.tutteLeCategorie();
    }

    @GetMapping("/{codice}")
    public CategoriaDto getByCodice(@PathVariable String codice) {
        return catalogo.categoriaPerCodice(codice);
    }

    @GetMapping("/{codice}/prodotti")
    public List<ProdottoDto> getProdotti(@PathVariable String codice) {
        return catalogo.prodottiDiCategoria(codice);
    }
}
