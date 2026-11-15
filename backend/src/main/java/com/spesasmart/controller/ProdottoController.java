package com.spesasmart.controller;

import com.spesasmart.dto.ProdottoDto;
import com.spesasmart.service.CatalogoService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * API REST per i prodotti del catalogo.
 *
 * GET /api/prodotti                  → tutti i prodotti
 * GET /api/prodotti/{id}             → prodotto per identificativo
 * GET /api/prodotti/barcode/{codice} → prodotto dal codice a barre
 * GET /api/prodotti/cerca?q=...      → ricerca per nome
 *
 * Anche qui si usano DTO: il prodotto porta con sé solo codice e nome
 * della categoria, non l'oggetto intero, che conterrebbe a sua volta
 * l'elenco di tutti i prodotti di quella categoria.
 */
@RestController
@RequestMapping("/api/prodotti")
public class ProdottoController {

    private final CatalogoService catalogo;

    public ProdottoController(CatalogoService catalogo) {
        this.catalogo = catalogo;
    }

    @GetMapping
    public List<ProdottoDto> getAll() {
        return catalogo.tuttiIProdotti();
    }

    @GetMapping("/{id}")
    public ProdottoDto getById(@PathVariable Long id) {
        return catalogo.prodottoPerId(id);
    }

    @GetMapping("/barcode/{barcode}")
    public ProdottoDto getByBarcode(@PathVariable String barcode) {
        return catalogo.prodottoPerBarcode(barcode);
    }

    @GetMapping("/cerca")
    public List<ProdottoDto> cerca(@RequestParam("q") String query) {
        return catalogo.cerca(query);
    }
}
