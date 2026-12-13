package com.spesasmart.service;

import com.spesasmart.dto.CategoriaDto;
import com.spesasmart.dto.ProdottoDto;
import com.spesasmart.exception.ApiException;
import com.spesasmart.repository.CategoriaRepository;
import com.spesasmart.repository.ProdottoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Consultazione del catalogo: categorie, prodotti e consigli d'acquisto.
 *
 * Le entità non escono mai da questo service: vengono convertite in DTO
 * mentre la transazione è ancora aperta. Questo evita due problemi che
 * si presentavano restituendo direttamente le entità JPA:
 *
 *  - la ricorsione infinita nella serializzazione, dovuta alle relazioni
 *    bidirezionali (categoria → prodotti → categoria → …)
 *  - la LazyInitializationException, quando una relazione caricata in
 *    modo pigro veniva letta dopo la chiusura della transazione
 */
@Service
@Transactional(readOnly = true)
public class CatalogoService {

    private final CategoriaRepository categoriaRepo;
    private final ProdottoRepository  prodottoRepo;

    public CatalogoService(CategoriaRepository categoriaRepo,
                           ProdottoRepository prodottoRepo) {
        this.categoriaRepo = categoriaRepo;
        this.prodottoRepo  = prodottoRepo;
    }

    /** Tutte le categorie, senza il contenuto: serve per l'elenco iniziale. */
    public List<CategoriaDto> tutteLeCategorie() {
        return categoriaRepo.findAll().stream()
                .map(CategoriaDto::sintetica)
                .toList();
    }

    /** Una categoria con i suoi prodotti e i consigli d'acquisto. */
    public CategoriaDto categoriaPerCodice(String codice) {
        return categoriaRepo.findByCodice(codice)
                .map(CategoriaDto::completa)
                .orElseThrow(() -> new ApiException("Categoria non trovata", HttpStatus.NOT_FOUND, "NON_TROVATO"));
    }

    /** I prodotti di una categoria. */
    public List<ProdottoDto> prodottiDiCategoria(String codice) {
        return categoriaRepo.findByCodice(codice)
                .map(cat -> prodottoRepo.findByCategoriaId(cat.getId()).stream()
                        .map(ProdottoDto::fromEntity).toList())
                .orElseThrow(() -> new ApiException("Categoria non trovata", HttpStatus.NOT_FOUND, "NON_TROVATO"));
    }

    /** Tutti i prodotti del catalogo. */
    public List<ProdottoDto> tuttiIProdotti() {
        return prodottoRepo.findAll().stream().map(ProdottoDto::fromEntity).toList();
    }

    /** Un prodotto per codice. */
    public ProdottoDto prodottoPerCodice(String codice) {
        return prodottoRepo.findByCodice(codice)
                .map(ProdottoDto::fromEntity)
                .orElseThrow(() -> new ApiException("Prodotto non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
    }

    /** Un prodotto per identificativo. */
    public ProdottoDto prodottoPerId(Long id) {
        return prodottoRepo.findById(id)
                .map(ProdottoDto::fromEntity)
                .orElseThrow(() -> new ApiException("Prodotto non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
    }

    /** Un prodotto dal codice a barre, usato dallo scanner. */
    public ProdottoDto prodottoPerBarcode(String barcode) {
        return prodottoRepo.findByBarcode(barcode)
                .map(ProdottoDto::fromEntity)
                .orElseThrow(() -> new ApiException("Nessun prodotto con questo codice", HttpStatus.NOT_FOUND, "PRODOTTO_NON_TROVATO"));
    }

    /** Ricerca per nome. */
    public List<ProdottoDto> cerca(String query) {
        if (query == null || query.isBlank()) return List.of();
        return prodottoRepo.findByNomeContainingIgnoreCase(query.trim()).stream()
                .map(ProdottoDto::fromEntity).toList();
    }
}
